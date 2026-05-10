import cron from 'node-cron';
import { sendDailyFreeCredits, sendReEngagementNotifications } from '../bot/handlers/notification.js';

export function startCronJobs(bot) {

  // Daily free credit reset — runs every hour
  // Checks internally who qualifies based on 24hr window
  cron.schedule('0 * * * *', async () => {
    console.log('⏰ Running daily free credit check...');
    await sendDailyFreeCredits(bot);
  });

  // Re-engagement — runs every Sunday at 10am UTC
  cron.schedule('0 10 * * 0', async () => {
    console.log('📣 Running re-engagement notifications...');
    await sendReEngagementNotifications(bot);
  });

  console.log('✅ Cron jobs started');
}