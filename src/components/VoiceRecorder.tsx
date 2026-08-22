import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Play, Pause, Trash2, Loader2, CheckCircle2, AlertCircle, Volume2 } from 'lucide-react';
import { Button } from './ui/button';
import { motion, AnimatePresence } from 'motion/react';

export type VoiceState = 'ready' | 'recording' | 'stopped' | 'transcribing' | 'completed';

interface VoiceRecorderProps {
  onRecordingComplete: (hasRecording: boolean, audioBlob?: Blob | null, transcript?: string) => void;
  onTranscriptUpdate?: (transcript: string) => void;
  language: string;
}

// Map app language keys to BCP-47 language tags for SpeechRecognition
function getLanguageTag(lang: string): string {
  const normalized = (lang || '').toLowerCase().trim();
  if (normalized === 'marathi' || normalized === 'mr') return 'mr-IN';
  if (normalized === 'hindi' || normalized === 'hi') return 'hi-IN';
  if (normalized === 'bengali' || normalized === 'bangla' || normalized === 'bn') return 'bn-IN';
  if (normalized === 'tamil' || normalized === 'ta') return 'ta-IN';
  if (normalized === 'telugu' || normalized === 'te') return 'te-IN';
  if (normalized === 'gujarati' || normalized === 'gu') return 'gu-IN';
  if (normalized === 'kannada' || normalized === 'kn') return 'kn-IN';
  if (normalized === 'malayalam' || normalized === 'ml') return 'ml-IN';
  if (normalized === 'punjabi' || normalized === 'pa') return 'pa-IN';
  if (normalized === 'urdu' || normalized === 'ur') return 'ur-IN';
  if (normalized === 'english' || normalized === 'en') return 'en-IN';
  return 'en-IN';
}

function getLanguageDisplayName(lang: string): string {
  const normalized = (lang || '').toLowerCase().trim();
  if (normalized === 'marathi') return 'Marathi (मराठी)';
  if (normalized === 'hindi') return 'Hindi (हिन्दी)';
  if (normalized === 'english') return 'English';
  if (normalized === 'bengali' || normalized === 'bangla') return 'Bengali (বাংলা)';
  return lang || 'Selected Language';
}

export function VoiceRecorder({
  onRecordingComplete,
  onTranscriptUpdate,
  language,
}: VoiceRecorderProps) {
  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [recordingTime, setRecordingTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(24).fill(4));
  const [isSpeechSupported, setIsSpeechSupported] = useState<boolean>(true);

  // Media references
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioBlobRef = useRef<Blob | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const timerIntervalRef = useRef<any>(null);
  const accumulatedFinalTextRef = useRef<string>('');

  // Check Web Speech API support on mount
  useEffect(() => {
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setIsSpeechSupported(false);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupAudioResources();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  const cleanupAudioResources = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch (e) {
        // ignore
      }
      audioContextRef.current = null;
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current = null;
    }
  };

  // Real-time audio frequency analyser loop
  const startAudioVisualizer = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.6;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateLevels = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        // Sample 24 discrete frequency points
        const levels: number[] = [];
        const step = Math.max(1, Math.floor(bufferLength / 24));
        for (let i = 0; i < 24; i++) {
          const val = dataArray[i * step] || 0;
          // Scale 0-255 to percentage height (5% to 100%)
          const percent = Math.min(100, Math.max(8, Math.round((val / 255) * 100)));
          levels.push(percent);
        }
        setAudioLevels(levels);
        animationFrameRef.current = requestAnimationFrame(updateLevels);
      };

      updateLevels();
    } catch (err) {
      console.warn('Audio visualization context could not be initialized:', err);
    }
  };

  const handleStartRecording = async () => {
    setPermissionError(null);
    setTranscript('');
    setInterimTranscript('');
    accumulatedFinalTextRef.current = '';
    audioChunksRef.current = [];
    setRecordingTime(0);

    // 1. Request real microphone permission & stream
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
    } catch (err: any) {
      console.error('Microphone permission / access error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionError(
          'Microphone permission was denied. Please allow microphone access in your browser or device settings.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setPermissionError('No microphone was found on this device.');
      } else {
        setPermissionError(
          `Unable to access microphone: ${err.message || 'Check audio permissions.'}`
        );
      }
      setVoiceState('ready');
      return;
    }

    // 2. Set up real MediaRecorder
    try {
      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
          mimeType = 'audio/ogg;codecs=opus';
        }
      }

      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: mimeType || 'audio/webm',
        });
        audioBlobRef.current = audioBlob;

        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        const audioUrl = URL.createObjectURL(audioBlob);
        audioUrlRef.current = audioUrl;

        // Initialize HTML5 Audio element for real playback
        const audio = new Audio(audioUrl);
        audio.onended = () => setIsPlaying(false);
        audio.onerror = (e) => {
          console.warn('Audio playback error:', e);
          setIsPlaying(false);
        };
        audioElementRef.current = audio;
      };

      mediaRecorder.start(250); // Collect data every 250ms
    } catch (recErr: any) {
      console.warn('MediaRecorder setup warning:', recErr);
    }

    // 3. Start real Web Speech Recognition
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionAPI) {
      try {
        const recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        const langTag = getLanguageTag(language);
        recognition.lang = langTag;

        recognition.onstart = () => {
          setVoiceState('recording');
        };

        recognition.onresult = (event: any) => {
          let currentInterim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const text = result[0]?.transcript || '';
            if (result.isFinal) {
              accumulatedFinalTextRef.current += (accumulatedFinalTextRef.current ? ' ' : '') + text.trim();
            } else {
              currentInterim += text;
            }
          }

          const combined = (
            accumulatedFinalTextRef.current + (currentInterim ? ` ${currentInterim}` : '')
          ).trim();

          setTranscript(accumulatedFinalTextRef.current);
          setInterimTranscript(currentInterim);

          if (onTranscriptUpdate && combined) {
            onTranscriptUpdate(combined);
          }
        };

        recognition.onerror = (event: any) => {
          console.warn('Speech recognition event:', event.error);
          if (event.error === 'not-allowed') {
            setPermissionError('Speech recognition was not allowed by the browser.');
          }
        };

        recognition.onend = () => {
          // If stopped while recording, transition to transcribing / completion
          setInterimTranscript('');
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (speechErr) {
        console.warn('SpeechRecognition initialization error:', speechErr);
      }
    }

    // 4. Start visualizer & timer
    startAudioVisualizer(stream);
    setVoiceState('recording');

    timerIntervalRef.current = setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 100);
  };

  const handleStopRecording = () => {
    // Show stopped state
    setVoiceState('stopped');

    // Stop timer
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    // Stop visualizer
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setAudioLevels(Array(24).fill(4));

    // Stop speech recognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }

    // Stop MediaRecorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        // ignore
      }
    }

    // Release microphone tracks
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    // Transition to transcribing -> completed state
    setVoiceState('transcribing');

    setTimeout(() => {
      const finalText = (
        accumulatedFinalTextRef.current + (interimTranscript ? ` ${interimTranscript}` : '')
      ).trim();

      setTranscript(finalText);
      setInterimTranscript('');
      setVoiceState('completed');

      // Notify parent component with real audio Blob and real transcription
      onRecordingComplete(true, audioBlobRef.current, finalText);
      if (onTranscriptUpdate && finalText) {
        onTranscriptUpdate(finalText);
      }
    }, 600);
  };

  const handleDeleteRecording = () => {
    cleanupAudioResources();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    audioBlobRef.current = null;
    audioElementRef.current = null;
    accumulatedFinalTextRef.current = '';
    setRecordingTime(0);
    setIsPlaying(false);
    setTranscript('');
    setInterimTranscript('');
    setPermissionError(null);
    setVoiceState('ready');
    onRecordingComplete(false, null, '');
  };

  const handlePlayPause = () => {
    if (!audioElementRef.current) return;

    if (isPlaying) {
      audioElementRef.current.pause();
      setIsPlaying(false);
    } else {
      audioElementRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.error('Audio playback failed:', err);
          setIsPlaying(false);
        });
    }
  };

  const formatTime = (centiseconds: number) => {
    const totalSeconds = Math.floor(centiseconds / 10);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const cs = centiseconds % 10;
    return `${mins > 0 ? `${mins}:` : ''}${secs.toString().padStart(mins > 0 ? 2 : 1, '0')}.${cs}s`;
  };

  return (
    <div className="space-y-2">
      {/* Permission or compatibility warning */}
      {permissionError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium">Microphone Error</p>
            <p className="mt-0.5">{permissionError}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setPermissionError(null)}
            className="h-6 px-2 text-xs text-red-700 hover:bg-red-100"
          >
            Dismiss
          </Button>
        </div>
      )}

      {!isSpeechSupported && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Web Speech API not detected in this browser. Audio recording is active; you can also type
            your description directly.
          </span>
        </div>
      )}

      {/* STATE 1: READY */}
      {voiceState === 'ready' && (
        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleStartRecording}
            className="w-full bg-[#EAF5E8] hover:bg-[#DFF0DC] border-2 border-[#138808]/40 text-[#0B6B06] hover:text-[#000080] flex items-center justify-center gap-2 h-12 rounded-xl transition-all shadow-xs font-bold"
          >
            <Mic className="w-5 h-5 text-[#138808]" />
            <span className="font-bold">Record Voice Complaint</span>
            <span className="text-xs text-[#138808] font-semibold">
              ({getLanguageDisplayName(language)})
            </span>
          </Button>
          <p className="text-[11px] text-[#52606D] text-center font-medium">
            Tap to record using device microphone • Automatically converts speech to text
          </p>
        </div>
      )}

      {/* STATE 2: RECORDING */}
      {voiceState === 'recording' && (
        <div className="bg-red-50 border-2 border-[#D32F2F]/40 rounded-xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#D32F2F]"></span>
              </span>
              <span className="text-sm font-bold text-[#D32F2F]">Recording Voice Complaint</span>
            </div>
            <span className="text-xs font-mono font-bold text-white bg-[#D32F2F] px-2.5 py-0.5 rounded">
              {formatTime(recordingTime)}
            </span>
          </div>

          {/* Real live audio level visualizer */}
          <div className="flex items-end gap-1 h-12 bg-red-100/60 border border-red-200 rounded-lg px-2 py-1.5 overflow-hidden">
            {audioLevels.map((lvl, idx) => (
              <motion.div
                key={idx}
                className="bg-[#D32F2F] rounded-full flex-1"
                style={{ height: `${lvl}%`, minHeight: '3px' }}
                animate={{ height: `${lvl}%` }}
                transition={{ duration: 0.05 }}
              />
            ))}
          </div>

          {/* Real-time live transcript stream */}
          <div className="bg-red-50/90 rounded-lg border border-red-200 p-3 min-h-[48px] max-h-28 overflow-y-auto">
            <div className="text-xs text-[#D32F2F] font-bold mb-1 flex items-center gap-1">
              <Volume2 className="w-3.5 h-3.5 text-[#D32F2F]" />
              <span>Listening ({getLanguageDisplayName(language)})...</span>
            </div>
            {transcript || interimTranscript ? (
              <p className="text-xs text-[#17202A] leading-relaxed font-medium">
                <span>{transcript}</span>
                {interimTranscript && (
                  <span className="text-slate-400 italic font-normal"> {interimTranscript}</span>
                )}
              </p>
            ) : (
              <p className="text-xs text-slate-400 italic">
                Speak clearly into your microphone to describe the issue...
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleStopRecording}
            className="w-full bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-bold flex items-center justify-center gap-2 h-11 rounded-xl shadow-sm"
          >
            <MicOff className="w-4 h-4" />
            <span>Stop Recording</span>
          </Button>
        </div>
      )}

      {/* STATE 3 & 4: STOPPED & TRANSCRIBING */}
      {(voiceState === 'stopped' || voiceState === 'transcribing') && (
        <div className="bg-[#EAF0FA] border border-[#000080]/30 rounded-xl p-4 flex flex-col items-center justify-center gap-2 py-6">
          <Loader2 className="w-6 h-6 text-[#000080] animate-spin" />
          <p className="text-sm font-bold text-[#000080]">
            {voiceState === 'stopped' ? 'Stopping recording...' : 'Transcribing voice to text...'}
          </p>
          <p className="text-xs text-[#000080]/80 font-medium">
            Processing real speech recognition in {getLanguageDisplayName(language)}
          </p>
        </div>
      )}

      {/* STATE 5: TRANSCRIPTION COMPLETED & RECORDED AUDIO */}
      {voiceState === 'completed' && (
        <div className="bg-[#EAF5E8] border-2 border-[#138808]/40 rounded-xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#138808]" />
              <span className="text-sm font-bold text-[#000080]">
                Voice Recorded & Transcribed
              </span>
            </div>
            <span className="text-xs text-[#0B6B06] font-mono bg-[#EAF5E8] px-2.5 py-0.5 rounded border border-[#138808]/30 font-bold">
              {formatTime(recordingTime)}
            </span>
          </div>

          {/* Transcript feedback banner */}
          <div className="bg-[#FAFBF8] border border-[#138808]/25 rounded-lg p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#0B6B06] font-bold">
              <span>Speech-to-Text Result:</span>
              <span className="text-[#52606D] font-medium">Inserted into Description</span>
            </div>
            <p className="text-xs text-[#17202A] bg-[#F4F9F2] p-2.5 rounded-lg border border-[#138808]/20 max-h-24 overflow-y-auto leading-relaxed font-medium">
              {transcript || (
                <span className="text-[#52606D] italic">
                  Voice recorded successfully. You can edit or refine details in the description field
                  below.
                </span>
              )}
            </p>
          </div>

          {/* Audio controls */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePlayPause}
              className="flex-1 bg-[#FAFBF8] hover:bg-[#EAF5E8] border-[#138808]/40 text-[#000080] font-bold text-xs h-10 rounded-lg flex items-center justify-center gap-1.5"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current text-[#138808]" />
                  <span>Pause Recording</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current text-[#138808]" />
                  <span>Listen to Recording</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDeleteRecording}
              className="border-red-300 text-[#D32F2F] hover:text-[#B71C1C] hover:bg-red-50 text-xs h-10 px-3 rounded-lg font-bold"
              title="Delete and re-record"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" />
              <span>Re-record</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
