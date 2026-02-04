/**
 * Chat routes: CRUD operations + AI generation
 */

import { Router, Request, Response } from 'express';
import { AppDataSource } from '../data-source.js';
import { Chat } from '../entities/Chat.js';
import { ChatMessage } from '../entities/ChatMessage.js';
import { GeneratedUI } from '../entities/GeneratedUI.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { getSystemPrompt } from '../lib/system-prompt.js';

const router = Router();

// Configuration
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://deepak-1.com:3000';
const AI_MODEL = 'tngtech/deepseek-r1t2-chimera:free';

// Repositories
const getRepositories = () => ({
  chatRepository: AppDataSource.getRepository(Chat),
  chatMessageRepository: AppDataSource.getRepository(ChatMessage),
  generatedUIRepository: AppDataSource.getRepository(GeneratedUI),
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

// POST /api/chats/:chatId/messages - Add message and get AI response
router.post('/chats/:chatId/messages', authMiddleware, async (req: Request, res: Response) => {
  const { chatRepository, chatMessageRepository, generatedUIRepository } = getRepositories();

  console.log('=== MESSAGE REQUEST RECEIVED ===');
  console.log('Chat ID:', req.params.chatId);
  console.log('User:', req.user?.username);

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

    // Save user message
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

    // Call AI API
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      res.status(500).json({ success: false, error: 'AI service not configured' });
      return;
    }

    const systemMessage = { role: 'system', content: getSystemPrompt() };
    const apiMessages = [
      systemMessage,
      ...previousMessages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000);

    console.log('Calling OpenRouter API with', apiMessages.length, 'messages');

    const aiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': FRONTEND_URL,
        'X-Title': 'ChampAI',
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: apiMessages,
        temperature: 0.7,
        max_tokens: 4096,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error status:', aiResponse.status);
      console.error('AI API error response:', errorText);

      let errorMessage = 'Provider returned error';
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error?.message) {
          errorMessage = errorJson.error.message;
        }
      } catch {
        // Keep default error message
      }

      res.status(200).json({
        success: false,
        error: errorMessage,
        message: userMessage,
      });
      return;
    }

    const aiData = (await aiResponse.json()) as {
      choices?: Array<{ message?: { content?: string; reasoning?: string } }>;
      error?: { message?: string };
    };
    console.log('AI API Response:', JSON.stringify(aiData, null, 2).slice(0, 500));

    if (aiData.error) {
      console.error('AI API returned error:', aiData.error);
      res.status(200).json({
        success: false,
        error: aiData.error.message || 'AI returned an error',
        message: userMessage,
      });
      return;
    }

    // Check both content and reasoning fields
    const rawContent =
      aiData.choices?.[0]?.message?.content || aiData.choices?.[0]?.message?.reasoning || '';
    console.log('Raw AI content length:', rawContent.length);
    console.log('Raw AI content preview:', rawContent.slice(0, 300));

    // Parse JSON from AI response
    let uiDocument = null;
    let parseError = null;

    try {
      let jsonString = rawContent;
      jsonString = jsonString.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      jsonString = jsonString.replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '').trim();

      const jsonMatch = jsonString.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch && jsonMatch[1]) {
        jsonString = jsonMatch[1].trim();
      }

      const pageMatch = jsonString.match(/\{\s*"page"/);
      if (pageMatch && pageMatch.index !== undefined) {
        jsonString = jsonString.slice(pageMatch.index);
      }

      const firstBrace = jsonString.indexOf('{');
      const lastBrace = jsonString.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1) {
        jsonString = jsonString.slice(firstBrace, lastBrace + 1);
      }

      jsonString = jsonString.replace(/,(\s*[}\]])/g, '$1');
      uiDocument = JSON.parse(jsonString);

      if (!uiDocument.page || !uiDocument.blocks) {
        parseError = 'Invalid UI structure';
        uiDocument = null;
      }
    } catch (e) {
      parseError = 'Failed to parse AI response';
      console.error('Parse error:', e);
      console.error('Attempted to parse:', rawContent.slice(0, 500));
    }

    // Save assistant message
    const assistantMessage = chatMessageRepository.create({
      chatId,
      role: 'assistant',
      content: uiDocument
        ? "Here's your design! Click on any element to edit it, or describe changes you'd like."
        : `Sorry, I couldn't generate the UI: ${parseError}`,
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

      // Update chat title
      if (chat.title === 'New Chat' && uiDocument.page?.title) {
        chat.title = uiDocument.page.title;
        await chatRepository.save(chat);
      }
    }

    // Update chat timestamp
    chat.updatedAt = new Date();
    await chatRepository.save(chat);

    res.json({
      success: !!uiDocument,
      message: assistantMessage,
      ui: uiDocument,
      error: parseError,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      res.status(200).json({ success: false, error: 'AI request timed out' });
      return;
    }
    console.error('Chat message error:', error);
    res.status(500).json({ success: false, error: 'Failed to process message' });
  }
});

export default router;
