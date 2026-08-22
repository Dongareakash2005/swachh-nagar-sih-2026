import React, { useState, useEffect, useCallback } from 'react';
import { 
  X, Check, Clock, AlertTriangle, Building2, MapPin, 
  Brain, ShieldCheck, RefreshCw, Copy, CheckCircle2, 
  Circle, ChevronRight, Volume2, Calendar, Sparkles,
  ArrowUp, MessageCircle, Flag
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Report, User } from '../App';
import { translations } from './translations';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { getDepartmentName, fetchReportById, updateReportStatus } from '../services/reportService';
import { toast } from 'sonner';

interface ComplaintTrackingModalProps {
  report: Report | null;
  user: User;
  onClose: () => void;
  onStatusChange?: (updatedReport: Report) => void;
  onUpvote?: (reportId: string) => void;
  onAddComment?: (reportId: string, comment: string) => void;
}

export function ComplaintTrackingModal({
  report: initialReport,
  user,
  onClose,
  onStatusChange,
  onUpvote,
  onAddComment,
}: ComplaintTrackingModalProps) {
  const [currentReport, setCurrentReport] = useState<Report | null>(initialReport);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [showStatusControl, setShowStatusControl] = useState(false);

  const t = translations[user.language] || translations.english;

  useEffect(() => {
    setCurrentReport(initialReport);
  }, [initialReport]);

  // Refresh latest status directly from Supabase
  const handleRefresh = useCallback(async () => {
    if (!currentReport?.id) return;
    setIsRefreshing(true);
    try {
      const fresh = await fetchReportById(currentReport.id);
      if (fresh) {
        setCurrentReport(fresh);
        if (onStatusChange) {
          onStatusChange(fresh);
        }
        toast.success('Complaint status refreshed from database');
      }
    } catch (err: any) {
      console.error('Error refreshing complaint:', err);
      toast.error('Could not refresh status', {
        description: err?.message || 'Database query failed.',
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [currentReport?.id, onStatusChange]);

  if (!currentReport) return null;

  const normalizedStatus = (currentReport.status || 'submitted').toLowerCase();

  // Status mapping:
  // Step 1: Submitted / Pending
  // Step 2: Acknowledged
  // Step 3: In Progress
  // Step 4: Resolved
  const getStepNumber = (st: string): number => {
    switch (st) {
      case 'pending':
      case 'submitted':
        return 1;
      case 'acknowledged':
        return 2;
      case 'in_progress':
      case 'in-progress':
        return 3;
      case 'resolved':
        return 4;
      default:
        return 1;
    }
  };

  const activeStep = getStepNumber(normalizedStatus);

  const displayId = currentReport.id.length > 8
    ? `SN-${currentReport.id.slice(-6).toUpperCase()}`
    : `SN-${currentReport.id}`;

  const handleCopyId = () => {
    navigator.clipboard.writeText(currentReport.id);
    setCopiedId(true);
    toast.success('Complaint ID copied to clipboard');
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleAuthorityStatusChange = async (
    targetStatus: 'submitted' | 'acknowledged' | 'in_progress' | 'resolved'
  ) => {
    if (!currentReport) return;
    setIsUpdatingStatus(true);
    try {
      const updated = await updateReportStatus(currentReport.id, targetStatus);
      setCurrentReport(updated);
      if (onStatusChange) {
        onStatusChange(updated);
      }
      toast.success(`Status updated to ${targetStatus.replace('_', ' ').toUpperCase()}`, {
        description: 'Saved directly to Supabase public.reports',
      });
    } catch (err: any) {
      console.error('Failed to update status in Supabase:', err);
      toast.error('Failed to update status', {
        description: err?.message || 'Database update failed',
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const departmentName =
    currentReport.aiDepartment || getDepartmentName(currentReport.type);

  const formatFullDate = (d: Date) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(d);
    } catch {
      return d.toLocaleString();
    }
  };

  const timelineSteps = [
    {
      step: 1,
      title: 'Submitted',
      statusKey: 'submitted',
      desc: `Logged on ${formatFullDate(currentReport.timestamp)}`,
      badge: 'Grievance Registered',
    },
    {
      step: 2,
      title: 'Acknowledged',
      statusKey: 'acknowledged',
      desc: `Reviewed by ${departmentName}`,
      badge: 'Official Assignment',
    },
    {
      step: 3,
      title: 'In Progress',
      statusKey: 'in_progress',
      desc: 'Municipal field response team deployed on-site',
      badge: 'Action Underway',
    },
    {
      step: 4,
      title: 'Resolved',
      statusKey: 'resolved',
      desc: 'Issue rectified, inspected & closed in municipal records',
      badge: 'Completed',
    },
  ];

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-[#138808] text-white border-[#138808] font-semibold';
      case 'in_progress':
        return 'bg-[#000080] text-white border-[#000080] font-semibold';
      case 'acknowledged':
        return 'bg-[#000080]/85 text-white border-[#000080] font-semibold';
      case 'pending':
      case 'submitted':
      default:
        return 'bg-[#FF9933] text-slate-950 border-[#FF9933] font-bold';
    }
  };

  const getStatusDisplayLabel = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'Resolved';
      case 'in_progress':
        return 'In Progress';
      case 'acknowledged':
        return 'Acknowledged';
      case 'pending':
      case 'submitted':
      default:
        return 'Submitted';
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-2xl bg-[#FAFBF8] sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden text-[#17202A] border border-[#138808]/25"
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.2 }}
      >
        {/* Sticky Top Header */}
        <div className="sticky top-0 bg-[#000080] text-white border-b-4 border-[#138808] px-5 py-3.5 flex items-center justify-between z-20 shadow-md">
          <div className="flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#138808] text-white border border-white/20">
                {displayId}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                title="Copy Full UUID"
                className="text-[#EAF5E8] hover:text-white p-1 rounded transition-colors"
              >
                {copiedId ? (
                  <Check className="w-3.5 h-3.5 text-[#138808]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-white truncate mt-1">
              {currentReport.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-1.5 h-8 w-8 text-[#EAF5E8] hover:text-white hover:bg-white/10"
              title="Refresh latest status from Supabase"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#FF9933]' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="p-1.5 h-8 w-8 text-[#EAF5E8] hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Tracking Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          
          {/* Status Header Banner */}
          <div className="bg-[#000080] text-white rounded-2xl p-5 shadow-sm border-l-4 border-l-[#138808]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] text-[#EAF5E8] uppercase tracking-wider font-bold">
                  Grievance Progress
                </p>
                <div className="flex items-center gap-2.5 mt-1">
                  <span className="text-xl sm:text-2xl font-bold text-white">
                    {getStatusDisplayLabel(currentReport.status)}
                  </span>
                  <span className="flex h-3 w-3 relative">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      normalizedStatus === 'resolved' ? 'bg-[#138808]' : 'bg-[#FF9933]'
                    }`} />
                    <span className={`relative inline-flex rounded-full h-3 w-3 ${
                      normalizedStatus === 'resolved' ? 'bg-[#138808]' : 'bg-[#FF9933]'
                    }`} />
                  </span>
                </div>
              </div>
              <Badge className={`text-xs px-3 py-1 ${getStatusBadgeStyle(normalizedStatus)}`}>
                Stage {activeStep} of 4
              </Badge>
            </div>

            <div className="mt-4 pt-3.5 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-xs text-white/90">
              <span className="flex items-center gap-1.5 font-semibold">
                <Building2 className="w-4 h-4 text-[#FF9933]" />
                {departmentName}
              </span>
              <span className="flex items-center gap-1.5 font-medium text-[#EAF5E8]">
                <Calendar className="w-4 h-4 text-[#FF9933]" />
                {formatFullDate(currentReport.timestamp)}
              </span>
            </div>
          </div>

          {/* Real Status Progress Timeline */}
          <div className="bg-[#F4F9F2] rounded-2xl border border-[#138808]/20 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-[#000080] uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#138808]" />
                Resolution Lifecycle Timeline
              </h3>
              <span className="text-[11px] text-[#0B6B06] bg-[#EAF5E8] px-2.5 py-0.5 rounded-full font-bold border border-[#138808]/30">
                Direct Sync
              </span>
            </div>

            <div className="relative pl-6 space-y-5 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[#138808]/30">
              {timelineSteps.map((stepItem) => {
                const isCompleted = activeStep > stepItem.step || (stepItem.step === 4 && activeStep === 4);
                const isCurrent = activeStep === stepItem.step && activeStep !== 4;
                const isPending = activeStep < stepItem.step;

                return (
                  <div key={stepItem.step} className="relative group">
                    {/* Step Node Icon */}
                    <div className="absolute -left-6 top-0 flex items-center justify-center">
                      {isCompleted ? (
                        <div className="w-6 h-6 rounded-full bg-[#138808] text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : isCurrent ? (
                        <div className="w-6 h-6 rounded-full bg-[#FF9933] text-[#000080] flex items-center justify-center shadow-md ring-4 ring-[#FFF1E3]">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#000080] animate-pulse" />
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-[#FAFBF8] border-2 border-[#138808]/30 text-[#52606D] flex items-center justify-center">
                          <Circle className="w-2.5 h-2.5 fill-[#138808]/20 text-[#138808]/20" />
                        </div>
                      )}
                    </div>

                    {/* Step Content */}
                    <div className="pl-3">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs sm:text-sm font-bold ${
                          isCompleted ? 'text-[#138808]' : isCurrent ? 'text-[#000080]' : 'text-[#52606D]'
                        }`}>
                          {stepItem.title}
                        </span>
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                          isCompleted
                            ? 'bg-[#EAF5E8] text-[#138808] border border-[#138808]/30'
                            : isCurrent
                            ? 'bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/40 animate-pulse'
                            : 'bg-[#FAFBF8] text-[#52606D] border border-[#138808]/20'
                        }`}>
                          {isCompleted ? '✓ Completed' : isCurrent ? '● Active In Progress' : '○ Pending Queue'}
                        </span>
                      </div>
                      <p className={`text-xs mt-0.5 ${
                        isPending ? 'text-[#52606D]' : 'text-[#17202A]'
                      }`}>
                        {stepItem.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Overview & Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Overview */}
            <div className="bg-[#F4F9F2] rounded-2xl border border-[#138808]/20 p-4 space-y-3 shadow-xs">
              <h3 className="text-xs font-bold text-[#000080] uppercase tracking-wider">
                Civic Grievance Details
              </h3>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#EAF5E8] p-2.5 rounded-xl border border-[#138808]/25">
                  <span className="text-[#52606D] block text-[10px] font-medium">Category</span>
                  <strong className="text-[#000080] capitalize">{currentReport.aiTag || currentReport.type}</strong>
                </div>
                <div className="bg-[#EAF5E8] p-2.5 rounded-xl border border-[#138808]/25">
                  <span className="text-[#52606D] block text-[10px] font-medium">Department</span>
                  <strong className="text-[#000080] truncate block">{departmentName}</strong>
                </div>
                <div className="bg-[#EAF5E8] p-2.5 rounded-xl border border-[#138808]/25">
                  <span className="text-[#52606D] block text-[10px] font-medium">Priority</span>
                  <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                    currentReport.priority === 'high' ? 'bg-red-100 text-[#D92D20]' :
                    currentReport.priority === 'medium' ? 'bg-[#FFF1E3] text-[#D97706]' :
                    'bg-[#DFF0DC] text-[#138808]'
                  }`}>
                    {currentReport.priority || 'Medium'}
                  </span>
                </div>
                <div className="bg-[#EAF5E8] p-2.5 rounded-xl border border-[#138808]/25">
                  <span className="text-[#52606D] block text-[10px] font-medium">Severity Score</span>
                  <strong className="text-[#D97706]">{currentReport.severity || 5} / 10</strong>
                </div>
              </div>

              <div className="bg-[#EAF5E8] p-3 rounded-xl border border-[#138808]/25 space-y-1 text-xs">
                <div className="flex items-start gap-1.5 text-[#17202A]">
                  <MapPin className="w-3.5 h-3.5 text-[#000080] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#000080]">{currentReport.district}</strong>
                    <p className="text-[#52606D]">
                      {currentReport.ward} • {currentReport.street}
                    </p>
                    <p className="text-[10px] text-[#52606D] font-mono mt-0.5">
                      GPS: {currentReport.coordinates.lat.toFixed(5)}, {currentReport.coordinates.lng.toFixed(5)}
                    </p>
                  </div>
                </div>
              </div>

              {currentReport.description && (
                <div className="bg-[#EAF5E8] p-3 rounded-xl border border-[#138808]/25">
                  <span className="text-[#52606D] block text-[10px] mb-1 font-bold uppercase">Citizen Note</span>
                  <p className="text-xs text-[#17202A] whitespace-pre-wrap leading-relaxed">
                    {currentReport.description}
                  </p>
                </div>
              )}
            </div>

            {/* AI Classification & Photo */}
            <div className="space-y-4">
              {/* AI Badge */}
              <div className="bg-[#EAF0FA] rounded-2xl p-4 border border-[#000080]/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4 text-[#000080]" />
                    <h3 className="text-xs font-bold text-[#000080] uppercase tracking-wider">
                      AI Triage Intelligence
                    </h3>
                  </div>
                  <Badge className="bg-[#FAFBF8] text-[#000080] border border-[#000080]/30 text-[10px] font-bold">
                    {currentReport.aiConfidence || 90}% Confidence
                  </Badge>
                </div>

                <div className="bg-[#FAFBF8] rounded-xl p-3 border border-[#000080]/15 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#52606D]">Classified Tag:</span>
                    <span className="font-bold text-[#000080]">{currentReport.aiTag}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#52606D]">Allocated Authority:</span>
                    <span className="font-bold text-[#000080]">{departmentName}</span>
                  </div>
                </div>
              </div>

              {/* Photo Proof */}
              {currentReport.imageUrl && (
                <div className="rounded-2xl border border-[#138808]/20 overflow-hidden bg-[#FAFBF8] shadow-xs">
                  <div className="p-3 border-b border-[#138808]/15 flex items-center justify-between bg-[#F4F9F2]">
                    <span className="text-xs font-bold text-[#000080] uppercase tracking-wider">
                      Photo Evidence Proof
                    </span>
                    <span className="text-[10px] text-[#0B6B06] font-medium">Database Verified</span>
                  </div>
                  <div className="aspect-video relative bg-slate-900">
                    <ImageWithFallback
                      src={currentReport.imageUrl}
                      alt={currentReport.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}

              {/* Voice Note Audio */}
              {currentReport.voiceUrl && (
                <div className="bg-[#FAFBF8] rounded-2xl border border-[#138808]/20 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#000080] uppercase tracking-wider flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-[#138808]" />
                      Citizen Voice Recording
                    </span>
                    <span className="text-[10px] text-[#138808] bg-[#EAF5E8] px-2 py-0.5 rounded border border-green-200 font-bold">
                      Audio Attached
                    </span>
                  </div>
                  <audio
                    controls
                    src={currentReport.voiceUrl}
                    className="w-full h-9 mt-1"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Authority / Administrative Status Update Section */}
          <div className="bg-[#FFF1E3] rounded-2xl border border-[#FF9933]/40 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D97706]" />
                <h3 className="text-xs font-bold text-[#000080] uppercase tracking-wider">
                  Authority Status Control
                </h3>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowStatusControl(!showStatusControl)}
                className="text-xs h-7 px-3 bg-[#FAFBF8] hover:bg-[#FAFBF8] border-[#FF9933]/50 text-[#000080] font-bold shadow-2xs"
              >
                {showStatusControl ? 'Hide Controls' : 'Authority Triage'}
              </Button>
            </div>

            <p className="text-[11px] text-[#52606D]">
              Execute direct state transitions: Submitted → Acknowledged → In Progress → Resolved.
            </p>

            {showStatusControl && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#FF9933]/25">
                <Button
                  variant={normalizedStatus === 'submitted' ? 'default' : 'outline'}
                  size="sm"
                  disabled={isUpdatingStatus || normalizedStatus === 'submitted'}
                  onClick={() => handleAuthorityStatusChange('submitted')}
                  className={`text-xs justify-center h-9 font-bold ${
                    normalizedStatus === 'submitted' ? 'bg-[#FF9933] text-[#000080]' : 'bg-[#FFF1E3] text-[#17202A] border-[#FF9933]/30 hover:bg-[#ffe5cb]'
                  }`}
                >
                  1. Submitted
                </Button>
                <Button
                  variant={normalizedStatus === 'acknowledged' ? 'default' : 'outline'}
                  size="sm"
                  disabled={isUpdatingStatus || normalizedStatus === 'acknowledged'}
                  onClick={() => handleAuthorityStatusChange('acknowledged')}
                  className={`text-xs justify-center h-9 font-bold ${
                    normalizedStatus === 'acknowledged' ? 'bg-[#000080] text-white' : 'bg-[#FFF1E3] text-[#17202A] border-[#FF9933]/30 hover:bg-[#ffe5cb]'
                  }`}
                >
                  2. Acknowledged
                </Button>
                <Button
                  variant={normalizedStatus === 'in_progress' ? 'default' : 'outline'}
                  size="sm"
                  disabled={isUpdatingStatus || normalizedStatus === 'in_progress'}
                  onClick={() => handleAuthorityStatusChange('in_progress')}
                  className={`text-xs justify-center h-9 font-bold ${
                    normalizedStatus === 'in_progress' ? 'bg-[#000080] text-white' : 'bg-[#FFF1E3] text-[#17202A] border-[#FF9933]/30 hover:bg-[#ffe5cb]'
                  }`}
                >
                  3. In Progress
                </Button>
                <Button
                  variant={normalizedStatus === 'resolved' ? 'default' : 'outline'}
                  size="sm"
                  disabled={isUpdatingStatus || normalizedStatus === 'resolved'}
                  onClick={() => handleAuthorityStatusChange('resolved')}
                  className={`text-xs justify-center h-9 font-bold ${
                    normalizedStatus === 'resolved' ? 'bg-[#138808] text-white' : 'bg-[#FFF1E3] text-[#17202A] border-[#FF9933]/40 hover:bg-[#ffe5cb]'
                  }`}
                >
                  4. Resolved
                </Button>
              </div>
            )}
          </div>

        </div>

        {/* Footer Close Button */}
        <div className="sticky bottom-0 bg-[#FAFBF8] border-t border-[#138808]/20 p-3 sm:p-4 flex gap-3 z-20">
          <Button
            onClick={onClose}
            className="w-full bg-[#138808] hover:bg-[#0B6B06] text-white font-bold shadow-md h-11 text-sm rounded-xl"
          >
            Close Tracking View
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
