import { messages } from '../../utils/messages.js';
import { startOverKeyboard } from '../../utils/keyboards.js';

export function registerMarketingScene(bot) {

  bot.action('category_marketing', async (ctx) => {
    await ctx.answerCbQuery();

    if (ctx.session) {
      ctx.session.currentCategory = 'marketing';
      ctx.session.awaitingPrompt = true;
    }

    await ctx.replyWithMarkdown(messages.marketingPrompt, startOverKeyboard);
  });
}