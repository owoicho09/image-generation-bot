// In-memory store for temp image URLs during edit sessions
// Keyed by telegram user id
const tempImageStore = new Map();

// Save user's uploaded image URL for edit flow
export function saveTempImage(userId, imageUrl) {
  tempImageStore.set(userId, {
    url: imageUrl,
    savedAt: Date.now(),
  });
}

// Get user's temp image
export function getTempImage(userId) {
  const entry = tempImageStore.get(userId);
  if (!entry) return null;

  // Expire after 30 minutes
  const thirtyMinutes = 30 * 60 * 1000;
  if (Date.now() - entry.savedAt > thirtyMinutes) {
    tempImageStore.delete(userId);
    return null;
  }

  return entry.url;
}

// Clear temp image after use
export function clearTempImage(userId) {
  tempImageStore.delete(userId);
}

// Auto cleanup every hour
setInterval(() => {
  const now = Date.now();
  const thirtyMinutes = 30 * 60 * 1000;
  for (const [userId, entry] of tempImageStore.entries()) {
    if (now - entry.savedAt > thirtyMinutes) {
      tempImageStore.delete(userId);
    }
  }
}, 60 * 60 * 1000);