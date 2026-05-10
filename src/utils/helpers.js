// Format credit balance display
export function formatCredits(credits) {
  if (credits === 0) return '0 credits';
  if (credits === 1) return '1 credit';
  return `${credits} credits`;
}

// Get user display name
export function getDisplayName(ctx) {
  const user = ctx.from;
  return user.first_name || user.username || 'there';
}

// Sleep helper for delays
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Truncate long prompts for display
export function truncatePrompt(prompt, maxLength = 100) {
  if (prompt.length <= maxLength) return prompt;
  return prompt.substring(0, maxLength) + '...';
}

// Check if string contains blocked keywords
export function containsBlockedKeywords(text) {
  const blocked = [
    'nude', 'naked', 'nsfw', 'porn', 'explicit',
    'child', 'minor', 'underage', 'gore', 'violence',
    'kill', 'murder', 'terrorist', 'weapon',
  ];
  const lower = text.toLowerCase();
  return blocked.some((word) => lower.includes(word));
}

// Format timestamp to readable date
export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

// Generate a short ID for referencing generations
export function shortId(uuid) {
  return uuid.split('-')[0].toUpperCase();
}