import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, MapPin, Clock, Mic, X, Brain, AlertTriangle, Loader2, Languages, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { Badge } from './ui/badge';
import { motion } from 'motion/react';
import { Report, User } from '../App';
import { translations, languageOptions } from './translations';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { classifyComplaintWithAi, AIAnalysisResult } from '../utils/aiClassification';
import { VoiceRecorder } from './VoiceRecorder';

export interface ReportSubmitPayload extends Omit<Report, 'id' | 'timestamp' | 'upvotes' | 'comments' | 'distance' | 'hasUserUpvoted'> {
  imageFile?: File | null;
  voiceFile?: File | Blob | null;
  aiDepartment?: string;
}

interface ReportScreenProps {
  user: User;
  onSubmit: (report: ReportSubmitPayload) => Promise<void> | void;
  onCancel: () => void;
}

const issueTypes = [
  { value: 'road', aiTag: 'Road Issue' },
  { value: 'garbage', aiTag: 'Garbage' },
  { value: 'water', aiTag: 'Water Issue' },
  { value: 'streetlight', aiTag: 'Streetlight' },
  { value: 'drainage', aiTag: 'Drainage' },
  { value: 'other', aiTag: 'Other' }
];

export function ReportScreen({ user, onSubmit, onCancel }: ReportScreenProps) {
  const [capturedPhoto, setCapturedPhoto] = useState<string>('');
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [issueType, setIssueType] = useState<string>('');
  const [severity, setSeverity] = useState<number[]>([5]);
  const [description, setDescription] = useState<string>('');
  const [hasVoiceNote, setHasVoiceNote] = useState(false);
  const [recordedVoiceBlob, setRecordedVoiceBlob] = useState<Blob | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lastAnalyzedTextRef = useRef<string>('');
  const debounceTimerRef = useRef<any>(null);

  // Complaint language state
  const [complaintLanguage, setComplaintLanguage] = useState<string>(user.language || 'english');
  const [customComplaintLanguage, setCustomComplaintLanguage] = useState<string>(user.customLanguage || '');
  const [isOtherComplaintLang, setIsOtherComplaintLang] = useState<boolean>(user.language === 'others');

  const t = translations[user.language] || translations.english;

  // Clean up object URL when component unmounts or capturedPhoto changes
  useEffect(() => {
    return () => {
      if (capturedPhoto && capturedPhoto.startsWith('blob:')) {
        URL.revokeObjectURL(capturedPhoto);
      }
    };
  }, [capturedPhoto]);

  // Real AI analysis trigger
  const runAiAnalysis = useCallback(async (textToAnalyze: string) => {
    const cleanText = textToAnalyze.trim();
    if (cleanText.length < 5) return;
    if (cleanText === lastAnalyzedTextRef.current && aiAnalysis) return;

    setIsAnalyzing(true);
    setAiError(null);

    try {
      const activeLang = isOtherComplaintLang ? (customComplaintLanguage || 'others') : complaintLanguage;
      const result = await classifyComplaintWithAi(cleanText, {
        district: user.district,
        ward: 'General',
        language: activeLang,
      });

      lastAnalyzedTextRef.current = cleanText;
      setAiAnalysis(result);
      if (result.type) {
        setIssueType(result.type);
      }
      if (result.severity) {
        setSeverity([result.severity]);
      }
      setAiError(null);
    } catch (err: any) {
      console.error('Real AI Classification error:', err);
      setAiError(err.message || 'AI analysis could not complete. Please try again.');
      // Do NOT set simulated or fake aiAnalysis on error
    } finally {
      setIsAnalyzing(false);
    }
  }, [aiAnalysis, complaintLanguage, customComplaintLanguage, isOtherComplaintLang, user.district]);

  // Trigger debounced real AI analysis whenever description changes
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = description.trim();
    if (trimmed.length >= 8 && trimmed !== lastAnalyzedTextRef.current) {
      debounceTimerRef.current = setTimeout(() => {
        runAiAnalysis(trimmed);
      }, 1000);
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [description, runAiAnalysis]);

  // Handle actual user image selection or camera capture
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (capturedPhoto && capturedPhoto.startsWith('blob:')) {
      URL.revokeObjectURL(capturedPhoto);
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedImageFile(file);
    setCapturedPhoto(previewUrl);
  };

  const handleRemovePhoto = () => {
    if (capturedPhoto && capturedPhoto.startsWith('blob:')) {
      URL.revokeObjectURL(capturedPhoto);
    }
    setCapturedPhoto('');
    setSelectedImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const triggerCameraPicker = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if ((!capturedPhoto && !selectedImageFile) || !issueType || isSubmitting) {
      return;
    }

    const selectedIssueType = issueTypes.find(type => type.value === issueType);
    
    const newReport: ReportSubmitPayload = {
      title: aiAnalysis?.primaryIssue 
        ? `${aiAnalysis.primaryIssue}` 
        : `${selectedIssueType?.aiTag || 'Civic issue'} reported`,
      description: description || `${selectedIssueType?.aiTag || 'Civic'} issue reported via Swachh Nagar`,
      imageUrl: capturedPhoto,
      district: user.district,
      ward: `Ward ${Math.floor(Math.random() * 20) + 1}`,
      street: 'Current Location Street',
      coordinates: {
        lat: user.coordinates.lat + (Math.random() - 0.5) * 0.01,
        lng: user.coordinates.lng + (Math.random() - 0.5) * 0.01
      },
      aiTag: aiAnalysis?.category || aiAnalysis?.primaryIssue || selectedIssueType?.aiTag || 'Civic Issue',
      aiConfidence: aiAnalysis?.confidence ?? 90,
      aiDepartment: aiAnalysis?.suggestedDepartment,
      status: 'pending' as const,
      severity: aiAnalysis?.severity || severity[0],
      type: aiAnalysis?.type || issueType,
      userId: 'current-user',
      priority: (aiAnalysis?.priority === 'critical' ? 'high' : aiAnalysis?.priority) || (severity[0] >= 7 ? 'high' : severity[0] >= 4 ? 'medium' : 'low'),
      imageFile: selectedImageFile,
      voiceFile: hasVoiceNote ? recordedVoiceBlob : null
    };

    setIsSubmitting(true);
    try {
      await onSubmit(newReport);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCurrentDateTime = () => {
    const now = new Date();
    return {
      date: now.toLocaleDateString('en-IN'),
      time: now.toLocaleTimeString('en-IN')
    };
  };

  const { date, time } = getCurrentDateTime();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-white border-b sticky top-8 z-40">
        <div className="flex items-center justify-between p-4">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="w-4 h-4 mr-2" />
            {t.cancel}
          </Button>
          <h1 className="text-lg text-primary">{t.report}</h1>
          <div></div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-6">
        {/* Camera Section */}
        <div>
          <label className="block text-sm mb-2">{t.capturePhoto} *</label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleImageFileChange}
          />
          <div className="relative">
            {!capturedPhoto ? (
              <motion.div
                className="aspect-video bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50"
                onClick={triggerCameraPicker}
                whileTap={{ scale: 0.98 }}
              >
                <Camera className="w-12 h-12 text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">{t.capturePhoto}</p>
                <p className="text-xs text-gray-400 mt-1">Tap to capture or upload photo</p>
              </motion.div>
            ) : (
              <div className="relative aspect-video">
                <ImageWithFallback
                  src={capturedPhoto}
                  alt="Captured photo"
                  className="w-full h-full object-cover rounded-lg"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={handleRemovePhoto}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium">
              {t.description} *
            </label>
            {description.trim().length >= 5 && !isAnalyzing && (
              <button
                type="button"
                onClick={() => runAiAnalysis(description)}
                className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium"
              >
                <RefreshCw className="w-3 h-3" />
                {aiAnalysis ? 'Re-analyze' : 'Analyze with AI'}
              </button>
            )}
          </div>
          <Textarea
            placeholder={`${t.description}... (e.g., There is a huge pothole on the main road and water is collecting there)`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        {/* Complaint Language Selection */}
        <div className="bg-gray-50/80 rounded-lg p-3 border space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Languages className="w-4 h-4 text-muted-foreground" />
              <label className="text-sm font-medium text-gray-700">Complaint Language</label>
            </div>
            <Select
              value={isOtherComplaintLang ? 'others' : complaintLanguage}
              onValueChange={(val) => {
                if (val === 'others') {
                  setIsOtherComplaintLang(true);
                  setComplaintLanguage('others');
                } else {
                  setIsOtherComplaintLang(false);
                  setComplaintLanguage(val);
                }
              }}
            >
              <SelectTrigger className="w-auto bg-white text-xs h-8">
                <SelectValue placeholder="Select Language" />
              </SelectTrigger>
              <SelectContent>
                {languageOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.value === 'others' && customComplaintLanguage && isOtherComplaintLang
                      ? `Others (${customComplaintLanguage})`
                      : opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* When Others is selected */}
          {isOtherComplaintLang && (
            <div className="pt-2 border-t mt-2 space-y-1.5">
              <label className="block text-xs font-medium text-gray-700">
                Which language would you like to use?
              </label>
              <Input
                type="text"
                placeholder="Enter your language"
                value={customComplaintLanguage}
                onChange={(e) => setCustomComplaintLanguage(e.target.value)}
                className="h-8 text-xs bg-white"
              />
            </div>
          )}
        </div>

        {/* Voice Note */}
        <div>
          <label className="block text-sm mb-2">
            {t.recordVoiceNote} ({t.optional})
          </label>
          <VoiceRecorder 
            onRecordingComplete={(hasRec, audioBlob, finalTranscript) => {
              setHasVoiceNote(hasRec);
              setRecordedVoiceBlob(audioBlob || null);
              if (finalTranscript && finalTranscript.trim()) {
                const cleanTrans = finalTranscript.trim();
                setDescription(prev => {
                  const cleanPrev = prev.trim();
                  if (!cleanPrev) return cleanTrans;
                  if (cleanPrev.includes(cleanTrans)) return cleanPrev;
                  return `${cleanPrev}\n${cleanTrans}`;
                });
                // Trigger real AI analysis immediately upon voice transcription
                runAiAnalysis(cleanTrans);
              }
            }}
            onTranscriptUpdate={(liveTranscript) => {
              if (liveTranscript && liveTranscript.trim()) {
                setDescription(prev => {
                  const cleanTrans = liveTranscript.trim();
                  if (!prev.trim()) {
                    return cleanTrans;
                  }
                  return prev;
                });
              }
            }}
            language={isOtherComplaintLang ? (customComplaintLanguage || 'others') : complaintLanguage}
          />
        </div>

        {/* AI Analysis Section */}
        {(aiAnalysis || isAnalyzing || aiError) && (
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-blue-900 text-sm">AI Classification</h3>
              </div>
              {isAnalyzing && (
                <div className="flex items-center gap-1.5 text-xs text-blue-600 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Analyzing complaint...</span>
                </div>
              )}
            </div>

            {/* Error state */}
            {aiError && !isAnalyzing && (
              <div className="bg-red-50 border border-red-200 rounded p-3 text-xs text-red-700 space-y-2">
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">AI Analysis Error:</span> {aiError}
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-xs h-7 border-red-300 text-red-800 hover:bg-red-100"
                  onClick={() => runAiAnalysis(description)}
                >
                  <RefreshCw className="w-3 h-3 mr-1" /> Retry AI Analysis
                </Button>
              </div>
            )}
            
            {isAnalyzing ? (
              <div className="space-y-2.5 py-1">
                <div className="flex items-center gap-2">
                  <div className="animate-pulse bg-blue-200 h-4 rounded w-1/3"></div>
                  <div className="animate-pulse bg-blue-200 h-4 rounded w-1/4"></div>
                </div>
                <div className="animate-pulse bg-blue-200 h-4 rounded w-3/4"></div>
                <div className="animate-pulse bg-blue-200 h-4 rounded w-1/2"></div>
                <p className="text-xs text-blue-700 font-medium">Analyzing complaint with real AI model...</p>
              </div>
            ) : aiAnalysis && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge 
                    className={`text-xs font-semibold px-2.5 py-0.5 ${
                      aiAnalysis.priority === 'critical' || aiAnalysis.priority === 'high' ? 'bg-red-100 text-red-800 border-red-200' :
                      aiAnalysis.priority === 'medium' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                      'bg-green-100 text-green-800 border-green-200'
                    }`}
                  >
                    {aiAnalysis.priority.toUpperCase()} PRIORITY
                  </Badge>
                  <span className="text-xs font-medium text-blue-800 bg-blue-100/80 px-2 py-0.5 rounded">
                    Confidence: {aiAnalysis.confidence}%
                  </span>
                </div>
                
                <div className="text-sm space-y-1.5 bg-white/70 rounded p-3 border border-blue-100">
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-gray-500 font-medium">Category:</span>
                    <span className="text-xs font-semibold text-gray-900 text-right">{aiAnalysis.category}</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-gray-500 font-medium">Department:</span>
                    <span className="text-xs font-semibold text-blue-900 text-right">{aiAnalysis.suggestedDepartment}</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-gray-500 font-medium">Priority:</span>
                    <span className="text-xs font-semibold text-gray-900 text-right capitalize">{aiAnalysis.priority}</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-gray-500 font-medium">Severity:</span>
                    <span className="text-xs font-semibold text-orange-700 text-right">{aiAnalysis.severity}/10</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-gray-500 font-medium">Confidence:</span>
                    <span className="text-xs font-semibold text-green-700 text-right">{aiAnalysis.confidence}%</span>
                  </div>
                </div>
                
                {aiAnalysis.riskFactors.length > 0 && (
                  <div className="flex items-start gap-2 bg-amber-50/70 p-2.5 rounded border border-amber-200/60">
                    <AlertTriangle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                    <div className="text-xs">
                      <strong className="text-amber-900">Identified Risk Factors:</strong>
                      <ul className="text-amber-800 mt-1 space-y-0.5">
                        {aiAnalysis.riskFactors.map((risk, index) => (
                          <li key={index}>• {risk}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
                
                {aiAnalysis.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {aiAnalysis.keywords.map((keyword, index) => (
                      <Badge key={index} variant="secondary" className="text-[10px] px-1.5 py-0 bg-white/80 border">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Auto-filled Location & Time */}
        <div className="bg-gray-50 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-gray-500" />
            <span className="text-gray-700">{t.location}:</span>
            <span>{user.district}, {user.coordinates.lat.toFixed(4)}, {user.coordinates.lng.toFixed(4)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-gray-500" />
            <span className="text-gray-700">Time:</span>
            <span>{date} {time}</span>
          </div>
        </div>

        {/* Issue Type */}
        <div>
          <label className="block text-sm mb-2">{t.issueType} *</label>
          <Select value={issueType} onValueChange={setIssueType}>
            <SelectTrigger>
              <SelectValue placeholder={`${t.issueType}...`} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="road">{t.road}</SelectItem>
              <SelectItem value="garbage">{t.garbage}</SelectItem>
              <SelectItem value="water">{t.water}</SelectItem>
              <SelectItem value="streetlight">{t.streetlight}</SelectItem>
              <SelectItem value="drainage">Drainage</SelectItem>
              <SelectItem value="other">{t.other}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Severity Slider */}
        <div>
          <label className="block text-sm mb-2">
            {t.severity}: {severity[0]}/10
          </label>
          <Slider
            value={severity}
            onValueChange={setSeverity}
            max={10}
            min={1}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Low</span>
            <span>High</span>
          </div>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full flex items-center justify-center gap-2"
          disabled={isSubmitting || !capturedPhoto || !issueType}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Submitting Complaint...</span>
            </>
          ) : user.isOnline ? (
            t.submit
          ) : (
            `${t.submit} (${t.savedOffline})`
          )}
        </Button>
      </form>
    </div>
  );
}
