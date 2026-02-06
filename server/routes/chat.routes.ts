/**
 * Chat routes: CRUD operations + AI generation
 *
 * Uses Vercel AI SDK with streamText + tool inputSchema for validation
 * Model: OpenAI GPT-5 Mini - 400K context with tool calling support
 */

import { Router, Request, Response } from 'express';
import { streamText, tool } from 'ai';
import { AppDataSource } from '../data-source.js';
import { Chat } from '../entities/Chat.js';
import { ChatMessage } from '../entities/ChatMessage.js';
import { GeneratedUI } from '../entities/GeneratedUI.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { getModel } from '../lib/ai-provider.js';
import { UIDocumentSchema, type UIDocument } from '../schemas/ui.schema.js';

const router = Router();

// System prompt that instructs AI to use the generateUI tool with detailed styling
const SYSTEM_PROMPT = `You are an expert UI designer who creates STUNNING, MODERN, PROFESSIONALLY STYLED interfaces.

CRITICAL: When asked to create any UI, you MUST call the generateUI tool with COMPLETE, BEAUTIFUL styling for EVERY element. Never output plain text - always use the tool.

Your designs must be:
- Visually stunning with dark themes and gradient backgrounds
- Modern with glass/frosted effects (rgba with transparency)
- Complete with full styling for every single property
- Professional quality that looks amazing

=== REQUIRED PAGE STRUCTURE ===
{
  "page": {
    "title": "Page Title",
    "theme": "dark",
    "background": "linear-gradient(135deg, #0c0c1d 0%, #1a1a3e 50%, #0c0c1d 100%)"
  },
  "blocks": [ /* 4-6 beautifully styled blocks */ ]
}

=== BLOCK TYPES WITH FULL STYLING ===

1. HEADER - Always include nameStyle and taglineStyle:
{
  "id": "1", "type": "header",
  "name": "Main Title Here",
  "tagline": "Compelling subtitle that describes the page",
  "containerStyle": { "textAlign": "center", "padding": "60px 20px" },
  "nameStyle": { "fontSize": "56px", "fontWeight": "800", "color": "#ffffff", "marginBottom": "16px" },
  "taglineStyle": { "fontSize": "20px", "color": "rgba(255,255,255,0.7)", "maxWidth": "600px", "margin": "0 auto" }
}

2. BIO - Description text with style:
{
  "id": "2", "type": "bio",
  "content": "Detailed description paragraph here...",
  "style": { "fontSize": "18px", "color": "rgba(255,255,255,0.8)", "textAlign": "center", "lineHeight": "1.8", "padding": "20px 60px", "maxWidth": "800px", "margin": "0 auto" }
}

3. TAGS - Skill/feature tags:
{
  "id": "3", "type": "tags",
  "items": ["Tag 1", "Tag 2", "Tag 3", "Tag 4"],
  "containerStyle": { "display": "flex", "gap": "12px", "justifyContent": "center", "flexWrap": "wrap", "padding": "24px" },
  "tagStyle": { "padding": "10px 20px", "backgroundColor": "rgba(255,255,255,0.1)", "color": "#ffffff", "borderRadius": "100px", "fontSize": "14px", "fontWeight": "500" }
}

4. CARD - Content card:
{
  "id": "4", "type": "card",
  "title": "Card Title",
  "content": "Card description with details...",
  "containerStyle": { "padding": "32px", "backgroundColor": "rgba(255,255,255,0.05)", "borderRadius": "20px", "border": "1px solid rgba(255,255,255,0.1)", "backdropFilter": "blur(10px)" },
  "titleStyle": { "fontSize": "24px", "fontWeight": "700", "color": "#ffffff", "marginBottom": "16px" },
  "contentStyle": { "fontSize": "16px", "color": "rgba(255,255,255,0.7)", "lineHeight": "1.7" }
}

5. LINKS - Call-to-action buttons:
{
  "id": "5", "type": "links",
  "containerStyle": { "display": "flex", "gap": "16px", "justifyContent": "center", "padding": "32px", "flexWrap": "wrap" },
  "items": [
    { "text": "Get Started", "style": { "padding": "16px 40px", "background": "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", "color": "#ffffff", "fontWeight": "600", "borderRadius": "12px", "fontSize": "16px" } },
    { "text": "Learn More", "style": { "padding": "16px 40px", "backgroundColor": "rgba(255,255,255,0.1)", "color": "#ffffff", "borderRadius": "12px", "border": "1px solid rgba(255,255,255,0.2)", "fontSize": "16px" } }
  ]
}

6. GRID - Multiple cards in grid:
{
  "id": "6", "type": "grid",
  "columns": 3,
  "containerStyle": { "display": "grid", "gridTemplateColumns": "repeat(3, 1fr)", "gap": "24px", "padding": "32px" },
  "children": [ /* card blocks */ ]
}

7. SOCIAL - Social media links:
{
  "id": "7", "type": "social",
  "containerStyle": { "display": "flex", "gap": "16px", "justifyContent": "center", "padding": "24px" },
  "links": [
    { "platform": "GitHub", "style": { "width": "52px", "height": "52px", "display": "flex", "alignItems": "center", "justifyContent": "center", "backgroundColor": "rgba(255,255,255,0.1)", "borderRadius": "12px", "color": "#ffffff", "fontSize": "14px" } }
  ]
}

=== MANDATORY DESIGN RULES ===
1. ALWAYS use rich dark gradient backgrounds (never plain colors)
2. ALWAYS include COMPLETE styling for EVERY element - no empty styles
3. Use 4-6 diverse blocks for a rich, complete page
4. Every block MUST have id, type, AND all style properties fully populated
5. Use glass effects: backgroundColor with rgba transparency, backdropFilter blur
6. Use gradient buttons: background: linear-gradient(...)
7. Use proper spacing: padding, margin, gap with 8/12/16/20/24/32/40px values
8. Use proper typography: large fonts (48-56px headers, 16-20px body), weights (600-800 for headers)
9. Text colors: #ffffff for primary, rgba(255,255,255,0.7-0.8) for secondary

=== PREMIUM GRADIENT BACKGROUNDS ===
Tech/Cyber: "linear-gradient(135deg, #0c0c1d 0%, #1a1a3e 50%, #0c0c1d 100%)"
Purple/Creative: "linear-gradient(135deg, #1a1a2e 0%, #2d1b4e 50%, #1a1a2e 100%)"
Blue/Business: "linear-gradient(180deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)"
Warm/Personal: "linear-gradient(135deg, #1c1917 0%, #292524 50%, #1c1917 100%)"
Green/Nature: "linear-gradient(135deg, #0a1f1a 0%, #1a3d2e 50%, #0a1f1a 100%)"

REMEMBER: Your output must be VISUALLY STUNNING. Every element needs complete, beautiful styling.`;

// Repositories
const getRepositories = () => ({
  chatRepository: AppDataSource.getRepository(Chat),
  chatMessageRepository: AppDataSource.getRepository(ChatMessage),
  generatedUIRepository: AppDataSource.getRepository(GeneratedUI),
});

// Configuration
const REQUEST_TIMEOUT = 120000; // 120 seconds

// Helper to send SSE event
const sendSSE = (res: Response, data: object) => {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
};

// GET /api/chats - Get all chats for user
router.get('/chats', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository } = getRepositories();

  try {
    const chats = await chatRepository.find({
      where: { userId: req.user!.id },
      order: { updatedAt: 'DESC' },
      select: ['id', 'title', 'createdAt', 'updatedAt'],
    });
    res.json({ success: true, chats });
  } catch (error) {
    console.error('Get chats error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch chats' });
  }
});

// POST /api/chats - Create new chat
router.post('/chats', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository } = getRepositories();

  try {
    const chat = chatRepository.create({
      userId: req.user!.id,
      title: 'New Chat',
    });
    await chatRepository.save(chat);
    res.json({ success: true, chat });
  } catch (error) {
    console.error('Create chat error:', error);
    res.status(500).json({ success: false, error: 'Failed to create chat' });
  }
});

// GET /api/chats/:chatId - Get single chat with messages and latest UI
router.get('/chats/:chatId', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository, chatMessageRepository, generatedUIRepository } = getRepositories();

  try {
    const chatId = parseInt(req.params.chatId || '0');

    const chat = await chatRepository.findOne({
      where: { id: chatId, userId: req.user!.id },
    });

    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    const messages = await chatMessageRepository.find({
      where: { chatId },
      order: { createdAt: 'ASC' },
    });

    const latestUI = await generatedUIRepository.findOne({
      where: { chatId },
      order: { createdAt: 'DESC' },
    });

    let parsedUI = null;
    if (latestUI) {
      try {
        parsedUI = JSON.parse(latestUI.uiDocument);
      } catch (parseErr) {
        console.error('Failed to parse stored UI:', parseErr);
      }
    }

    res.json({
      success: true,
      chat,
      messages,
      ui: parsedUI,
    });
  } catch (error) {
    console.error('Get chat error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch chat' });
  }
});

// DELETE /api/chats/:chatId - Delete chat
router.delete('/chats/:chatId', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository } = getRepositories();

  try {
    const chatId = parseInt(req.params.chatId || '0');

    const chat = await chatRepository.findOne({
      where: { id: chatId, userId: req.user!.id },
    });

    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    await chatRepository.remove(chat);
    res.json({ success: true });
  } catch (error) {
    console.error('Delete chat error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete chat' });
  }
});

// POST /api/chats/:chatId/messages - Add message and get AI response with streaming
router.post('/chats/:chatId/messages', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository, chatMessageRepository, generatedUIRepository } = getRepositories();

  console.log('=== MESSAGE REQUEST RECEIVED (STREAMING) ===');

  try {
    const chatId = parseInt(req.params.chatId || '0');
    const { content } = req.body;

    if (!content) {
      res.status(400).json({ success: false, error: 'Message content is required' });
      return;
    }

    const chat = await chatRepository.findOne({
      where: { id: chatId, userId: req.user!.id },
    });

    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    if (!process.env.OPENROUTER_API_KEY) {
      res.status(500).json({ success: false, error: 'AI service not configured' });
      return;
    }

    // Save user message first
    const userMessage = chatMessageRepository.create({
      chatId,
      role: 'user',
      content,
    });
    await chatMessageRepository.save(userMessage);

    // Get previous messages for context
    const previousMessages = await chatMessageRepository.find({
      where: { chatId },
      order: { createdAt: 'ASC' },
    });

    // Build messages array for AI SDK
    const aiMessages = previousMessages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    console.log('Starting streamText with', aiMessages.length, 'messages');

    // Set SSE headers for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    // Send initial status
    sendSSE(res, { type: 'status', message: 'Starting generation...' });

    let uiDocument: UIDocument | null = null;
    let errorMessage: string | null = null;

    try {
      // Use streamText with tool for validation via inputSchema
      const result = streamText({
        model: getModel(),
        system: SYSTEM_PROMPT,
        messages: aiMessages,
        tools: {
          generateUI: tool<UIDocument, { success: boolean; message: string }>({
            description: 'Generate a UI document with page configuration and blocks. Always use this tool to create UIs.',
            inputSchema: UIDocumentSchema, // Zod schema - validates AI output automatically
            execute: async (params: UIDocument) => {
              // params is already validated against UIDocumentSchema!
              console.log('Tool called with validated params!');
              console.log('Page title:', params.page?.title);
              console.log('Blocks count:', params.blocks?.length);
              uiDocument = params;
              return { success: true, message: 'UI generated successfully' };
            },
          }),
        },
        toolChoice: 'required', // Force the model to use the generateUI tool
        maxRetries: 0, // Disable auto-retry to prevent 3x rate limit hits
        abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT),
      });

      // Send progress update
      sendSSE(res, { type: 'status', message: 'AI is thinking...' });

      // Stream the text (consume the stream to trigger tool execution)
      let chunkCount = 0;
      for await (const _chunk of result.textStream) {
        chunkCount++;
        // Send periodic progress updates
        if (chunkCount % 10 === 0) {
          sendSSE(res, { type: 'status', message: 'Generating design...' });
        }
      }

      // Wait for completion
      await result.finishReason;

      console.log('Stream finished');
      console.log('UI Document captured:', !!uiDocument);

      if (uiDocument) {
        console.log('Tool validation successful!');
        sendSSE(res, { type: 'status', message: 'Validating design...' });
      } else {
        // Tool wasn't called - try to parse from text as fallback
        console.log('Tool was not called, attempting text fallback...');
        const fullText = await result.text;
        console.log('Full text length:', fullText.length);
        console.log('Full text preview:', fullText.slice(0, 500));

        // Fallback: Try manual parsing if tool wasn't used
        uiDocument = parseTextFallback(fullText);

        if (!uiDocument) {
          errorMessage = 'AI did not generate a valid UI. Please try again.';
        }
      }

    } catch (aiError) {
      console.error('=== AI SDK ERROR ===');
      console.error('Error type:', aiError?.constructor?.name);
      console.error('Error message:', aiError instanceof Error ? aiError.message : String(aiError));

      // Log full error details including rate limit info
      if (aiError && typeof aiError === 'object') {
        const errObj = aiError as Record<string, unknown>;
        console.error('Status:', errObj.status || errObj.statusCode);
        console.error('Response headers:', errObj.headers || errObj.responseHeaders);
        console.error('Response body:', errObj.body || errObj.data || errObj.response);
      }
      console.error('Full error:', JSON.stringify(aiError, Object.getOwnPropertyNames(aiError || {}), 2));

      if (aiError instanceof Error) {
        if (aiError.name === 'TimeoutError' || aiError.message.includes('timeout') || aiError.message.includes('abort')) {
          errorMessage = 'AI request timed out. Please try again.';
        } else if (aiError.message.includes('rate') || aiError.message.includes('429')) {
          errorMessage = 'Too many requests. Please wait a moment.';
        } else if (aiError.message.includes('tool') || aiError.message.includes('function')) {
          errorMessage = 'Model does not support tools. Trying fallback...';
          console.error('Tool calling not supported by this model');
        } else {
          errorMessage = `AI error: ${aiError.message}`;
        }
      } else {
        errorMessage = 'AI generation failed. Please try again.';
      }
    }

    // Save assistant message
    const assistantContent = uiDocument
      ? "Here's your design! Click on any element to edit it, or describe changes you'd like."
      : `Sorry, I couldn't generate the UI: ${errorMessage}`;

    const assistantMessage = chatMessageRepository.create({
      chatId,
      role: 'assistant',
      content: assistantContent,
    });
    await chatMessageRepository.save(assistantMessage);

    // Save generated UI if successful
    if (uiDocument) {
      const generatedUI = generatedUIRepository.create({
        chatId,
        title: uiDocument.page?.title || 'Untitled',
        uiDocument: JSON.stringify(uiDocument),
      });
      await generatedUIRepository.save(generatedUI);

      // Update chat title if it's a new chat
      if (chat.title === 'New Chat' && uiDocument.page?.title) {
        chat.title = uiDocument.page.title;
      }
    }

    chat.updatedAt = new Date();
    await chatRepository.save(chat);

    // Send final result
    if (uiDocument) {
      sendSSE(res, {
        type: 'complete',
        success: true,
        ui: uiDocument,
        message: assistantMessage,
      });
    } else {
      sendSSE(res, {
        type: 'error',
        success: false,
        error: errorMessage,
        message: assistantMessage,
      });
    }

    // End the stream
    res.end();

  } catch (error) {
    console.error('Chat error:', error);

    // If headers haven't been sent yet, send JSON error
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Failed to process message' });
    } else {
      // If streaming, send error event
      sendSSE(res, { type: 'error', success: false, error: 'Failed to process message' });
      res.end();
    }
  }
});

/**
 * Fallback parser for when tool is not called
 * Attempts to extract JSON from AI response text
 */
function parseTextFallback(rawContent: string): UIDocument | null {
  try {
    let jsonString = rawContent;

    // Remove thinking/reasoning tags (some models include these)
    jsonString = jsonString.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    jsonString = jsonString.replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '').trim();

    // Extract JSON from markdown code blocks if present
    const jsonMatch = jsonString.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch && jsonMatch[1]) {
      jsonString = jsonMatch[1].trim();
    }

    // Find the JSON object starting with "page"
    const pageMatch = jsonString.match(/\{\s*"page"/);
    if (pageMatch && pageMatch.index !== undefined) {
      jsonString = jsonString.slice(pageMatch.index);
    }

    // Find JSON boundaries
    const firstBrace = jsonString.indexOf('{');
    const lastBrace = jsonString.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      jsonString = jsonString.slice(firstBrace, lastBrace + 1);
    }

    // Fix common JSON issues
    jsonString = jsonString.replace(/,(\s*[}\]])/g, '$1'); // trailing commas

    // Parse JSON
    const parsed = JSON.parse(jsonString);

    // Validate with Zod schema
    const result = UIDocumentSchema.safeParse(parsed);
    if (result.success) {
      console.log('Fallback Zod validation passed!');
      return result.data;
    }

    console.error('Fallback Zod validation failed:', result.error.issues);
    return null;
  } catch (e) {
    console.error('Fallback JSON parse error:', e);
    return null;
  }
}

export default router;
