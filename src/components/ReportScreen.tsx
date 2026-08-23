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
  voiceUrl?: string | null;
  transcript?: string | null;
  aiSummary?: string | null;
  aiCategory?: string | null;
  aiPriority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'high' | 'medium' | 'low';
  recommendedDepartment?: string | null;
  reason?: string | null;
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
  const [voiceStorageUrl, setVoiceStorageUrl] = useState<string | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState<string>('');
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
      userId: user.id || 'current-user',
      priority: (aiAnalysis?.priority === 'critical' ? 'high' : aiAnalysis?.priority) || (severity[0] >= 7 ? 'high' : severity[0] >= 4 ? 'medium' : 'low'),
      imageFile: selectedImageFile,
      voiceFile: hasVoiceNote ? recordedVoiceBlob : null,
      voiceUrl: voiceStorageUrl,
      transcript: voiceTranscript || (hasVoiceNote ? description : null),
      aiSummary: aiAnalysis?.primaryIssue || null,
      aiCategory: aiAnalysis?.category || null,
      aiPriority: (aiAnalysis?.priority?.toUpperCase() as any) || (severity[0] >= 7 ? 'HIGH' : 'MEDIUM'),
      recommendedDepartment: aiAnalysis?.suggestedDepartment || null,
      reason: aiAnalysis?.reason || null,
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
    <div className="min-h-screen bg-[#F4F9F2] text-[#17202A] w-full py-2 sm:py-6">
      <div className="max-w-3xl mx-auto px-4">
        {/* Header Card */}
        <div className="bg-[#000080] text-white rounded-2xl p-4 sm:p-5 mb-6 shadow-md border-b-4 border-[#138808] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onCancel} 
              className="text-[#EAF5E8] hover:text-white hover:bg-white/10 font-bold text-xs"
            >
              <X className="w-4 h-4 mr-1.5" />
              {t.cancel}
            </Button>
            <h1 className="text-xl font-bold text-white tracking-tight">{t.report}</h1>
          </div>
          <div className="text-right">
            <span className="text-xs bg-[#EAF5E8] text-[#0B6B06] px-2.5 py-1 rounded-md font-bold">
              {user.district || 'Civic Grievance'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 bg-[#FAFBF8] rounded-2xl p-4 sm:p-8 border border-[#138808]/20 shadow-sm">
          {/* Camera Section */}
          <div>
            <label className="block text-sm font-bold text-[#000080] mb-2">{t.capturePhoto} *</label>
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
                  className="aspect-video max-h-72 bg-[#EAF5E8]/60 rounded-xl border-2 border-dashed border-[#138808]/40 flex flex-col items-center justify-center cursor-pointer hover:bg-[#EAF5E8] transition-colors shadow-2xs"
                  onClick={triggerCameraPicker}
                  whileTap={{ scale: 0.99 }}
                >
                  <div className="w-14 h-14 rounded-full bg-[#138808]/10 flex items-center justify-center mb-2 border border-[#138808]/20">
                    <Camera className="w-7 h-7 text-[#138808]" />
                  </div>
                  <p className="text-sm font-bold text-[#000080]">{t.capturePhoto}</p>
                  <p className="text-xs text-[#52606D] mt-0.5">Click or tap to capture or upload evidence</p>
                </motion.div>
              ) : (
                <div className="relative aspect-video max-h-72">
                  <ImageWithFallback
                    src={capturedPhoto}
                    alt="Captured photo"
                    className="w-full h-full object-cover rounded-xl border border-[#138808]/30 shadow-xs"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-3 right-3 bg-[#D92D20] text-white rounded-full w-8 h-8 p-0 flex items-center justify-center shadow-md hover:bg-red-700"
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
              <label className="block text-sm font-bold text-[#000080]">
                {t.description} *
              </label>
              {description.trim().length >= 5 && !isAnalyzing && (
                <button
                  type="button"
                  onClick={() => runAiAnalysis(description)}
                  className="text-xs text-[#138808] hover:text-[#0B6B06] flex items-center gap-1 font-bold bg-[#EAF5E8] px-2.5 py-1 rounded-md border border-[#138808]/30"
                >
                  <RefreshCw className="w-3 h-3" />
                  {aiAnalysis ? 'Re-analyze with AI' : 'Analyze with AI'}
                </button>
              )}
            </div>
            <Textarea
              placeholder={`${t.description}... (e.g., Severe waterlogging near railway underpass causing traffic halt)`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="bg-[#F4F9F2] border-[#138808]/30 text-[#17202A] placeholder:text-[#52606D] focus-visible:ring-2 focus-visible:ring-[#138808] rounded-xl font-medium"
            />
          </div>

          {/* Complaint Language Selection */}
          <div className="bg-[#EAF5E8]/70 rounded-xl p-4 border border-[#138808]/30 space-y-2 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-[#000080]" />
                <label className="text-xs font-bold text-[#000080]">Complaint Language</label>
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
                <SelectTrigger className="w-full sm:w-48 bg-[#EAF5E8] border-[#138808]/30 text-xs h-9 font-medium">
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
              <div className="pt-2 border-t border-[#138808]/20 mt-2 space-y-1.5">
                <label className="block text-xs font-medium text-[#52606D]">
                  Which language would you like to use?
                </label>
                <Input
                  type="text"
                  placeholder="Enter your language"
                  value={customComplaintLanguage}
                  onChange={(e) => setCustomComplaintLanguage(e.target.value)}
                  className="h-9 text-xs bg-[#EAF5E8] border-[#138808]/30"
                />
              </div>
            )}
          </div>

          {/* Voice Note */}
          <div>
            <label className="block text-sm font-bold text-[#000080] mb-2">
              {t.recordVoiceNote} ({t.optional})
            </label>
            <VoiceRecorder 
              onRecordingComplete={(hasRec, audioBlob, finalTranscript, aiResult, storageUrl) => {
                setHasVoiceNote(hasRec);
                setRecordedVoiceBlob(audioBlob || null);
                if (storageUrl) {
                  setVoiceStorageUrl(storageUrl);
                }
                if (finalTranscript && finalTranscript.trim()) {
                  const cleanTrans = finalTranscript.trim();
                  setVoiceTranscript(cleanTrans);
                  setDescription(prev => {
                    const cleanPrev = prev.trim();
                    if (!cleanPrev) return cleanTrans;
                    if (cleanPrev.includes(cleanTrans)) return cleanPrev;
                    return `${cleanPrev}\n${cleanTrans}`;
                  });
                }
                if (aiResult) {
                  setAiAnalysis({
                    category: aiResult.category,
                    confidence: aiResult.confidence,
                    suggestedDepartment: aiResult.recommended_department,
                    primaryIssue: aiResult.summary,
                    secondaryIssues: [],
                    riskFactors: aiResult.riskFactors || [],
                    estimatedResolutionTime: aiResult.estimatedResolutionTime || '2-3 days',
                    severity: aiResult.severity,
                    priority: aiResult.priority?.toLowerCase() as any,
                    type: aiResult.type,
                    reason: aiResult.reason,
                    urgencyScore: aiResult.severity,
                    keywords: [],
                  });
                  if (aiResult.type) {
                    setIssueType(aiResult.type);
                  }
                  if (aiResult.severity) {
                    setSeverity([aiResult.severity]);
                  }
                }
              }}
              onTranscriptUpdate={(liveTranscript) => {
                if (liveTranscript && liveTranscript.trim()) {
                  const cleanTrans = liveTranscript.trim();
                  setVoiceTranscript(cleanTrans);
                  setDescription(prev => {
                    if (!prev.trim()) {
                      return cleanTrans;
                    }
                    return prev;
                  });
                }
              }}
              onAiResult={(aiResult) => {
                setAiAnalysis({
                  category: aiResult.category,
                  confidence: aiResult.confidence,
                  suggestedDepartment: aiResult.recommended_department,
                  primaryIssue: aiResult.summary,
                  secondaryIssues: [],
                  riskFactors: aiResult.riskFactors || [],
                  estimatedResolutionTime: aiResult.estimatedResolutionTime || '2-3 days',
                  severity: aiResult.severity,
                  priority: aiResult.priority?.toLowerCase() as any,
                  type: aiResult.type,
                  reason: aiResult.reason,
                  urgencyScore: aiResult.severity,
                  keywords: [],
                });
                if (aiResult.type) {
                  setIssueType(aiResult.type);
                }
                if (aiResult.severity) {
                  setSeverity([aiResult.severity]);
                }
              }}
              language={isOtherComplaintLang ? (customComplaintLanguage || 'others') : complaintLanguage}
              district={user.district}
              ward="General"
              userId={user.id}
            />
          </div>

          {/* AI Analysis Section */}
          {(aiAnalysis || isAnalyzing || aiError) && (
            <div className="bg-[#EAF0FA] rounded-xl p-4 sm:p-5 border border-[#000080]/25 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-[#000080]" />
                  <h3 className="font-bold text-[#000080] text-sm sm:text-base">AI Classification & Triage</h3>
                </div>
                {isAnalyzing && (
                  <div className="flex items-center gap-1.5 text-xs text-[#000080] font-bold bg-[#FAFBF8] px-2.5 py-1 rounded-md">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#138808]" />
                    <span>Analyzing grievance...</span>
                  </div>
                )}
              </div>

              {/* Error state */}
              {aiError && !isAnalyzing && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-[#D92D20] space-y-2">
                  <div className="flex items-start gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#D92D20] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">AI Analysis Notice:</span> {aiError}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-xs h-7 border-red-300 text-[#D92D20] hover:bg-red-100 font-bold"
                    onClick={() => runAiAnalysis(description)}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" /> Retry AI Analysis
                  </Button>
                </div>
              )}
              
              {isAnalyzing ? (
                <div className="space-y-2.5 py-2">
                  <div className="flex items-center gap-2">
                    <div className="animate-pulse bg-blue-200 h-4 rounded w-1/3"></div>
                    <div className="animate-pulse bg-blue-200 h-4 rounded w-1/4"></div>
                  </div>
                  <div className="animate-pulse bg-blue-200 h-4 rounded w-3/4"></div>
                  <div className="animate-pulse bg-blue-200 h-4 rounded w-1/2"></div>
                </div>
              ) : aiAnalysis && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge 
                      className={`text-xs font-bold px-3 py-1 ${
                        aiAnalysis.priority === 'critical' || aiAnalysis.priority === 'high' ? 'bg-red-100 text-[#D92D20] border border-red-300' :
                        aiAnalysis.priority === 'medium' ? 'bg-[#FFF1E3] text-[#D97706] border border-amber-300' :
                        'bg-[#EAF5E8] text-[#138808] border border-green-300'
                      }`}
                    >
                      {aiAnalysis.priority.toUpperCase()} PRIORITY
                    </Badge>
                    <span className="text-xs font-bold text-[#000080] bg-[#FAFBF8] px-2.5 py-1 rounded-md border border-[#000080]/20 shadow-2xs">
                      Confidence: {aiAnalysis.confidence}%
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-[#FAFBF8] rounded-xl p-4 border border-[#000080]/15">
                    <div className="flex items-center justify-between border-b sm:border-b-0 pb-1.5 sm:pb-0">
                      <span className="text-xs text-[#52606D] font-medium">Category:</span>
                      <span className="text-xs font-bold text-[#17202A]">{aiAnalysis.category}</span>
                    </div>
                    <div className="flex items-center justify-between border-b sm:border-b-0 pb-1.5 sm:pb-0">
                      <span className="text-xs text-[#52606D] font-medium">Department:</span>
                      <span className="text-xs font-bold text-[#000080]">{aiAnalysis.suggestedDepartment}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#52606D] font-medium">Severity Score:</span>
                      <span className="text-xs font-bold text-[#D97706]">{aiAnalysis.severity}/10</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#52606D] font-medium">AI Validation:</span>
                      <span className="text-xs font-bold text-[#138808]">Verified ({aiAnalysis.confidence}%)</span>
                    </div>
                  </div>
                  
                  {aiAnalysis.riskFactors.length > 0 && (
                    <div className="flex items-start gap-2 bg-[#FFF1E3] p-3 rounded-xl border border-[#FF9933]/30">
                      <AlertTriangle className="w-4 h-4 text-[#D97706] mt-0.5 flex-shrink-0" />
                      <div className="text-xs">
                        <strong className="text-[#17202A]">Identified Risk Factors:</strong>
                        <ul className="text-[#52606D] mt-1 space-y-0.5">
                          {aiAnalysis.riskFactors.map((risk, index) => (
                            <li key={index}>• {risk}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                  
                  {aiAnalysis.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {aiAnalysis.keywords.map((keyword, index) => (
                        <Badge key={index} variant="secondary" className="text-[11px] px-2 py-0.5 bg-[#EAF0FA] text-[#000080] border border-[#000080]/20 font-medium">
                          #{keyword}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Auto-filled Location & Time */}
          <div className="bg-[#EAF5E8] rounded-xl p-4 border border-[#138808]/30 grid grid-cols-1 sm:grid-cols-2 gap-2.5 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-medium text-[#17202A]">
              <MapPin className="w-4 h-4 text-[#138808] shrink-0" />
              <span className="font-bold text-[#138808]">{t.location}:</span>
              <span className="truncate">{user.district}, {user.coordinates.lat.toFixed(4)}, {user.coordinates.lng.toFixed(4)}</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#17202A] sm:justify-end">
              <Clock className="w-4 h-4 text-[#52606D] shrink-0" />
              <span className="font-bold text-[#52606D]">Time:</span>
              <span>{date} {time}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Issue Type */}
            <div>
              <label className="block text-sm font-bold text-[#000080] mb-2">{t.issueType} *</label>
              <Select value={issueType} onValueChange={setIssueType}>
                <SelectTrigger className="bg-[#F4F9F2] border-[#138808]/30 text-sm text-[#17202A] h-10 rounded-xl">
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
            <div className="bg-[#F4F9F2] p-3.5 rounded-xl border border-[#138808]/30 shadow-2xs">
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-bold text-[#000080]">
                  {t.severity}
                </label>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#FFF1E3] text-[#D97706] border border-amber-300">
                  {severity[0]}/10
                </span>
              </div>
              <Slider
                value={severity}
                onValueChange={setSeverity}
                max={10}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs font-medium text-[#52606D] mt-1.5">
                <span>Low</span>
                <span>Moderate</span>
                <span>Critical</span>
              </div>
            </div>
          </div>

          {/* Submit Button - Must be RED (#D32F2F) per Civic Grievance Action Rules */}
          <Button
            type="submit"
            id="report-submit-btn"
            className="w-full flex items-center justify-center gap-2 bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-bold py-4 text-base rounded-xl shadow-lg transition-all duration-200 border-2 border-red-700/30 disabled:bg-[#FAFBF8] disabled:text-[#52606D] disabled:border-[#138808]/20 cursor-pointer"
            disabled={isSubmitting || !capturedPhoto || !issueType}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-white" />
                <span className="text-white font-bold">Submitting Complaint to Municipal Authority...</span>
              </>
            ) : user.isOnline ? (
              <span className="text-white font-bold flex items-center gap-2">
                <span>{t.submit}</span>
              </span>
            ) : (
              <span className="text-white font-bold">{t.submit} ({t.savedOffline})</span>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
