import { handleGeneration, handleEditGeneration } from './generation.js';
import { saveTempImage } from '../../services/storage.js';
import { messages } from '../../utils/messages.js';
import { mainMenuKeyboard } from '../../utils/keyboards.js';

export function registerTextHandler(bot) {

  // Handle all incoming photos
  bot.on('photo', async (ctx) => {
    if (!ctx.session) return;

    // User is in edit photo flow
    if (ctx.session.awaitingEditPhoto) {
      // Get highest resolution photo
      const photo = ctx.message.photo[ctx.message.photo.length - 1];
      const fileLink = await ctx.telegram.getFileLink(photo.file_id);
      const imageUrl = fileLink.href;

      // Save to temp storage
      saveTempImage(ctx.from.id, imageUrl);

      // Update session
      ctx.session.awaitingEditPhoto = false;
      ctx.session.awaitingEditDescription = true;

      await ctx.replyWithMarkdown(messages.describeEdit);
      return;
    }

    // Photo sent outside of flow
    await ctx.replyWithMarkdown(
      '📸 *Got your photo!*\n\nTo edit it, use the menu below 👇',
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '✏️ Edit a Photo', callback_data: 'category_edit_photo' }],
            [{ text: '🏠 Main Menu', callback_data: 'go_home' }],
          ],
        },
      }
    );
  });

  // Handle all incoming text messages
  bot.on('text', async (ctx) => {
    if (!ctx.session) return;

    const text = ctx.message.text;

    // Ignore commands
    if (text.startsWith('/')) return;

    // User is describing their edit
    if (ctx.session.awaitingEditDescription) {
      ctx.session.awaitingEditDescription = false;
      await handleEditGeneration(ctx, {
        prompt: text,
        category: 'edit_photo',
      });
      return;
    }

    // User is describing restyle
    if (ctx.session.awaitingRestyle) {
      ctx.session.awaitingRestyle = false;
      await handleGeneration(ctx, {
        prompt: `${text}, applied to this image style`,
        category: ctx.session.lastCategory || 'ai_art',
      });
      return;
    }

    // User is typing a prompt for a category
    if (ctx.session.awaitingPrompt && ctx.session.currentCategory) {
      const category = ctx.session.currentCategory;
      ctx.session.awaitingPrompt = false;
      ctx.session.currentCategory = null;

      await handleGeneration(ctx, { prompt: text, category });
      return;
    }

    // Text sent outside of any flow — nudge to menu
    await ctx.replyWithMarkdown(
      `👋 Use the menu to get started!`,
      mainMenuKeyboard
    );
  });
}