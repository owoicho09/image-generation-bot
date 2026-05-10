// In-memory rate limiter
// Tracks requests per user per time window
const requestCounts = new Map();
const WINDOW_MS = 10000; // 10 seconds
const MAX_REQUESTS = 5;  // max 5 requests per 10 seconds

export function setupRateLimitMiddleware(bot) {
  bot.use(async (ctx, next) => {
    if (!ctx.from) return next();

    const userId = ctx.from.id;
    const now = Date.now();

    if (!requestCounts.has(userId)) {
      requestCounts.set(userId, { count: 1, windowStart: now });
      return next();
    }

    const userData = requestCounts.get(userId);

    // Reset window if expired
    if (now - userData.windowStart > WINDOW_MS) {
      requestCounts.set(userId, { count: 1, windowStart: now });
      return next();
    }

    // Increment count
    userData.count++;

    if (userData.count > MAX_REQUESTS) {
      await ctx.replyWithMarkdown(
        '⚠️ *Slow down!*\n\nYou are sending too many requests.\nPlease wait a moment and try again.'
      );
      return;
    }

    return next();
  });
}

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [userId, data] of requestCounts.entries()) {
    if (now - data.windowStart > WINDOW_MS * 10) {
      requestCounts.delete(userId);
    }
  }
}, 5 * 60 * 1000);