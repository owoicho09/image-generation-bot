import { createServer } from 'http';
import config from '../config/index.js';

export function startWebhookServer(bot) {
  const { webhookPort, secretToken, webhookDomain, token } = config.telegram;

  // Set webhook with Telegram automatically on startup
  const webhookPath = `/webhook/${token}`;
  const webhookUrl = `${webhookDomain}${webhookPath}`;

  const server = createServer(async (req, res) => {
    // Health check endpoint
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
      return;
    }

    // Webhook endpoint
    if (req.method === 'POST' && req.url === webhookPath) {
      // Verify secret token from Telegram
      const incomingSecret = req.headers['x-telegram-bot-api-secret-token'];
      if (incomingSecret !== secretToken) {
        console.warn('⚠️ Unauthorized webhook request blocked');
        res.writeHead(401);
        res.end('Unauthorized');
        return;
      }

      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', async () => {
        try {
          const update = JSON.parse(body);
          await bot.handleUpdate(update);
          res.writeHead(200);
          res.end('OK');
        } catch (err) {
          console.error('❌ Webhook processing error:', err);
          res.writeHead(500);
          res.end('Error');
        }
      });
      return;
    }

    // Catch all
    res.writeHead(404);
    res.end('Not found');
  });

  server.listen(webhookPort, async () => {
    console.log(`🚀 Webhook server running on port ${webhookPort}`);

    // Auto-register webhook with Telegram using env vars
    try {
      await bot.telegram.setWebhook(webhookUrl, {
        secret_token: secretToken,
        allowed_updates: ['message', 'callback_query', 'pre_checkout_query', 'successful_payment'],
      });
      console.log(`✅ Webhook auto-registered: ${webhookUrl}`);

      // Verify it was set correctly
      const info = await bot.telegram.getWebhookInfo();
      console.log(`📡 Webhook status: ${info.url}`);
      console.log(`📬 Pending updates: ${info.pending_update_count}`);
    } catch (err) {
      console.error('❌ Failed to register webhook:', err.message);
    }
  });

  return server;
}