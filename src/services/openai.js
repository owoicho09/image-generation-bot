import OpenAI from 'openai';
import config from '../config/index.js';

const openai = new OpenAI({ apiKey: config.openai.apiKey });

export async function enhancePrompt(userPrompt, category) {
  const categoryContext = {
    portrait: 'professional portrait photography',
    marketing: 'marketing and advertising design',
    ai_art: 'creative digital artwork',
    edit_photo: 'photo editing and enhancement',
  };

  const context = categoryContext[category] || 'general image generation';

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 200,
      messages: [
        {
          role: 'system',
          content: `You are an expert image generation prompt engineer specializing in ${context}.
Your job is to enhance user prompts to produce stunning, high quality images.
Rules:
- Keep the user's original intent intact
- Add lighting, style, quality, and composition details
- Return ONLY the enhanced prompt, nothing else
- Maximum 150 words
- Never add harmful, explicit, or illegal content`,
        },
        {
          role: 'user',
          content: `Enhance this prompt for ${context}: "${userPrompt}"`,
        },
      ],
    });

    return response.choices[0].message.content.trim();
  } catch (error) {
    console.error('OpenAI enhancement error:', error.message);
    // Fall back to original prompt if enhancement fails
    return userPrompt;
  }
}