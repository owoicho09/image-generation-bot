import { handleEditGeneration } from '../handlers/generation.js';
import { messages } from '../../utils/messages.js';
import { startOverKeyboard } from '../../utils/keyboards.js';
import { saveTempImage } from '../../services/storage.js';

export function registerEditPhotoScene(bot) {

  // User taps Edit a Photo
  bot.action('category_edit_photo', async (ctx) => {
    await ctx.answerCbQuery();

    if (ctx.session) {
      ctx.session.currentCategory = 'edit_photo';
      ctx.session.awaitingEditPhoto = true;
      ctx.session.awaitingPrompt = false;
    }

    await ctx.replyWithMarkdown(messages.editPhotoPrompt, startOverKeyboard);
  });
}