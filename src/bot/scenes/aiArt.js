import { messages } from '../../utils/messages.js';
import { startOverKeyboard } from '../../utils/keyboards.js';

export function registerAiArtScene(bot) {

  bot.action('category_ai_art', async (ctx) => {
    await ctx.answerCbQuery();

    if (ctx.session) {
      ctx.session.currentCategory = 'ai_art';
      ctx.session.awaitingPrompt = true;
    }

    await ctx.replyWithMarkdown(messages.aiArtPrompt, startOverKeyboard);
  });
}