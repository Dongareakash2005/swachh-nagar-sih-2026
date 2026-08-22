import express from 'express';
import path from 'path';
import { classifyCivicComplaint } from './server/aiService';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// API health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Swachh Nagar Civic API' });
});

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
const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));

// In Express 5, wildcard routing uses *all or catch-all middleware
app.get('*all', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Swachh Nagar server listening on port ${PORT}`);
});

