import { getOrCreateUser, acceptTos, logAnalytics } from '../../services/credits.js';
import { messages } from '../../utils/messages.js';
import { mainMenuKeyboard, tosKeyboard } from '../../utils/keyboards.js';

export function registerOnboarding(bot) {

  bot.start(async (ctx) => {
    const telegramUser = ctx.from;

    try {
      const user = await getOrCreateUser({
        id: telegramUser.id,
        username: telegramUser.username,
        first_name: telegramUser.first_name,
        last_name: telegramUser.last_name,
      });

      // Reset session on fresh start
      if (ctx.session) {
        ctx.session.currentCategory = null;
        ctx.session.awaitingPrompt = false;
        ctx.session.awaitingEditPhoto = false;
        ctx.session.awaitingEditDescription = false;
        ctx.session.awaitingRestyle = false;
      }

      // New user — show welcome + TOS
      if (!user.accepted_tos) {
        await ctx.replyWithMarkdown(messages.welcome(telegramUser.first_name || 'there'));
        await ctx.replyWithMarkdown(messages.tos, tosKeyboard);
        return;
      }

      // Returning user — show main menu
      await ctx.replyWithMarkdown(
        messages.welcomeBack(telegramUser.first_name || 'there', user.credits),
        mainMenuKeyboard
      );

      await logAnalytics('bot_started', telegramUser.id, { returning: true });

    } catch (error) {
      console.error('Start handler error:', error);
      await ctx.replyWithMarkdown(
        '⚠️ Something went wrong. Please try again by sending /start'
      );
    }
  });

  // TOS acceptance
  bot.action('accept_tos', async (ctx) => {
    await ctx.answerCbQuery('✅ Accepted!');

    try {
      await acceptTos(ctx.from.id);

      if (ctx.session) {
        ctx.session.tosAccepted = true;
      }

      await ctx.replyWithMarkdown(
        `🎉 *Welcome aboard!*\n\nYou have *1 free credit* ready to use.\n\nWhat are we creating today? 👇`,
        mainMenuKeyboard
      );

      await logAnalytics('tos_accepted', ctx.from.id);

    } catch (error) {
      console.error('TOS accept error:', error);
      await ctx.replyWithMarkdown('⚠️ Something went wrong. Please try /start again.');
    }
  });

  // Help command
  bot.command('help', async (ctx) => {
    await ctx.replyWithMarkdown(
      `🤖 *PixelForge AI Help*\n\n` +
      `*Commands:*\n` +
      `/start — Main menu\n` +
      `/credits — Check your balance\n` +
      `/buy — Buy credit bundles\n` +
      `/help — This message\n\n` +
      `*How it works:*\n` +
      `1. Choose a creation type\n` +
      `2. Describe what you want\n` +
      `3. Get your image in seconds\n\n` +
      `*Free tier:* 1 generation per day\n` +
      `*Paid tiers:* Buy credit bundles\n\n` +
      `Questions? Issues? Just describe your problem here.`,
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '🏠 Main Menu', callback_data: 'go_home' }],
            [{ text: '💎 Buy Credits', callback_data: 'show_bundles' }],
          ],
        },
      }
    );
  });

  // Credits command
  bot.command('credits', async (ctx) => {
    const user = ctx.dbUser;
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

  // Buy command shortcut
  bot.command('buy', async (ctx) => {
    const { getBundles } = await import('../../services/credits.js');
    const { bundlesKeyboard } = await import('../../utils/keyboards.js');

    const bundles = await getBundles();
    const keyboard = bundlesKeyboard(bundles);

    const bundleText = bundles.map((b) =>
      `💎 *${b.name}* — ⭐${b.price_stars}\n` +
      `   ${b.credits} credits • ${b.description}`
    ).join('\n\n');

    await ctx.replyWithMarkdown(
      `🛍️ *Choose a Bundle*\n\n${bundleText}\n\n_Payments via Telegram Stars_`,
      keyboard
    );
  });
}