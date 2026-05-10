import { getOrCreateUser } from '../../services/credits.js';
import { messages } from '../../utils/messages.js';

export function setupAuthMiddleware(bot) {
  bot.use(async (ctx, next) => {
    // Skip if no user (channel posts etc)
    if (!ctx.from) return next();

    try {
      const user = await getOrCreateUser({
        id: ctx.from.id,
        username: ctx.from.username,
        first_name: ctx.from.first_name,
        last_name: ctx.from.last_name,
      });

      // Block banned users immediately
      if (user.is_banned) {
        await ctx.replyWithMarkdown(messages.banned);
        return;
      }

      // Attach user to context for easy access
      ctx.dbUser = user;

      return next();

    } catch (error) {
      console.error('Auth middleware error:', error);
      return next();
    }
  });
}