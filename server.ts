import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { classifyCivicComplaint, transcribeAndAnalyzeVoiceComplaint } from './server/aiService';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  // API health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'Swachh Nagar Civic API' });
  });

  // API endpoint for real AI text complaint classification
  app.post('/api/ai/classify', async (req, res) => {
    try {
      const { text, district, ward, language } = req.body || {};
      if (!text || typeof text !== 'string' || text.trim().length === 0) {
        return res.status(400).json({
          error: 'Complaint text is required for AI classification.',
        });
      }

      const result = await classifyCivicComplaint({
        text,
        district,
        ward,
        language,
      });

      return res.json(result);
    } catch (error: any) {
      console.error('AI Classification Server Error:', error);
      const statusCode = error.message?.includes('GEMINI_API_KEY') ? 503 : 500;
      return res.status(statusCode).json({
        error: error.message || 'An error occurred while analyzing the complaint with AI.',
      });
    }
  });

  // API endpoint for voice complaint transcription & multimodal AI analysis
  app.post('/api/ai/voice-complaint', async (req, res) => {
    try {
      const { audioBase64, audioMimeType, transcriptText, district, ward, language } = req.body || {};

      if (!audioBase64 && !transcriptText?.trim()) {
        return res.status(400).json({
          error: 'Either audio data or transcript text is required for voice complaint analysis.',
        });
      }

      const result = await transcribeAndAnalyzeVoiceComplaint({
        audioBase64,
        audioMimeType,
        transcriptText,
        district,
        ward,
        language,
      });

      return res.json(result);
    } catch (error: any) {
      console.error('AI Voice Analysis Server Error:', error);
      const statusCode = error.message?.includes('GEMINI_API_KEY') ? 503 : 500;
      return res.status(statusCode).json({
        error: error.message || 'An error occurred while analyzing the voice complaint with AI.',
      });
    }
  });

  // Vite middleware for development vs Static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Swachh Nagar server listening on port ${PORT}`);
  });
}

startServer();


