import { session } from 'telegraf';

// In-memory session store
// Each user gets their own session object
export function setupSession() {
  return session({
    defaultSession: () => ({
      // Current flow state
      currentCategory: null,
      awaitingPrompt: false,
      awaitingEditPhoto: false,
      awaitingEditDescription: false,
      awaitingRestyle: false,

      // Last generation data for post-gen menu
      lastImageUrl: null,
      lastPrompt: null,
      lastEnhancedPrompt: null,
      lastCategory: null,

      // Onboarding state
      tosAccepted: false,
    }),
  });
}