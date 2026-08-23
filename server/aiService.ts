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

export interface VoiceComplaintAnalysisResponse {
  transcript: string;
  category: string;
  type: 'road' | 'garbage' | 'water' | 'streetlight' | 'drainage' | 'other';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  summary: string;
  recommended_department: string;
  reason: string;
  severity: number;
  confidence: number;
  primaryIssue: string;
  riskFactors: string[];
  estimatedResolutionTime: string;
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
1. Determine the precise civic category (e.g., "Road Damage", "Garbage/Waste", "Water Supply", "Drainage & Sewerage", "Street Lighting", "Public Infrastructure", "Sanitation", or "Other").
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
        'You are an expert municipal grievance classification AI system for municipal governance in India (Swachh Nagar / CleanCity). You analyze civic reports in English, Hindi, Marathi, Bengali, or mixed multilingual text. Return structured JSON with genuine classification, department routing, severity rating (1-10), priority, and confidence score.',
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

/**
 * Transcribes audio and generates structured Gemini AI grievance analysis.
 * Supports native multimodal audio input (WebM, MP4, OGG, WAV) or text fallback.
 */
export async function transcribeAndAnalyzeVoiceComplaint(params: {
  audioBase64?: string;
  audioMimeType?: string;
  transcriptText?: string;
  district?: string;
  ward?: string;
  language?: string;
}): Promise<VoiceComplaintAnalysisResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY environment variable is not configured. Please configure your Gemini API Key in the project settings.'
    );
  }

  if (!params.audioBase64 && !params.transcriptText?.trim()) {
    throw new Error('Either audio data or transcript text must be provided.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const promptText = `You are processing a citizen voice complaint for Swachh Nagar / CleanCity municipal governance.
Location Context: District: ${params.district || 'Wadala, Mumbai'}, Ward: ${params.ward || 'General'}
Citizen Selected Language: ${params.language || 'English / Auto-detect'}
${params.transcriptText ? `Provided Reference / Preliminary Transcript: "${params.transcriptText}"` : ''}

CRITICAL INSTRUCTIONS:
1. SPEECH-TO-TEXT TRANSCRIPTION:
   - Provide an exact, highly accurate transcript of the citizen's spoken voice note.
   - Citizens may speak in English, Hindi (हिन्दी), Marathi (मराठी), Bengali (বাংলা), Tamil, Telugu, Gujarati, Urdu, or mixed vernacular / Hinglish.
   - Transcribe accurately, retaining citizen intent, locations mentioned, and specifics.
   ${params.transcriptText ? '- If audio is attached, refine the transcript to match audio precisely. If only preliminary text exists, polish it.' : ''}

2. STRUCTURED GRIEVANCE ANALYSIS:
   - "category": Accurate civic category (e.g., "Garbage/Waste", "Road Damage", "Water Supply", "Drainage & Sewerage", "Street Lighting", "Public Health", "Sanitation", or "Other").
   - "priority": Must be strictly "LOW", "MEDIUM", "HIGH", or "CRITICAL".
     * CRITICAL: Dangerous open live wires, severe flooding entering homes, toxic hospital/chemical waste, road sinkhole blocking emergency vehicles.
     * HIGH: Large deep potholes, heavy garbage pile near school/hospital, broken water main, open manholes.
     * MEDIUM: Standard waste bin overflow, non-functional street lamp, minor drainage blockage.
     * LOW: Minor cosmetic litter, faded road signage.
   - "summary": Clear, professional 1-2 sentence summary of the grievance for municipal engineers and ward officers.
   - "recommended_department": Specific responsible municipal department (e.g., "Solid Waste Management Department", "Public Works Department (PWD)", "Water Supply & Sewerage Board", "Electrical & Lighting Department", "Drainage Department", "Public Health Department").
   - "reason": Detailed justification explaining why this priority, severity rating, and department were assigned based on civic impact and public safety.
   - "type": "garbage" | "road" | "water" | "streetlight" | "drainage" | "other".
   - "severity": Rating between 1 and 10.
   - "confidence": Realistic confidence percentage (50-99%).
   - "primaryIssue": Brief 3-6 word title.
   - "riskFactors": Array of identified hazard strings.
   - "estimatedResolutionTime": e.g., "24-48 hours", "2-3 days", "3-5 days".`;

  const contents: any[] = [];

  if (params.audioBase64) {
    let cleanBase64 = params.audioBase64;
    // Strip data URL header if present (e.g. data:audio/webm;base64,...)
    if (cleanBase64.includes('base64,')) {
      cleanBase64 = cleanBase64.split('base64,')[1];
    }

    let mimeType = params.audioMimeType || 'audio/webm';
    if (mimeType.includes(';')) {
      mimeType = mimeType.split(';')[0];
    }

    contents.push({
      inlineData: {
        mimeType: mimeType,
        data: cleanBase64,
      },
    });
  }

  contents.push(promptText);

  const response = await ai.models.generateContent({
    model: 'gemini-3.7-flash',
    contents: contents,
    config: {
      systemInstruction:
        'You are the Swachh Nagar AI Voice Complaint Intelligence Core. You transcribe multilingual voice audio from citizens and produce structured civic grievance assessments with category, priority (LOW|MEDIUM|HIGH|CRITICAL), summary, recommended_department, reason, and severity.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          transcript: {
            type: Type.STRING,
            description: 'Accurate text transcription of the spoken words in the audio',
          },
          category: {
            type: Type.STRING,
            description: "Civic issue category (e.g. 'Garbage/Waste', 'Road Damage', 'Water Supply', 'Drainage & Sewerage', 'Street Lighting', 'Public Health', 'Sanitation', or 'Other')",
          },
          type: {
            type: Type.STRING,
            description: "Normalized short key: 'road', 'garbage', 'water', 'streetlight', 'drainage', or 'other'",
          },
          priority: {
            type: Type.STRING,
            description: "Priority level: 'LOW', 'MEDIUM', 'HIGH', or 'CRITICAL'",
          },
          summary: {
            type: Type.STRING,
            description: 'Clear and concise summary of the civic grievance',
          },
          recommended_department: {
            type: Type.STRING,
            description: 'Recommended municipal government department responsible for resolving this grievance',
          },
          reason: {
            type: Type.STRING,
            description: 'Detailed reasoning for the assigned priority, severity, and department assignment',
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
            description: 'Short descriptive title of the grievance ticket',
          },
          riskFactors: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Identified civic hazard and public safety risk factors',
          },
          estimatedResolutionTime: {
            type: Type.STRING,
            description: 'Estimated resolution timeframe (e.g. 24-48 hours, 2-3 days, 3-5 days)',
          },
        },
        required: ['transcript', 'category', 'priority', 'summary', 'recommended_department', 'reason'],
      },
    },
  });

  const rawJson = response.text?.trim();
  if (!rawJson) {
    throw new Error('Received empty response from the AI voice analysis model.');
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawJson);
  } catch (parseErr) {
    throw new Error('Failed to parse AI voice analysis JSON response.');
  }

  // Normalize type
  let normType: 'road' | 'garbage' | 'water' | 'streetlight' | 'drainage' | 'other' = 'other';
  const rawType = (parsed.type || '').toLowerCase().trim();
  if (['road', 'garbage', 'water', 'streetlight', 'drainage', 'other'].includes(rawType)) {
    normType = rawType as any;
  } else {
    const catLower = (parsed.category || '').toLowerCase();
    if (catLower.includes('road') || catLower.includes('pothole') || catLower.includes('traffic')) normType = 'road';
    else if (catLower.includes('garb') || catLower.includes('waste') || catLower.includes('trash') || catLower.includes('dump')) normType = 'garbage';
    else if (catLower.includes('water') || catLower.includes('pipe') || catLower.includes('supply')) normType = 'water';
    else if (catLower.includes('light') || catLower.includes('lamp') || catLower.includes('electr')) normType = 'streetlight';
    else if (catLower.includes('drain') || catLower.includes('sewer') || catLower.includes('flood')) normType = 'drainage';
    else normType = 'other';
  }

  // Normalize priority to LOW | MEDIUM | HIGH | CRITICAL
  let normPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM';
  const rawPrio = (parsed.priority || '').toUpperCase().trim();
  if (rawPrio === 'CRITICAL') normPriority = 'CRITICAL';
  else if (rawPrio === 'HIGH') normPriority = 'HIGH';
  else if (rawPrio === 'LOW') normPriority = 'LOW';
  else normPriority = 'MEDIUM';

  const severityNum = Math.min(10, Math.max(1, Math.round(Number(parsed.severity) || 5)));
  const confidenceNum = Math.min(100, Math.max(50, Math.round(Number(parsed.confidence) || 92)));

  const finalTranscript = (parsed.transcript || params.transcriptText || 'Voice complaint recorded by citizen.').trim();

  return {
    transcript: finalTranscript,
    category: parsed.category || 'Garbage/Waste',
    type: normType,
    priority: normPriority,
    summary: parsed.summary || finalTranscript.slice(0, 120),
    recommended_department: parsed.recommended_department || 'Municipal Corporation',
    reason: parsed.reason || 'Assigned based on AI analysis of citizen voice report.',
    severity: severityNum,
    confidence: confidenceNum,
    primaryIssue: parsed.primaryIssue || parsed.category || 'Civic Grievance',
    riskFactors: Array.isArray(parsed.riskFactors) ? parsed.riskFactors : [],
    estimatedResolutionTime: parsed.estimatedResolutionTime || '2-3 days',
  };
}

