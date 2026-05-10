import { setupSession } from './middleware/session.js';
import { setupAuthMiddleware } from './middleware/auth.js';
import { setupRateLimitMiddleware } from './middleware/rateLimit.js';
import { registerOnboarding } from './scenes/onboarding.js';
import { registerPortraitScene } from './scenes/portrait.js';
import { registerMarketingScene } from './scenes/marketingFlyer.js';
import { registerAiArtScene } from './scenes/aiArt.js';
import { registerEditPhotoScene } from './scenes/editPhoto.js';
import { registerPostGenerationHandlers } from './handlers/postGeneration.js';
import { registerPaymentHandlers } from './handlers/payment.js';
import { registerTextHandler } from './handlers/textHandler.js';

export function setupBot(bot) {

  // ── Middleware (order matters) ──────────────────────
  bot.use(setupSession());
  setupAuthMiddleware(bot);
  setupRateLimitMiddleware(bot);

  // ── Onboarding ──────────────────────────────────────
  registerOnboarding(bot);

  // ── Category Scenes ─────────────────────────────────
  registerPortraitScene(bot);
  registerMarketingScene(bot);
  registerAiArtScene(bot);
  registerEditPhotoScene(bot);

  // ── Action Handlers ─────────────────────────────────
  registerPostGenerationHandlers(bot);
  registerPaymentHandlers(bot);

  // ── Text + Photo Handler (must be last) ─────────────
  registerTextHandler(bot);

  console.log('✅ Bot handlers registered');
}