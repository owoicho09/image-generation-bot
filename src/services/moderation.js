import { containsBlockedKeywords } from '../utils/helpers.js';

// Models we never run on free tier
const PREMIUM_ONLY_FEATURES = ['edit_photo', 'restyle'];

// Prompt moderation before any API call
export function moderatePrompt(prompt) {
  if (!prompt || prompt.trim().length === 0) {
    return { safe: false, reason: 'Empty prompt' };
  }

  if (prompt.length > 1000) {
    return { safe: false, reason: 'Prompt too long' };
  }

  if (containsBlockedKeywords(prompt)) {
    return { safe: false, reason: 'Content policy violation' };
  }

  return { safe: true };
}

// Output image moderation (checks fal.ai response)
export function moderateOutput(falResponse) {
  // fal.ai returns has_nsfw_concepts array
  if (falResponse?.has_nsfw_concepts) {
    const hasNsfw = falResponse.has_nsfw_concepts.some((v) => v === true);
    if (hasNsfw) {
      return { safe: false, reason: 'NSFW content detected in output' };
    }
  }
  return { safe: true };
}

// Check if feature requires paid credits
export function requiresPaidCredits(feature) {
  return PREMIUM_ONLY_FEATURES.includes(feature);
}