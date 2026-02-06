/**
 * AI Provider Configuration
 *
 * Configures OpenAI SDK to use OpenRouter API
 * Uses .chat() to force Chat Completions API (not Responses API)
 */

import { createOpenAI } from '@ai-sdk/openai';

// OpenRouter-compatible provider
export const openrouter = createOpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
  headers: {
    'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:3000',
    'X-Title': 'ChampAI',
  },
});

// Model configuration
// OpenAI GPT-5 Mini - 400K context, tool calling support
// Cost: $0.25/M input, $2/M output
export const AI_MODEL = 'openai/gpt-5-mini';

// Get the model instance using .chat() to force Chat Completions API
// openrouter(model) defaults to Responses API which OpenRouter doesn't support
// openrouter.chat(model) uses Chat Completions API which OpenRouter supports
export function getModel() {
  return openrouter.chat(AI_MODEL);
}
