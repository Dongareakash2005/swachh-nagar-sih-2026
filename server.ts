import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { classifyCivicComplaint } from './server/aiService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// API endpoint for real AI complaint classification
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

// Serve static frontend in production
app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Swachh Nagar server listening on port ${PORT}`);
});
