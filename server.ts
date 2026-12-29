import 'dotenv/config';
import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.post('/api/generate-reply', async (req, res) => {
    try {
      const {ticketId, customer, subject, category, priority, message, tone, businessName} = req.body ?? {};
      if (!customer || !subject || !message) {
        return res.status(400).json({error: 'Ticket customer, subject, and message are required.'});
      }

      const safeTone = typeof tone === 'string' && ['Empathetic', 'Concise', 'Formal'].includes(tone)
        ? tone
        : 'Empathetic';
      const safeBusiness = typeof businessName === 'string' && businessName.trim()
        ? businessName.trim()
        : 'BizMate Support Team';

      const ai = getGeminiClient();

      const prompt = [
        `Draft a customer support reply for the following ticket:`,
        `- Business: ${safeBusiness}`,
        `- Ticket ID: ${ticketId || 'N/A'}`,
        `- Customer: ${customer}`,
        `- Subject: ${subject}`,
        `- Category: ${category || 'General'}`,
        `- Priority: ${priority || 'Medium'}`,
        `- Customer Message: ${message}`,
        `- Desired Tone: ${safeTone}`,
        ``,
        `Write only the email/message reply body (including greeting and sign-off from ${safeBusiness} Support Team). Keep it clear, practical, and honest without fabricating tracking numbers, refund dates, or coupon codes.`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a senior customer support specialist for a retail and wholesale electronics distributor in Bangladesh. Write crisp, empathetic, trustworthy replies in English suitable for B2B buyers and retail customers. Do not invent fake tracking numbers, dates, or policy promises.',
        generation_config: {thinking_level: 'low'},
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return res.status(502).json({error: 'No reply text was returned by the model. Please try again.'});
      }

      return res.json({reply});
    } catch (err: unknown) {
      const errorObj = err as {status?: number; message?: string};
      const message = errorObj?.message || 'Failed to generate reply.';
      console.error('[/api/generate-reply] error:', message);

      if (message.includes('GEMINI_API_KEY is not configured')) {
        return res.status(500).json({error: 'Draft response service is currently unavailable because the server configuration is incomplete.'});
      }
      if (errorObj?.status === 403 || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        return res.status(403).json({error: 'Service authentication failed. Please contact your workspace administrator.'});
      }
      if (errorObj?.status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({error: 'Service rate limit reached. Please wait a moment and try again.'});
      }
      return res.status(500).json({error: message});
    }
  });

  app.post('/api/analyze-complaint', async (req, res) => {
    try {
      const {ticketId, customer, subject, category, priority, message, businessName} = req.body ?? {};
      if (!customer || !subject || !message) {
        return res.status(400).json({error: 'Ticket customer, subject, and message are required.'});
      }

      const safeBusiness = typeof businessName === 'string' && businessName.trim()
        ? businessName.trim()
        : 'BizMate Business';

      const ai = getGeminiClient();

      const prompt = [
        `Analyze the following customer support complaint for ${safeBusiness} (a retail/wholesale business in Bangladesh):`,
        `- Ticket ID: ${ticketId || 'N/A'}`,
        `- Customer: ${customer}`,
        `- Subject: ${subject}`,
        `- Existing Category: ${category || 'General'}`,
        `- Existing Priority: ${priority || 'Medium'}`,
        `- Message: ${message}`,
        ``,
        `Classify the customer's sentiment, operational urgency level, concise 1-sentence summary, concrete recommended next action for the team, and the best-fitting category (e.g., Billing, Delivery, Product Quality, Warranty, or General).`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a customer operations analyst for a Bangladeshi retail and wholesale SME platform. Return objective, concise structured triage JSON grounded only in the ticket text.',
        generation_config: {thinking_level: 'low'},
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              sentiment: {
                type: 'string',
                enum: ['Frustrated', 'Concerned', 'Neutral', 'Positive'],
              },
              urgencyLevel: {
                type: 'string',
                enum: ['Critical', 'High', 'Normal'],
              },
              summary: {type: 'string'},
              recommendedAction: {type: 'string'},
              suggestedCategory: {type: 'string'},
            },
            required: [
              'sentiment',
              'urgencyLevel',
              'summary',
              'recommendedAction',
              'suggestedCategory',
            ],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({error: 'No analysis was returned by the model. Please try again.'});
      }

      const analysis = JSON.parse(rawText);
      return res.json({analysis});
    } catch (err: unknown) {
      const errorObj = err as {status?: number; message?: string};
      const message = errorObj?.message || 'Failed to analyze complaint.';
      console.error('[/api/analyze-complaint] error:', message);

      if (message.includes('GEMINI_API_KEY is not configured')) {
        return res.status(500).json({error: 'Ticket review service is currently unavailable because the server configuration is incomplete.'});
      }
      if (errorObj?.status === 403 || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        return res.status(403).json({error: 'Service authentication failed. Please contact your workspace administrator.'});
      }
      if (errorObj?.status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({error: 'Service rate limit reached. Please wait a moment and try again.'});
      }
      return res.status(500).json({error: message});
    }
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BizMate server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
