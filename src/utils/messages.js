export const messages = {
  welcome: (name) => `
🎨 *Welcome to PixelForge AI, ${name}!*

Transform your ideas into stunning images in seconds.

✨ What I can do for you:
- Edit & enhance your photos
- Create marketing flyers
- Generate AI artwork
- Create personal portraits

You have *1 free generation* to get started!

First, please read and accept our terms below 👇
`,

  tos: `
📋 *Terms of Service*

By using PixelForge AI you agree to:

- No illegal, harmful, or explicit content
- No images of real people without consent
- No content involving minors
- Misuse results in permanent ban
- Credits are non-refundable after use

Violations are tracked automatically.
`,

  welcomeBack: (name, credits) => `
👋 *Welcome back, ${name}!*

💰 Your balance: *${credits} credits*

What are we creating today? 👇
`,

  mainMenu: `🎨 *What do you want to create today?*`,

  chooseStyle: (category) => `
🎨 *${category}*

Describe what you want in detail.
The more specific you are, the better the result!

💡 _Example: "A professional headshot of a woman in her 30s, warm lighting, blurred office background"_
`,

  generating: `
⏳ *Generating your image...*

🎨 Enhancing your prompt...
🖼️ Creating your masterpiece...

Please wait, this takes 10-20 seconds ✨
`,

  generationSuccess: `
✨ *Here's your creation!*

Love it? Share it! Want changes? Use the options below 👇
`,

  generationFailed: `
😞 *Generation failed*

Your credit has been refunded automatically.
Please try again with a different prompt.
`,

  noCredits: `
😅 *You're out of credits!*

Pick a bundle below to continue creating 👇
`,

  creditBalance: (credits) => `💰 You have *${credits} credits* remaining`,

  lowCreditsWarning: (credits) => `
⚠️ *Running low!*
You only have *${credits} credit${credits === 1 ? '' : 's'}* left.

Top up to keep creating 👇
`,

  dailyFreeCredit: (name) => `
🎨 *Your free generation is ready, ${name}!*

A new free credit just dropped for you ✨
What are you creating today? 👇
`,

  purchaseSuccess: (bundle, credits) => `
🎉 *Payment successful!*

*${bundle}* bundle activated
✨ *${credits} credits* added to your account

Let's create something amazing! 👇
`,

  banned: `
🚫 *Account Suspended*

Your account has been suspended due to policy violations.
Contact support if you believe this is an error.
`,

  contentViolation: `
⚠️ *Content Policy Violation*

Your prompt contains content that violates our terms.
This has been logged. Repeated violations result in a ban.

Please try a different prompt.
`,

  accountInfo: (user) => `
👤 *Your Account*

💰 Credits: *${user.credits}*
📅 Member since: *${new Date(user.created_at).toLocaleDateString()}*
⚡ Strikes: *${user.strikes}/3*
`,

  editPhotoPrompt: `
✏️ *Edit a Photo*

Please send me the photo you want to edit 📸
`,

  describeEdit: `
✏️ *Got your photo!*

Now describe what changes you want:

💡 _Examples:_
- "Remove the background"
- "Make it look like a painting"
- "Change the sky to sunset"
- "Add a professional look"
`,

  portraitPrompt: `
🖼️ *Personal Portrait*

Describe the portrait you want:

💡 _Examples:_
- "Professional headshot, suit, confident smile"
- "Fantasy warrior portrait, dramatic lighting"
- "Cartoon version of a young man with glasses"
`,

  marketingPrompt: `
📢 *Marketing Flyer*

Describe your flyer:

💡 _Examples:_
- "Modern gym flyer, red and black, bold fonts"
- "Restaurant promo, luxury feel, gold accents"
- "Tech startup banner, minimalist, blue theme"
`,

  aiArtPrompt: `
🎨 *AI Art*

Describe the artwork you want:

💡 _Examples:_
- "Cyberpunk city at night, neon lights, rain"
- "Peaceful Japanese garden, cherry blossoms"
- "Abstract geometric art, vibrant colors"
`,
};