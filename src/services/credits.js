import supabase from '../db/supabase.js';

// Get user by telegram id
export async function getUser(telegramId) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', telegramId)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

// Create new user on first /start
export async function createUser({ id, username, first_name, last_name }) {
  const { data, error } = await supabase
    .from('users')
    .insert({
      id,
      username,
      first_name,
      last_name,
      credits: 1, // welcome free credit
      free_credits_used_today: true, // already given
      free_credits_reset_at: new Date().toISOString(),
      accepted_tos: false,
    })
    .select()
    .single();

  if (error) throw error;

  // Log the welcome credit transaction
  await logTransaction({
    user_id: id,
    type: 'free',
    credits_amount: 1,
    description: 'Welcome free credit',
  });

  return data;
}

// Get or create user (called on every interaction)
export async function getOrCreateUser(telegramUser) {
  let user = await getUser(telegramUser.id);
  if (!user) {
    user = await createUser(telegramUser);
  }
  return user;
}

// Check if user has enough credits
export async function hasCredits(telegramId, amount = 1) {
  const user = await getUser(telegramId);
  if (!user) return false;
  return user.credits >= amount;
}

// Deduct credits after generation
export async function deductCredit(telegramId, description = 'Image generation') {
  const user = await getUser(telegramId);
  if (!user || user.credits < 1) throw new Error('Insufficient credits');

  const { error } = await supabase
    .from('users')
    .update({ credits: user.credits - 1 })
    .eq('id', telegramId);

  if (error) throw error;

  await logTransaction({
    user_id: telegramId,
    type: 'usage',
    credits_amount: -1,
    description,
  });

  return user.credits - 1;
}

// Refund credit on failed generation
export async function refundCredit(telegramId, description = 'Generation failed - refund') {
  const user = await getUser(telegramId);
  if (!user) throw new Error('User not found');

  const { error } = await supabase
    .from('users')
    .update({ credits: user.credits + 1 })
    .eq('id', telegramId);

  if (error) throw error;

  await logTransaction({
    user_id: telegramId,
    type: 'refund',
    credits_amount: 1,
    description,
  });
}

// Add credits after purchase
export async function addCredits(telegramId, amount, bundleName, starsPaid = 0) {
  const user = await getUser(telegramId);
  if (!user) throw new Error('User not found');

  const { error } = await supabase
    .from('users')
    .update({ credits: user.credits + amount })
    .eq('id', telegramId);

  if (error) throw error;

  await logTransaction({
    user_id: telegramId,
    type: 'purchase',
    credits_amount: amount,
    stars_paid: starsPaid,
    bundle_name: bundleName,
    description: `Purchased ${bundleName} bundle`,
  });
}

// Check and grant daily free credit
export async function checkAndGrantDailyCredit(telegramId) {
  const user = await getUser(telegramId);
  if (!user) return false;

  const now = new Date();
  const resetAt = new Date(user.free_credits_reset_at);
  const hoursSinceReset = (now - resetAt) / (1000 * 60 * 60);

  // Grant if 24 hours have passed and they used it
  if (user.free_credits_used_today && hoursSinceReset >= 24) {
    const { error } = await supabase
      .from('users')
      .update({
        credits: user.credits + 1,
        free_credits_used_today: false,
        free_credits_reset_at: now.toISOString(),
      })
      .eq('id', telegramId);

    if (error) throw error;

    await logTransaction({
      user_id: telegramId,
      type: 'free',
      credits_amount: 1,
      description: 'Daily free credit reset',
    });

    return true; // credit was granted
  }

  return false; // not yet
}

// Mark daily free credit as used
export async function markDailyFreeUsed(telegramId) {
  const { error } = await supabase
    .from('users')
    .update({ free_credits_used_today: true })
    .eq('id', telegramId);

  if (error) throw error;
}

// Accept TOS
export async function acceptTos(telegramId) {
  const { error } = await supabase
    .from('users')
    .update({ accepted_tos: true })
    .eq('id', telegramId);

  if (error) throw error;
}

// Add strike for abuse
export async function addStrike(telegramId) {
  const user = await getUser(telegramId);
  if (!user) return;

  const newStrikes = user.strikes + 1;
  const isBanned = newStrikes >= 3;

  const { error } = await supabase
    .from('users')
    .update({ strikes: newStrikes, is_banned: isBanned })
    .eq('id', telegramId);

  if (error) throw error;
  return { strikes: newStrikes, isBanned };
}

// Get all bundles
export async function getBundles() {
  const { data, error } = await supabase
    .from('bundles')
    .select('*')
    .eq('is_active', true)
    .order('price_stars', { ascending: true });

  if (error) throw error;
  return data;
}

// Log generation to db
export async function logGeneration({
  user_id, prompt, enhanced_prompt,
  model_used, generation_type, category,
  image_url, status, credits_used = 1, error_message,
}) {
  const { data, error } = await supabase
    .from('generations')
    .insert({
      user_id, prompt, enhanced_prompt,
      model_used, generation_type, category,
      image_url, status, credits_used, error_message,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Update generation status
export async function updateGeneration(id, updates) {
  const { error } = await supabase
    .from('generations')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

// Log analytics event
export async function logAnalytics(event, userId, metadata = {}) {
  await supabase.from('analytics').insert({
    event,
    user_id: userId,
    metadata,
  });
}

// Internal helper
async function logTransaction({
  user_id, type, credits_amount,
  stars_paid = 0, bundle_name = null, description = '',
}) {
  const { error } = await supabase.from('transactions').insert({
    user_id, type, credits_amount,
    stars_paid, bundle_name, description,
  });

  if (error) console.error('Transaction log error:', error);
}