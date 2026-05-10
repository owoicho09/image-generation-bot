import { messages } from '../../utils/messages.js';
import { createNowKeyboard } from '../../utils/keyboards.js';
import supabase from '../../db/supabase.js';

export async function sendDailyFreeCredits(bot) {
  try {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Find users who used their free credit and 24hrs have passed
    const { data: users, error } = await supabase
      .from('users')
      .select('id, first_name, credits, free_credits_reset_at')
      .eq('free_credits_used_today', true)
      .eq('is_banned', false)
      .lt('free_credits_reset_at', twentyFourHoursAgo.toISOString());

    if (error) throw error;
    if (!users || users.length === 0) return;

    console.log(`📬 Sending daily credits to ${users.length} users`);

    for (const user of users) {
      try {
        // Grant the free credit
        await supabase
          .from('users')
          .update({
            credits: user.credits + 1,
            free_credits_used_today: false,
            free_credits_reset_at: now.toISOString(),
          })
          .eq('id', user.id);

        // Send notification
        await bot.telegram.sendMessage(
          user.id,
          messages.dailyFreeCredit(user.first_name || 'there'),
          {
            parse_mode: 'Markdown',
            reply_markup: createNowKeyboard.reply_markup,
          }
        );

        // Small delay between messages to avoid Telegram rate limits
        await new Promise((resolve) => setTimeout(resolve, 50));

      } catch (userError) {
        // User may have blocked the bot — skip silently
        if (userError.code === 403) {
          console.log(`⚠️ User ${user.id} blocked the bot`);
        } else {
          console.error(`❌ Failed to notify user ${user.id}:`, userError.message);
        }
      }
    }

    console.log(`✅ Daily credit notifications sent`);

  } catch (error) {
    console.error('Daily reset job error:', error);
  }
}

// Re-engagement notification for inactive users
export async function sendReEngagementNotifications(bot) {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const { data: users, error } = await supabase
      .from('users')
      .select('id, first_name, credits')
      .eq('is_banned', false)
      .lt('updated_at', sevenDaysAgo.toISOString())
      .gt('credits', 0); // Only ping users who have credits

    if (error) throw error;
    if (!users || users.length === 0) return;

    for (const user of users) {
      try {
        await bot.telegram.sendMessage(
          user.id,
          `👋 *Hey ${user.first_name || 'there'}!*\n\nYou have *${user.credits} credits* waiting for you ✨\n\nCome back and create something amazing!`,
          {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[{ text: '🚀 Create Now', callback_data: 'go_home' }]],
            },
          }
        );

        await new Promise((resolve) => setTimeout(resolve, 50));

      } catch (userError) {
        if (userError.code !== 403) {
          console.error(`Re-engagement error for ${user.id}:`, userError.message);
        }
      }
    }

  } catch (error) {
    console.error('Re-engagement job error:', error);
  }
}