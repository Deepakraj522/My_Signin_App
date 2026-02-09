/**
 * Chat routes: CRUD operations + AI generation
 *
 * Uses Vercel AI SDK with streamText + tool inputSchema for validation
 * Model: OpenAI GPT-5 Mini - 400K context with tool calling support
 */

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { streamText, tool } from 'ai';
import { AppDataSource } from '../data-source.js';
import { Chat } from '../entities/Chat.js';
import { ChatMessage } from '../entities/ChatMessage.js';
import { GeneratedUI } from '../entities/GeneratedUI.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { getModel } from '../lib/ai-provider.js';
import { SYSTEM_PROMPT } from '../lib/system-prompt.js';
import { UIDocumentSchema, type UIDocument } from '../schemas/ui.schema.js';

const router = Router();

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

// GET /api/share/:token - Public endpoint to get UI by share token (no auth)
router.get('/share/:token', async (req: Request, res: Response) => {
  const { generatedUIRepository } = getRepositories();

  try {
    const token = req.params.token;
    if (!token) {
      res.status(400).json({ success: false, error: 'Token is required' });
      return;
    }

    const ui = await generatedUIRepository.findOne({
      where: { shareToken: token },
    });

    if (!ui) {
      res.status(404).json({ success: false, error: 'UI not found' });
      return;
    }

    let parsedUI = null;
    try {
      parsedUI = JSON.parse(ui.uiDocument);
    } catch {
      res.status(500).json({ success: false, error: 'Failed to parse UI' });
      return;
    }

    res.json({ success: true, ui: parsedUI, title: ui.title });
  } catch (error) {
    console.error('Share UI error:', error);
    res.status(500).json({ success: false, error: 'Failed to load shared UI' });
  }
});

// POST /api/chats/:chatId/share-token - Generate or get share token for a chat
router.post('/chats/:chatId/share-token', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository, generatedUIRepository } = getRepositories();

  try {
    const chatId = parseInt(req.params.chatId || '0');

    const chat = await chatRepository.findOne({
      where: { id: chatId, userId: req.user!.id },
    });

    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    const latestUI = await generatedUIRepository.findOne({
      where: { chatId },
      order: { createdAt: 'DESC' },
    });

    if (!latestUI) {
      res.status(404).json({ success: false, error: 'No UI found for this chat' });
      return;
    }

    // Reuse existing token or generate a new one
    if (!latestUI.shareToken) {
      latestUI.shareToken = crypto.randomBytes(16).toString('hex');
      await generatedUIRepository.save(latestUI);
    }

    res.json({ success: true, shareToken: latestUI.shareToken });
  } catch (error) {
    console.error('Share token error:', error);
    res.status(500).json({ success: false, error: 'Failed to generate share token' });
  }
});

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

// PUT /api/chats/:chatId/ui - Update UI document (persist inline edits)
router.put('/chats/:chatId/ui', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository, generatedUIRepository } = getRepositories();

  try {
    const chatId = parseInt(req.params.chatId || '0');
    const { uiDocument } = req.body;

    if (!uiDocument) {
      res.status(400).json({ success: false, error: 'uiDocument is required' });
      return;
    }

    const chat = await chatRepository.findOne({
      where: { id: chatId, userId: req.user!.id },
    });

    if (!chat) {
      res.status(404).json({ success: false, error: 'Chat not found' });
      return;
    }

    // Validate with Zod schema
    const validation = UIDocumentSchema.safeParse(uiDocument);
    if (!validation.success) {
      console.error('UI validation failed:', validation.error.issues);
      res.status(400).json({ success: false, error: 'Invalid UI document', issues: validation.error.issues });
      return;
    }

    // Update the most recent GeneratedUI record for this chat
    const latestUI = await generatedUIRepository.findOne({
      where: { chatId },
      order: { createdAt: 'DESC' },
    });

    if (latestUI) {
      latestUI.uiDocument = JSON.stringify(validation.data);
      latestUI.title = validation.data.page?.title || latestUI.title;
      await generatedUIRepository.save(latestUI);
    } else {
      // Create new record if none exists
      const newUI = generatedUIRepository.create({
        chatId,
        title: validation.data.page?.title || 'Untitled',
        uiDocument: JSON.stringify(validation.data),
      });
      await generatedUIRepository.save(newUI);
    }

    chat.updatedAt = new Date();
    await chatRepository.save(chat);

    res.json({ success: true });
  } catch (error) {
    console.error('Update UI error:', error);
    res.status(500).json({ success: false, error: 'Failed to update UI' });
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

    let uiDocument: UIDocument | null = null;
    let errorMessage: string | null = null;
    let streamedText = '';

    try {
      // Use streamText with tool - 'auto' lets AI write text AND call the tool
      const result = streamText({
        model: getModel(),
        system: SYSTEM_PROMPT,
        messages: aiMessages,
        tools: {
          generateUI: tool<UIDocument, { success: boolean; message: string }>({
            description: 'Generate a UI document with page configuration and blocks. Always use this tool to create UIs.',
            inputSchema: UIDocumentSchema, // Zod schema - validates AI output automatically
            execute: async (params: UIDocument) => {
              console.log('Tool called with validated params!');
              console.log('Page title:', params.page?.title);
              console.log('Blocks count:', params.blocks?.length);
              uiDocument = params;
              return { success: true, message: 'UI generated successfully' };
            },
          }),
        },
        toolChoice: 'auto', // Let AI describe what it's building, then call the tool
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT),
      });

      // Stream actual AI text to the frontend as it arrives
      let sentGenerating = false;
      for await (const chunk of result.textStream) {
        streamedText += chunk;
        // Send each text chunk so the user sees the AI "typing"
        if (chunk.trim()) {
          sendSSE(res, { type: 'text_delta', text: chunk });
        }
      }

      // If AI produced no text (went straight to tool), send a status
      if (!streamedText.trim() && !sentGenerating) {
        sentGenerating = true;
        sendSSE(res, { type: 'status', message: 'Generating your design...' });
      }

      // Wait for tool execution to complete
      await result.finishReason;

      console.log('Stream finished');
      console.log('UI Document captured:', !!uiDocument);
      console.log('Streamed text:', streamedText.slice(0, 200));

      if (uiDocument) {
        console.log('Tool validation successful!');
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

    // Save assistant message - use the actual AI-streamed text, fall back to defaults
    const assistantContent = uiDocument
      ? (streamedText.trim() || "Here's your design! Click on any element to edit it, or describe changes you'd like.")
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
