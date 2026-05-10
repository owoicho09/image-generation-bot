import { handleRegenerate, handleRestyle, handleEditGeneration } from './generation.js';
import { messages } from '../../utils/messages.js';
import { mainMenuKeyboard, lowCreditsKeyboard } from '../../utils/keyboards.js';
import { getUser } from '../../services/credits.js';
import { saveTempImage } from '../../services/storage.js';

export function registerPostGenerationHandlers(bot) {

  // Regenerate same prompt
  bot.action('post_regenerate', async (ctx) => {
    await ctx.answerCbQuery('🔄 Regenerating...');
    await handleRegenerate(ctx);
  });

  // Edit the generated image
  bot.action('post_edit', async (ctx) => {
    await ctx.answerCbQuery();

    // Save last generated image as temp for edit flow
    if (ctx.session?.lastImageUrl) {
      saveTempImage(ctx.from.id, ctx.session.lastImageUrl);
      ctx.session.awaitingEditDescription = true;
      await ctx.replyWithMarkdown(messages.describeEdit);
    } else {
      await ctx.replyWithMarkdown(
        '⚠️ *No image found.*\n\nPlease generate an image first.',
        mainMenuKeyboard
      );
    }
  });

  // Restyle the generated image
  bot.action('post_restyle', async (ctx) => {
    await ctx.answerCbQuery();
    await handleRestyle(ctx);
  });

  // Go back to main menu
  bot.action('go_home', async (ctx) => {
    await ctx.answerCbQuery();
    const user = await getUser(ctx.from.id);
    const name = ctx.from.first_name || 'there';

    // Clear session state
    if (ctx.session) {
      ctx.session.awaitingPrompt = null;
      ctx.session.awaitingEditDescription = null;
      ctx.session.awaitingRestyle = null;
      ctx.session.currentCategory = null;
    }

    await ctx.replyWithMarkdown(
      messages.welcomeBack(name, user?.credits ?? 0),
      mainMenuKeyboard
    );
  });

  // My account info
  bot.action('my_account', async (ctx) => {
    await ctx.answerCbQuery();
    const user = await getUser(ctx.from.id);
    if (!user) return;

    await ctx.replyWithMarkdown(
      messages.accountInfo(user),
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '💎 Buy Credits', callback_data: 'show_bundles' }],
            [{ text: '🏠 Main Menu', callback_data: 'go_home' }],
          ],
        },
      }
    );
  });
}