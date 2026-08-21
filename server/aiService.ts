import { GoogleGenAI, Type } from '@google/genai';

export interface AIClassificationResponse {
  category: string;
  type: string;
  department: string;
  priority: 'high' | 'medium' | 'low';
  severity: number;
  confidence: number;
  primaryIssue: string;
  riskFactors: string[];
  estimatedResolutionTime: string;
  keywords: string[];
}

export async function classifyCivicComplaint(params: {
  text: string;
  district?: string;
  ward?: string;
  language?: string;
}): Promise<AIClassificationResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY environment variable is not configured. Please add your GEMINI_API_KEY in the environment or Settings.'
    );
  }

  const trimmedText = (params.text || '').trim();
  if (!trimmedText) {
    throw new Error('Complaint text is required for AI classification.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const prompt = `Analyze this real citizen civic complaint:
Complaint Text: "${trimmedText}"
Location Context: District: ${params.district || 'Wadala, Mumbai'}, Ward: ${params.ward || 'General'}
User Language: ${params.language || 'English'}

Task:
1. Determine the precise civic category (e.g., "Road Damage", "Garbage/Waste", "Water Supply", "Drainage", "Street Lighting", "Public Infrastructure", "Sanitation", or "Other").
2. Assign the responsible municipal government department (e.g., "Public Works Department (PWD)", "Solid Waste Management Department", "Water Supply & Sewerage Board", "Electrical & Lighting Department", "Drainage & Sewerage Department", "Public Health Department", or specific local body).
3. Evaluate severity on a 1-10 scale (where 1 is minor cosmetic issue and 10 is an immediate life/public safety emergency).
4. Evaluate priority as "high", "medium", or "low".
5. Provide a realistic AI confidence score between 50 and 100%.
6. Extract key risk factors, resolution time estimate, and entity keywords.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.7-flash',
    contents: prompt,
    config: {
      systemInstruction:
        'You are an expert municipal grievance classification AI system for municipal governance in India (Swachh Nagar). You analyze civic reports in English, Hindi, Marathi, Bengali, or mixed multilingual text. Return structured JSON with genuine classification, department routing, severity rating (1-10), priority, and confidence score.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description: "The civic category (e.g. 'Road Damage', 'Garbage/Waste', 'Water Supply', 'Drainage', 'Street Lighting', 'Public Infrastructure', 'Other')",
          },
          type: {
            type: Type.STRING,
            description: "Normalized short key: 'road', 'garbage', 'water', 'streetlight', 'drainage', or 'other'",
          },
          department: {
            type: Type.STRING,
            description: 'Appropriate government department responsible for resolving this grievance',
          },
          priority: {
            type: Type.STRING,
            description: "'high', 'medium', or 'low'",
          },
          severity: {
            type: Type.INTEGER,
            description: 'Severity score from 1 to 10',
          },
          confidence: {
            type: Type.INTEGER,
            description: 'Confidence percentage from 50 to 100',
          },
          primaryIssue: {
            type: Type.STRING,
            description: 'Short descriptive title of the detected issue',
          },
          riskFactors: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Identified civic hazard and risk factors',
          },
          estimatedResolutionTime: {
            type: Type.STRING,
            description: 'Expected time to resolve (e.g. 24-48 hours, 2-3 days, 3-5 days)',
          },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Extracted keywords and terms',
          },
        },
        required: ['category', 'type', 'department', 'priority', 'severity', 'confidence', 'primaryIssue'],
      },
    },
  });

  const rawJson = response.text?.trim();
  if (!rawJson) {
    throw new Error('Received an empty response from the AI classification service.');
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawJson);
  } catch (parseErr) {
    throw new Error('Failed to parse AI classification JSON response.');
  }

  // Normalize type
  let normType = (parsed.type || '').toLowerCase().trim();
  if (!['road', 'garbage', 'water', 'streetlight', 'drainage', 'other'].includes(normType)) {
    const catLower = (parsed.category || '').toLowerCase();
    if (catLower.includes('road') || catLower.includes('pothole') || catLower.includes('traffic')) normType = 'road';
    else if (catLower.includes('garb') || catLower.includes('waste') || catLower.includes('trash') || catLower.includes('dump')) normType = 'garbage';
    else if (catLower.includes('water') || catLower.includes('pipe') || catLower.includes('supply')) normType = 'water';
    else if (catLower.includes('light') || catLower.includes('lamp') || catLower.includes('electr')) normType = 'streetlight';
    else if (catLower.includes('drain') || catLower.includes('sewer') || catLower.includes('flood')) normType = 'drainage';
    else normType = 'other';
  }

  // Normalize priority
  let normPriority: 'high' | 'medium' | 'low' = 'medium';
  const prioLower = (parsed.priority || '').toLowerCase();
  if (prioLower === 'critical' || prioLower === 'high') normPriority = 'high';
  else if (prioLower === 'low') normPriority = 'low';

  const severityNum = Math.min(10, Math.max(1, Math.round(Number(parsed.severity) || 5)));
  const confidenceNum = Math.min(100, Math.max(50, Math.round(Number(parsed.confidence) || 90)));

  return {
    category: parsed.category || 'Civic Issue',
    type: normType,
    department: parsed.department || 'Municipal Corporation',
    priority: normPriority,
    severity: severityNum,
    confidence: confidenceNum,
    primaryIssue: parsed.primaryIssue || parsed.category || 'Civic Issue',
    riskFactors: Array.isArray(parsed.riskFactors) ? parsed.riskFactors : [],
    estimatedResolutionTime: parsed.estimatedResolutionTime || '2-3 days',
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
  };
}
