import { Markup } from 'telegraf';

// Main menu keyboard
export const mainMenuKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.callback('✏️ Edit a Photo', 'category_edit_photo'),
    Markup.button.callback('📢 Marketing Flyer', 'category_marketing'),
  ],
  [
    Markup.button.callback('🎨 AI Art', 'category_ai_art'),
    Markup.button.callback('🖼️ Personal Portrait', 'category_portrait'),
  ],
  [
    Markup.button.callback('💎 Buy Credits', 'show_bundles'),
    Markup.button.callback('👤 My Account', 'my_account'),
  ],
]);

// Post generation keyboard
export const postGenerationKeyboard = Markup.inlineKeyboard([
  [
    Markup.button.callback('🔄 Regenerate', 'post_regenerate'),
    Markup.button.callback('✏️ Edit this', 'post_edit'),
  ],
  [
    Markup.button.callback('🎨 New Style', 'post_restyle'),
    Markup.button.callback('🏠 Main Menu', 'go_home'),
  ],
]);

// TOS keyboard
export const tosKeyboard = Markup.inlineKeyboard([
  [Markup.button.callback('✅ I Accept', 'accept_tos')],
]);

// Bundles keyboard (dynamic)
export function bundlesKeyboard(bundles) {
  const buttons = bundles.map((bundle) => [
    Markup.button.callback(
      `${bundle.name} — ⭐${bundle.price_stars} (${bundle.credits} credits)`,
      `buy_bundle_${bundle.name.toLowerCase()}`
    ),
  ]);
  buttons.push([Markup.button.callback('🔙 Back', 'go_home')]);
  return Markup.inlineKeyboard(buttons);
}

// Confirm payment keyboard
export function confirmPaymentKeyboard(bundleName) {
  return Markup.inlineKeyboard([
    [Markup.button.callback(`✅ Confirm Purchase`, `confirm_buy_${bundleName}`)],
    [Markup.button.callback('🔙 Back', 'show_bundles')],
  ]);
}

// Low credits keyboard
export const lowCreditsKeyboard = Markup.inlineKeyboard([
  [Markup.button.callback('💎 Buy Credits', 'show_bundles')],
  [Markup.button.callback('🏠 Main Menu', 'go_home')],
]);

// Start over keyboard
export const startOverKeyboard = Markup.inlineKeyboard([
  [Markup.button.callback('🏠 Back to Menu', 'go_home')],
]);

// Create now keyboard (for notifications)
export const createNowKeyboard = Markup.inlineKeyboard([
  [Markup.button.callback('🚀 Create Now', 'go_home')],
]);