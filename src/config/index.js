import dotenv from 'dotenv';
dotenv.config();

const config = {
  telegram: {
    token: process.env.BOT_TOKEN,
    webhookDomain: process.env.WEBHOOK_DOMAIN,
    webhookPort: parseInt(process.env.WEBHOOK_PORT) || 3000,
    secretToken: process.env.WEBHOOK_SECRET_TOKEN,
  },
  fal: {
    apiKey: process.env.FAL_API_KEY,
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
  },
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
  },
  ton: {
    walletAddress: process.env.TON_WALLET_ADDRESS,
  },
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    isDev: process.env.NODE_ENV !== 'production',
  },
};

// Validate required env vars on startup
const required = [
  'BOT_TOKEN',
  'WEBHOOK_DOMAIN',
  'WEBHOOK_SECRET_TOKEN',
  'FAL_API_KEY',
  'OPENAI_API_KEY',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

export default config;