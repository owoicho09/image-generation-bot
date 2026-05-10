import { handleGeneration } from '../handlers/generation.js';
import { messages } from '../../utils/messages.js';
import { startOverKeyboard } from '../../utils/keyboards.js';

export function registerPortraitScene(bot) {

  bot.action('category_portrait', async (ctx) => {
    await ctx.answerCbQuery();

    if (ctx.session) {
      ctx.session.currentCategory = 'portrait';
      ctx.session.awaitingPrompt = true;
    }

    await ctx.replyWithMarkdown(messages.portraitPrompt, startOverKeyboard);
  });
}