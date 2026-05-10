import { getBundles, addCredits, logAnalytics } from '../../services/credits.js';
import { bundlesKeyboard } from '../../utils/keyboards.js';
import { messages } from '../../utils/messages.js';

export function registerPaymentHandlers(bot) {

  // Show bundles menu
  bot.action('show_bundles', async (ctx) => {
    await ctx.answerCbQuery();

    try {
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
    } catch (error) {
      console.error('Show bundles error:', error);
      await ctx.replyWithMarkdown('⚠️ Could not load bundles. Please try again.');
    }
  });

  // Handle bundle selection — send Stars invoice
  bot.action(/^buy_bundle_(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const bundleName = ctx.match[1]; // starter | standard | pro

    try {
      const bundles = await getBundles();
      const bundle = bundles.find(
        (b) => b.name.toLowerCase() === bundleName.toLowerCase()
      );

      if (!bundle) {
        await ctx.replyWithMarkdown('⚠️ Bundle not found. Please try again.');
        return;
      }

      // Send Telegram Stars invoice
      await ctx.replyWithInvoice({
        title: `${bundle.name} Bundle`,
        description: `${bundle.credits} image generation credits for PixelForge AI`,
        payload: JSON.stringify({
          bundleId: bundle.id,
          bundleName: bundle.name,
          credits: bundle.credits,
          userId: ctx.from.id,
        }),
        currency: 'XTR', // Telegram Stars currency code
        prices: [
          {
            label: `${bundle.name} — ${bundle.credits} Credits`,
            amount: bundle.price_stars,
          },
        ],
        provider_token: '', // Empty string for Telegram Stars
      });

      await logAnalytics('invoice_sent', ctx.from.id, {
        bundle: bundle.name,
        stars: bundle.price_stars,
      });

    } catch (error) {
      console.error('Invoice error:', error);
      await ctx.replyWithMarkdown(
        '⚠️ Could not create invoice. Please try again.',
        {
          reply_markup: {
            inline_keyboard: [[{ text: '🔙 Back', callback_data: 'show_bundles' }]],
          },
        }
      );
    }
  });

  // Pre-checkout query — must answer within 10 seconds
  bot.on('pre_checkout_query', async (ctx) => {
    try {
      // Validate payload
      const payload = JSON.parse(ctx.preCheckoutQuery.payload);

      if (!payload.userId || !payload.credits || !payload.bundleName) {
        await ctx.answerPreCheckoutQuery(false, 'Invalid payment data. Please try again.');
        return;
      }

      // Confirm checkout is valid
      await ctx.answerPreCheckoutQuery(true);

    } catch (error) {
      console.error('Pre-checkout error:', error);
      await ctx.answerPreCheckoutQuery(false, 'Payment validation failed. Please try again.');
    }
  });

  // Successful payment — add credits
  bot.on('message', async (ctx, next) => {
    if (!ctx.message?.successful_payment) return next();

    try {
      const payment = ctx.message.successful_payment;
      const payload = JSON.parse(payment.invoice_payload);

      const { bundleName, credits, userId } = payload;

      // Add credits to user account
      await addCredits(
        userId,
        credits,
        bundleName,
        payment.total_amount
      );

      // Log analytics
      await logAnalytics('purchase_success', userId, {
        bundle: bundleName,
        credits,
        stars: payment.total_amount,
        telegramChargeId: payment.telegram_payment_charge_id,
      });

      // Confirm to user
      await ctx.replyWithMarkdown(
        messages.purchaseSuccess(bundleName, credits),
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: '🎨 Start Creating', callback_data: 'go_home' }],
            ],
          },
        }
      );

    } catch (error) {
      console.error('Payment success handler error:', error);
      await ctx.replyWithMarkdown(
        '✅ Payment received!\n\n⚠️ There was an issue adding your credits. Please contact support.'
      );
    }
  });
}