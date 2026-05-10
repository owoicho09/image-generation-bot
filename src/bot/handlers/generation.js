import { generateImage, editImage, getModelDisplayName } from '../../services/fal.js';
import { enhancePrompt } from '../../services/openai.js';
import { moderatePrompt, moderateOutput } from '../../services/moderation.js';
import { getTempImage, clearTempImage } from '../../services/storage.js';
import {
  deductCredit,
  refundCredit,
  logGeneration,
  updateGeneration,
  logAnalytics,
  getUser,
} from '../../services/credits.js';
import { messages } from '../../utils/messages.js';
import { postGenerationKeyboard, lowCreditsKeyboard } from '../../utils/keyboards.js';

// Main generation orchestrator
export async function handleGeneration(ctx, { prompt, category, isFreeGeneration = false }) {
  const userId = ctx.from.id;
  let generationId = null;
  let processingMsg = null;

  try {
    // Step 1 — Moderate the prompt
    const moderation = moderatePrompt(prompt);
    if (!moderation.safe) {
      await ctx.replyWithMarkdown(messages.contentViolation);

      // Add strike for violation
      const { addStrike } = await import('../../services/credits.js');
      const result = await addStrike(userId);
      if (result?.isBanned) {
        await ctx.replyWithMarkdown(messages.banned);
      }

      await logAnalytics('content_violation', userId, { prompt, reason: moderation.reason });
      return;
    }

    // Step 2 — Check credits
    const user = await getUser(userId);
    if (!user || user.credits < 1) {
      await ctx.replyWithMarkdown(messages.noCredits, lowCreditsKeyboard);
      return;
    }

    // Step 3 — Send loading message
    processingMsg = await ctx.replyWithMarkdown(messages.generating);

    // Step 4 — Enhance prompt silently with GPT
    const enhancedPrompt = await enhancePrompt(prompt, category);

    // Step 5 — Log generation as pending
    const generation = await logGeneration({
      user_id: userId,
      prompt,
      enhanced_prompt: enhancedPrompt,
      model_used: isFreeGeneration ? 'fal-ai/flux/schnell' : 'fal-ai/flux/dev',
      generation_type: 'generate',
      category,
      status: 'pending',
      credits_used: 1,
    });
    generationId = generation.id;

    // Step 6 — Deduct credit before generation
    await deductCredit(userId, `${category} generation`);

    // Step 7 — Generate image
    const result = await generateImage({ prompt: enhancedPrompt, category, isFreeGeneration });

    // Step 8 — Delete loading message
    try {
      await ctx.deleteMessage(processingMsg.message_id);
    } catch (_) {}

    // Step 9 — Handle failed generation
    if (!result.success) {
      await refundCredit(userId, 'Generation failed - auto refund');
      await updateGeneration(generationId, {
        status: 'failed',
        error_message: result.error,
      });
      await ctx.replyWithMarkdown(messages.generationFailed, {
        reply_markup: lowCreditsKeyboard.reply_markup,
      });
      return;
    }

    // Step 10 — Moderate output
    const outputModeration = moderateOutput({ has_nsfw_concepts: result.hasNsfwConcepts });
    if (!outputModeration.safe) {
      await refundCredit(userId, 'NSFW output detected - auto refund');
      await updateGeneration(generationId, {
        status: 'failed',
        error_message: 'NSFW output detected',
      });
      await ctx.replyWithMarkdown(messages.contentViolation);
      return;
    }

    // Step 11 — Update generation as success
    await updateGeneration(generationId, {
      status: 'success',
      image_url: result.imageUrl,
      model_used: result.modelUsed,
    });

    // Step 12 — Get updated credit balance
    const updatedUser = await getUser(userId);
    const remainingCredits = updatedUser?.credits ?? 0;

    // Step 13 — Send image with post generation menu
    await ctx.replyWithPhoto(
      { url: result.imageUrl },
      {
        caption: `${messages.generationSuccess}\n\n💰 *${remainingCredits} credits* remaining`,
        parse_mode: 'Markdown',
        reply_markup: postGenerationKeyboard.reply_markup,
      }
    );

    // Step 14 — Warn if credits are low
    if (remainingCredits <= 2 && remainingCredits > 0) {
      await ctx.replyWithMarkdown(
        messages.lowCreditsWarning(remainingCredits),
        lowCreditsKeyboard
      );
    }

    // Step 15 — Log success analytics
    await logAnalytics('generation_success', userId, {
      category,
      model: result.modelUsed,
      isFreeGeneration,
    });

    // Store last generation in session for regenerate/edit
    if (ctx.session) {
      ctx.session.lastImageUrl = result.imageUrl;
      ctx.session.lastPrompt = prompt;
      ctx.session.lastEnhancedPrompt = enhancedPrompt;
      ctx.session.lastCategory = category;
    }

  } catch (error) {
    console.error('Generation handler error:', error);

    // Delete loading message if still showing
    if (processingMsg) {
      try {
        await ctx.deleteMessage(processingMsg.message_id);
      } catch (_) {}
    }

    // Refund credit on unexpected error
    if (generationId) {
      try {
        await refundCredit(userId, 'Unexpected error - auto refund');
        await updateGeneration(generationId, {
          status: 'failed',
          error_message: error.message,
        });
      } catch (_) {}
    }

    await ctx.replyWithMarkdown(messages.generationFailed);
  }
}

// Handle edit photo generation
export async function handleEditGeneration(ctx, { prompt, category = 'edit_photo' }) {
  const userId = ctx.from.id;
  let generationId = null;
  let processingMsg = null;

  try {
    // Get temp image saved during edit flow
    const imageUrl = getTempImage(userId);
    if (!imageUrl) {
      await ctx.replyWithMarkdown(
        '⚠️ *No photo found.*\n\nPlease send your photo again.',
      );
      return;
    }

    // Moderate prompt
    const moderation = moderatePrompt(prompt);
    if (!moderation.safe) {
      await ctx.replyWithMarkdown(messages.contentViolation);
      await logAnalytics('content_violation', userId, { prompt });
      return;
    }

    // Check credits
    const user = await getUser(userId);
    if (!user || user.credits < 1) {
      await ctx.replyWithMarkdown(messages.noCredits, lowCreditsKeyboard);
      return;
    }

    // Loading message
    processingMsg = await ctx.replyWithMarkdown(messages.generating);

    // Enhance prompt
    const enhancedPrompt = await enhancePrompt(prompt, category);

    // Log as pending
    const generation = await logGeneration({
      user_id: userId,
      prompt,
      enhanced_prompt: enhancedPrompt,
      model_used: 'fal-ai/flux/dev/image-to-image',
      generation_type: 'edit',
      category,
      status: 'pending',
      credits_used: 1,
    });
    generationId = generation.id;

    // Deduct credit
    await deductCredit(userId, 'Photo edit');

    // Run edit
    const result = await editImage({ prompt: enhancedPrompt, imageUrl, category });

    // Delete loading message
    try {
      await ctx.deleteMessage(processingMsg.message_id);
    } catch (_) {}

    if (!result.success) {
      await refundCredit(userId, 'Edit failed - auto refund');
      await updateGeneration(generationId, { status: 'failed', error_message: result.error });
      await ctx.replyWithMarkdown(messages.generationFailed);
      return;
    }

    // Moderate output
    const outputModeration = moderateOutput({ has_nsfw_concepts: result.hasNsfwConcepts });
    if (!outputModeration.safe) {
      await refundCredit(userId, 'NSFW output - auto refund');
      await updateGeneration(generationId, { status: 'failed', error_message: 'NSFW output' });
      await ctx.replyWithMarkdown(messages.contentViolation);
      return;
    }

    // Update generation
    await updateGeneration(generationId, {
      status: 'success',
      image_url: result.imageUrl,
      model_used: result.modelUsed,
    });

    // Clear temp image
    clearTempImage(userId);

    // Get updated balance
    const updatedUser = await getUser(userId);
    const remainingCredits = updatedUser?.credits ?? 0;

    // Send result
    await ctx.replyWithPhoto(
      { url: result.imageUrl },
      {
        caption: `${messages.generationSuccess}\n\n💰 *${remainingCredits} credits* remaining`,
        parse_mode: 'Markdown',
        reply_markup: postGenerationKeyboard.reply_markup,
      }
    );

    if (remainingCredits <= 2 && remainingCredits > 0) {
      await ctx.replyWithMarkdown(messages.lowCreditsWarning(remainingCredits), lowCreditsKeyboard);
    }

    // Store in session
    if (ctx.session) {
      ctx.session.lastImageUrl = result.imageUrl;
      ctx.session.lastPrompt = prompt;
      ctx.session.lastEnhancedPrompt = enhancedPrompt;
      ctx.session.lastCategory = category;
    }

    await logAnalytics('edit_success', userId, { category });

  } catch (error) {
    console.error('Edit generation error:', error);

    if (processingMsg) {
      try { await ctx.deleteMessage(processingMsg.message_id); } catch (_) {}
    }

    if (generationId) {
      try {
        await refundCredit(userId, 'Unexpected error - auto refund');
        await updateGeneration(generationId, { status: 'failed', error_message: error.message });
      } catch (_) {}
    }

    await ctx.replyWithMarkdown(messages.generationFailed);
  }
}

// Handle regenerate from post generation menu
export async function handleRegenerate(ctx) {
  if (!ctx.session?.lastPrompt || !ctx.session?.lastCategory) {
    await ctx.replyWithMarkdown('⚠️ *Nothing to regenerate.*\n\nStart a new creation from the menu.', {
      reply_markup: { inline_keyboard: [[{ text: '🏠 Main Menu', callback_data: 'go_home' }]] },
    });
    return;
  }

  await ctx.answerCbQuery('🔄 Regenerating...');
  await handleGeneration(ctx, {
    prompt: ctx.session.lastPrompt,
    category: ctx.session.lastCategory,
  });
}

// Handle restyle from post generation menu
export async function handleRestyle(ctx) {
  if (!ctx.session?.lastImageUrl) {
    await ctx.replyWithMarkdown('⚠️ *Nothing to restyle.*\n\nStart a new creation from the menu.');
    return;
  }

  await ctx.answerCbQuery('🎨 Choose a style...');
  await ctx.replyWithMarkdown(
    `🎨 *New Style*\n\nDescribe the style you want to apply:\n\n💡 _Examples:_\n• "Watercolor painting style"\n• "Cyberpunk aesthetic"\n• "Vintage film photography"\n• "Studio Ghibli animation style"`,
  );

  if (ctx.session) {
    ctx.session.awaitingRestyle = true;
  }
}