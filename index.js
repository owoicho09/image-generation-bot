import { Telegraf } from 'telegraf';
import config from './src/config/index.js';
import { setupBot } from './src/bot/index.js';
import { startWebhookServer } from './src/webhook/index.js';
import { startCronJobs } from './src/jobs/dailyReset.js';

const bot = new Telegraf(config.telegram.token);

// Wire up all handlers and middleware
setupBot(bot);

// Start cron jobs
startCronJobs(bot);

// Launch mode
if (config.app.isDev) {
  bot.launch();
  console.log('🛠️  Bot running in polling mode (development)');
} else {
  startWebhookServer(bot);
}

// Graceful shutdown
process.once('SIGINT', () => {
  console.log('🛑 Shutting down...');
  bot.stop('SIGINT');
});
process.once('SIGTERM', () => {
  console.log('🛑 Shutting down...');
  bot.stop('SIGTERM');
});