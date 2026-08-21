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
    <div className="min-h-screen bg-[#F8F6F2] text-[#17202A]">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E0D8] sticky top-0 z-40 shadow-xs">
        <div className="flex items-center justify-between p-4">
          <Button variant="ghost" size="sm" onClick={onCancel} className="text-[#52606D] hover:text-[#000080] font-bold text-xs">
            <X className="w-4 h-4 mr-1.5" />
            {t.cancel}
          </Button>
          <h1 className="text-lg font-bold text-[#000080]">{t.report}</h1>
          <div className="w-16"></div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-5">
        {/* Camera Section */}
        <div>
          <label className="block text-sm font-bold text-[#17202A] mb-1.5">{t.capturePhoto} *</label>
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
                className="aspect-video bg-white rounded-xl border-2 border-dashed border-[#000080]/30 flex flex-col items-center justify-center cursor-pointer hover:bg-[#EAF0FA]/40 transition-colors shadow-2xs"
                onClick={triggerCameraPicker}
                whileTap={{ scale: 0.98 }}
              >
                <div className="w-12 h-12 rounded-full bg-[#EAF0FA] flex items-center justify-center mb-2">
                  <Camera className="w-6 h-6 text-[#000080]" />
                </div>
                <p className="text-sm font-bold text-[#000080]">{t.capturePhoto}</p>
                <p className="text-xs text-[#52606D] mt-0.5">Tap to capture or upload photo</p>
              </motion.div>
            ) : (
              <div className="relative aspect-video">
                <ImageWithFallback
                  src={capturedPhoto}
                  alt="Captured photo"
                  className="w-full h-full object-cover rounded-xl border border-[#E5E0D8]"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2 bg-[#D92D20] text-white rounded-full w-8 h-8 p-0 flex items-center justify-center shadow-md"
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
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-bold text-[#17202A]">
              {t.description} *
            </label>
            {description.trim().length >= 5 && !isAnalyzing && (
              <button
                type="button"
                onClick={() => runAiAnalysis(description)}
                className="text-xs text-[#000080] hover:text-[#FF9933] flex items-center gap-1 font-bold"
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
            className="bg-white border-[#E5E0D8] text-[#17202A] placeholder:text-[#6B7280] focus-visible:ring-2 focus-visible:ring-[#FF9933]"
          />
        </div>

        {/* Complaint Language Selection */}
        <div className="bg-white rounded-xl p-3.5 border border-[#E5E0D8] space-y-2 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Languages className="w-4 h-4 text-[#000080]" />
              <label className="text-xs font-bold text-[#17202A]">Complaint Language</label>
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
              <SelectTrigger className="w-auto bg-[#F8F6F2] border-[#E5E0D8] text-xs h-8 font-medium">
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
            <div className="pt-2 border-t border-[#E5E0D8] mt-2 space-y-1.5">
              <label className="block text-xs font-medium text-[#52606D]">
                Which language would you like to use?
              </label>
              <Input
                type="text"
                placeholder="Enter your language"
                value={customComplaintLanguage}
                onChange={(e) => setCustomComplaintLanguage(e.target.value)}
                className="h-8 text-xs bg-[#F8F6F2] border-[#E5E0D8]"
              />
            </div>
          )}
        </div>

        {/* Voice Note */}
        <div>
          <label className="block text-sm font-bold text-[#17202A] mb-1.5">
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
          <div className="bg-[#EAF0FA] rounded-xl p-4 border border-[#000080]/20 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-[#000080]" />
                <h3 className="font-bold text-[#000080] text-sm">AI Classification</h3>
              </div>
              {isAnalyzing && (
                <div className="flex items-center gap-1.5 text-xs text-[#000080] font-bold">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF9933]" />
                  <span>Analyzing complaint...</span>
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
              <div className="space-y-2.5 py-1">
                <div className="flex items-center gap-2">
                  <div className="animate-pulse bg-blue-200 h-4 rounded w-1/3"></div>
                  <div className="animate-pulse bg-blue-200 h-4 rounded w-1/4"></div>
                </div>
                <div className="animate-pulse bg-blue-200 h-4 rounded w-3/4"></div>
                <div className="animate-pulse bg-blue-200 h-4 rounded w-1/2"></div>
                <p className="text-xs text-[#000080] font-medium">Analyzing complaint with real AI model...</p>
              </div>
            ) : aiAnalysis && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge 
                    className={`text-xs font-bold px-2.5 py-0.5 ${
                      aiAnalysis.priority === 'critical' || aiAnalysis.priority === 'high' ? 'bg-red-100 text-[#D92D20] border border-red-300' :
                      aiAnalysis.priority === 'medium' ? 'bg-[#FFF1E3] text-[#D97706] border border-amber-300' :
                      'bg-[#EAF5E8] text-[#138808] border border-green-300'
                    }`}
                  >
                    {aiAnalysis.priority.toUpperCase()} PRIORITY
                  </Badge>
                  <span className="text-xs font-bold text-[#000080] bg-white px-2 py-0.5 rounded border border-[#000080]/20">
                    Confidence: {aiAnalysis.confidence}%
                  </span>
                </div>
                
                <div className="text-sm space-y-1.5 bg-white rounded-lg p-3 border border-[#E5E0D8]">
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-[#52606D] font-medium">Category:</span>
                    <span className="text-xs font-bold text-[#17202A] text-right">{aiAnalysis.category}</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-[#52606D] font-medium">Department:</span>
                    <span className="text-xs font-bold text-[#000080] text-right">{aiAnalysis.suggestedDepartment}</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-[#52606D] font-medium">Priority:</span>
                    <span className="text-xs font-bold text-[#17202A] text-right capitalize">{aiAnalysis.priority}</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-[#52606D] font-medium">Severity:</span>
                    <span className="text-xs font-bold text-[#D97706] text-right">{aiAnalysis.severity}/10</span>
                  </div>
                  <div className="flex items-start justify-between">
                    <span className="text-xs text-[#52606D] font-medium">Confidence:</span>
                    <span className="text-xs font-bold text-[#138808] text-right">{aiAnalysis.confidence}%</span>
                  </div>
                </div>
                
                {aiAnalysis.riskFactors.length > 0 && (
                  <div className="flex items-start gap-2 bg-[#FFF1E3] p-2.5 rounded-lg border border-[#FF9933]/30">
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
                  <div className="flex flex-wrap gap-1 pt-1">
                    {aiAnalysis.keywords.map((keyword, index) => (
                      <Badge key={index} variant="secondary" className="text-[10px] px-1.5 py-0 bg-white text-[#000080] border border-[#000080]/20 font-medium">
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
        <div className="bg-[#EAF5E8] rounded-xl p-3.5 border border-[#138808]/30 space-y-2 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-medium text-[#17202A]">
            <MapPin className="w-4 h-4 text-[#138808] shrink-0" />
            <span className="font-bold text-[#138808]">{t.location}:</span>
            <span className="truncate">{user.district}, {user.coordinates.lat.toFixed(4)}, {user.coordinates.lng.toFixed(4)}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#17202A]">
            <Clock className="w-4 h-4 text-[#52606D] shrink-0" />
            <span className="font-bold text-[#52606D]">Time:</span>
            <span>{date} {time}</span>
          </div>
        </div>

        {/* Issue Type */}
        <div>
          <label className="block text-sm font-bold text-[#17202A] mb-1.5">{t.issueType} *</label>
          <Select value={issueType} onValueChange={setIssueType}>
            <SelectTrigger className="bg-white border-[#E5E0D8] text-sm text-[#17202A]">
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
        <div className="bg-white p-3.5 rounded-xl border border-[#E5E0D8] shadow-2xs">
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-bold text-[#17202A]">
              {t.severity}
            </label>
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FFF1E3] text-[#D97706] border border-amber-200">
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
            <span>Low Severity</span>
            <span>High Severity</span>
          </div>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-[#FF9933] hover:bg-[#e88825] text-[#17202A] font-bold py-3 text-base shadow-md disabled:bg-slate-200 disabled:text-slate-400"
          disabled={isSubmitting || !capturedPhoto || !issueType}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#17202A]" />
              <span className="text-[#17202A] font-bold">Submitting Complaint...</span>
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
