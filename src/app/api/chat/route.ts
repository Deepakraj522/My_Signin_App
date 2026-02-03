import { NextRequest, NextResponse } from 'next/server';
import { getSystemPrompt } from '@/lib/schema/system-prompt';
import { ChatMessage, UIDocument, ChatAPIResponse } from '@/lib/types/ui';

// OpenRouter API configuration
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'tngtech/deepseek-r1t-chimera:free';

interface RequestBody {
  messages: ChatMessage[];
}

/**
 * Parse AI response to extract JSON
 * Handles thinking tags, markdown wrappers, and common JSON issues
 */
function parseAIResponse(content: string): UIDocument | null {
  try {
    let jsonString = content;

    // Step 1: Remove thinking/reasoning tags
    jsonString = jsonString.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    jsonString = jsonString.replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '').trim();
    jsonString = jsonString.replace(/<thoughts>[\s\S]*?<\/thoughts>/gi, '').trim();
    jsonString = jsonString.replace(/<output>|<\/output>/gi, '').trim();

    // Step 2: Remove markdown code block wrapper
    const jsonMatch = jsonString.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonString = jsonMatch[1].trim();
    }

    // Step 3: Find the JSON object (starts with {"page")
    const pageMatch = jsonString.match(/\{\s*"page"/);
    if (pageMatch && pageMatch.index !== undefined) {
      jsonString = jsonString.slice(pageMatch.index);
    }

    // Step 4: Remove text before { and after }
    const firstBrace = jsonString.indexOf('{');
    const lastBrace = jsonString.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      jsonString = jsonString.slice(firstBrace, lastBrace + 1);
    }

    // Step 5: Fix common JSON issues - trailing commas
    jsonString = jsonString.replace(/,(\s*[}\]])/g, '$1');

    // Step 6: Parse JSON
    const uiDocument = JSON.parse(jsonString) as UIDocument;

    return uiDocument;
  } catch (error) {
    console.error('JSON parse error:', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get API key from environment
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      console.error('OpenRouter API key not configured');
      return NextResponse.json(
        { success: false, error: 'AI service not configured. Please add OPENROUTER_API_KEY to .env' } as ChatAPIResponse,
        { status: 500 }
      );
    }

    // Parse request body
    const body: RequestBody = await request.json();
    const { messages } = body;

    // Validate input
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { success: false, error: 'Messages array is required' } as ChatAPIResponse,
        { status: 400 }
      );
    }

    // Create system message with the prompt
    const systemMessage: ChatMessage = {
      role: 'system',
      content: getSystemPrompt()
    };

    // Build API messages array
    const apiMessages = [
      systemMessage,
      ...messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    ];

    // Create timeout controller (60 seconds)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    // Call OpenRouter API
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000',
        'X-Title': 'ChampAI UI Generator',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: apiMessages,
        temperature: 0.7,
        max_tokens: 4096,
        top_p: 0.9,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    // Check for API errors
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      console.error('OpenRouter API error:', response.status, errorText);
      return NextResponse.json(
        {
          success: false,
          error: `AI API error (${response.status}): ${errorText.substring(0, 200)}`,
        } as ChatAPIResponse,
        { status: 200 } // Return 200 so frontend can show error gracefully
      );
    }

    // Parse response
    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content || '';

    if (!rawContent) {
      return NextResponse.json(
        { success: false, error: 'No response from AI' } as ChatAPIResponse,
        { status: 200 }
      );
    }

    // Parse the JSON from AI response
    const uiDocument = parseAIResponse(rawContent);
    let parseError: string | null = null;

    if (!uiDocument) {
      parseError = 'AI generated malformed response. Please try again.';
      console.error('Failed to parse AI response:', rawContent.substring(0, 500));
    } else if (!uiDocument.page || !uiDocument.blocks) {
      parseError = 'AI generated incomplete design. Please try again.';
    } else if (!Array.isArray(uiDocument.blocks)) {
      parseError = 'Invalid design structure. Please try again.';
    }

    // Return response
    return NextResponse.json({
      success: !parseError,
      ui: parseError ? undefined : uiDocument,
      error: parseError || undefined,
      rawResponse: rawContent, // For debugging
    } as ChatAPIResponse);

  } catch (error) {
    console.error('Chat API error:', error);

    // Handle abort error (timeout)
    if (error instanceof Error && error.name === 'AbortError') {
      return NextResponse.json(
        { success: false, error: 'Request timed out. Please try again.' } as ChatAPIResponse,
        { status: 200 }
      );
    }

    return NextResponse.json(
      { success: false, error: 'Internal server error. Please try again.' } as ChatAPIResponse,
      { status: 500 }
    );
  }
}
