import { fal } from '@fal-ai/client';
import config from '../config/index.js';

fal.config({ credentials: config.fal.apiKey });

// Model map per category and tier
const MODELS = {
  free: 'fal-ai/flux/schnell',
  standard: 'fal-ai/flux/dev',
  premium: 'fal-ai/flux-pro',
  edit: 'fal-ai/flux/dev/image-to-image',
};

// Pick model based on user tier and generation type
function selectModel(category, isFreeGeneration) {
  if (isFreeGeneration) return MODELS.free;
  if (category === 'edit_photo') return MODELS.edit;
  if (category === 'portrait') return MODELS.premium;
  return MODELS.standard;
}

// Generate image from text prompt
export async function generateImage({ prompt, category, isFreeGeneration = false }) {
  const model = selectModel(category, isFreeGeneration);

  const input = {
    prompt,
    num_inference_steps: isFreeGeneration ? 4 : 28,
    guidance_scale: isFreeGeneration ? 3.5 : 7.5,
    num_images: 1,
    enable_safety_checker: true,
    image_size: getImageSize(category),
  };

  try {
    const result = await fal.subscribe(model, {
      input,
      logs: false,
    });

    return {
      success: true,
      imageUrl: result.data.images[0].url,
      modelUsed: model,
      hasNsfwConcepts: result.data.has_nsfw_concepts,
    };
  } catch (error) {
    console.error('fal.ai generation error:', error.message);
    return {
      success: false,
      error: error.message,
      modelUsed: model,
    };
  }
}

// Edit existing image
export async function editImage({ prompt, imageUrl, category }) {
  const model = MODELS.edit;

  try {
    const result = await fal.subscribe(model, {
      input: {
        prompt,
        image_url: imageUrl,
        num_inference_steps: 28,
        strength: 0.85,
        guidance_scale: 7.5,
        enable_safety_checker: true,
      },
      logs: false,
    });

    return {
      success: true,
      imageUrl: result.data.images[0].url,
      modelUsed: model,
      hasNsfwConcepts: result.data.has_nsfw_concepts,
    };
  } catch (error) {
    console.error('fal.ai edit error:', error.message);
    return {
      success: false,
      error: error.message,
      modelUsed: model,
    };
  }
}

// Image size per category
function getImageSize(category) {
  const sizes = {
    portrait: 'portrait_4_3',
    marketing: 'landscape_16_9',
    ai_art: 'square_hd',
    edit_photo: 'square_hd',
  };
  return sizes[category] || 'square_hd';
}

// Get model display name for user messages
export function getModelDisplayName(modelId) {
  const names = {
    [MODELS.free]: 'Flux Schnell',
    [MODELS.standard]: 'Flux Dev',
    [MODELS.premium]: 'Flux Pro',
    [MODELS.edit]: 'Flux Edit',
  };
  return names[modelId] || modelId;
}