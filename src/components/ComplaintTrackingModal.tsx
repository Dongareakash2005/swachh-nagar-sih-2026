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
    <motion.div
      className="fixed inset-0 max-w-md mx-auto bg-[#F8F6F2] z-[10000] flex flex-col shadow-2xl overflow-hidden text-[#17202A]"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 26, stiffness: 450 }}
    >
      {/* Sticky Top Header */}
      <div className="sticky top-0 bg-[#0B1F3A] text-white border-b-2 border-[#FF9933] px-4 py-3 flex items-center justify-between z-20 shadow-xs">
        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/15 text-[#FFF1E3] border border-white/20">
              {displayId}
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              title="Copy Full UUID"
              className="text-[#FFF1E3] hover:text-white p-0.5 rounded"
            >
              {copiedId ? (
                <Check className="w-3.5 h-3.5 text-[#138808]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <h2 className="text-sm font-bold text-white truncate mt-1">
            {currentReport.title}
          </h2>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-1.5 h-8 w-8 text-[#FFF1E3] hover:text-white hover:bg-white/10"
            title="Refresh latest status from Supabase"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#FF9933]' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="p-1.5 h-8 w-8 text-[#FFF1E3] hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Scrollable Tracking Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* Status Header Banner */}
        <div className="bg-[#000080] text-white rounded-xl p-4 shadow-sm border-l-4 border-l-[#FF9933]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] text-[#FF9933] uppercase tracking-wider font-bold">
                Current Status
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl font-bold text-white">
                  {getStatusDisplayLabel(currentReport.status)}
                </span>
                <span className="flex h-2.5 w-2.5 relative">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    normalizedStatus === 'resolved' ? 'bg-[#138808]' : 'bg-[#FF9933]'
                  }`} />
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    normalizedStatus === 'resolved' ? 'bg-[#138808]' : 'bg-[#FF9933]'
                  }`} />
                </span>
              </div>
            </div>
            <Badge className={`text-xs px-2.5 py-1 ${getStatusBadgeStyle(normalizedStatus)}`}>
              Stage {activeStep} of 4
            </Badge>
          </div>

          <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between text-xs text-white/90">
            <span className="flex items-center gap-1 font-medium">
              <Building2 className="w-3.5 h-3.5 text-[#FF9933]" />
              {departmentName}
            </span>
            <span className="flex items-center gap-1 font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#FF9933]" />
              {formatFullDate(currentReport.timestamp)}
            </span>
          </div>
        </div>

        {/* Real Status Progress Timeline */}
        <div className="bg-white rounded-xl border border-[#E5E0D8] p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-[#000080] uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#000080]" />
              Live Resolution Lifecycle
            </h3>
            <span className="text-[11px] text-[#52606D] font-medium">
              Real-time Sync
            </span>
          </div>

          <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E5E0D8]">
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
                      <div className="w-6 h-6 rounded-full bg-[#FF9933] text-[#17202A] flex items-center justify-center shadow-md ring-4 ring-[#FFF1E3]">
                        <div className="w-2.5 h-2.5 rounded-full bg-[#17202A] animate-pulse" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-[#F8F6F2] border-2 border-[#E5E0D8] text-[#52606D] flex items-center justify-center">
                        <Circle className="w-2.5 h-2.5 fill-[#E5E0D8] text-[#E5E0D8]" />
                      </div>
                    )}
                  </div>

                  {/* Step Content */}
                  <div className="pl-3">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${
                        isCompleted ? 'text-[#138808]' : isCurrent ? 'text-[#17202A]' : 'text-[#52606D]'
                      }`}>
                        {stepItem.title}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        isCompleted
                          ? 'bg-[#EAF5E8] text-[#138808] border border-green-200'
                          : isCurrent
                          ? 'bg-[#FFF1E3] text-[#D97706] border border-amber-300 animate-pulse'
                          : 'bg-[#F8F6F2] text-[#52606D] border border-[#E5E0D8]'
                      }`}>
                        {isCompleted ? '✓ Completed' : isCurrent ? '● Active' : '○ Pending'}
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

        {/* Complaint Details Card */}
        <div className="bg-white rounded-xl border border-[#E5E0D8] p-4 space-y-3 shadow-2xs">
          <h3 className="text-xs font-bold text-[#000080] uppercase tracking-wider">
            Grievance Overview
          </h3>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[#F8F6F2] p-2.5 rounded-xl border border-[#E5E0D8]">
              <span className="text-[#52606D] block text-[10px] font-medium">Category</span>
              <strong className="text-[#17202A] capitalize">{currentReport.aiTag || currentReport.type}</strong>
            </div>
            <div className="bg-[#F8F6F2] p-2.5 rounded-xl border border-[#E5E0D8]">
              <span className="text-[#52606D] block text-[10px] font-medium">Department</span>
              <strong className="text-[#000080] truncate block">{departmentName}</strong>
            </div>
            <div className="bg-[#F8F6F2] p-2.5 rounded-xl border border-[#E5E0D8]">
              <span className="text-[#52606D] block text-[10px] font-medium">Priority Level</span>
              <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                currentReport.priority === 'high' ? 'bg-red-100 text-[#D92D20]' :
                currentReport.priority === 'medium' ? 'bg-[#FFF1E3] text-[#D97706]' :
                'bg-[#EAF5E8] text-[#138808]'
              }`}>
                {currentReport.priority || 'Medium'}
              </span>
            </div>
            <div className="bg-[#F8F6F2] p-2.5 rounded-xl border border-[#E5E0D8]">
              <span className="text-[#52606D] block text-[10px] font-medium">Severity Score</span>
              <strong className="text-[#D97706]">{currentReport.severity || 5} / 10</strong>
            </div>
          </div>

          <div className="bg-[#F8F6F2] p-3 rounded-xl border border-[#E5E0D8] space-y-1 text-xs">
            <div className="flex items-start gap-1.5 text-[#17202A]">
              <MapPin className="w-3.5 h-3.5 text-[#000080] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#17202A]">{currentReport.district}</strong>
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
            <div className="bg-[#F8F6F2] p-3 rounded-xl border border-[#E5E0D8]">
              <span className="text-[#52606D] block text-[10px] mb-1 font-bold uppercase">Description</span>
              <p className="text-xs text-[#17202A] whitespace-pre-wrap leading-relaxed">
                {currentReport.description}
              </p>
            </div>
          )}
        </div>

        {/* AI Classification Card */}
        <div className="bg-[#EAF0FA] rounded-xl p-4 border border-[#000080]/20 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-[#000080]" />
              <h3 className="text-xs font-bold text-[#000080] uppercase tracking-wider">
                AI Classification
              </h3>
            </div>
            <Badge className="bg-white text-[#000080] border border-[#000080]/30 text-[10px] font-bold">
              {currentReport.aiConfidence || 90}% Confidence
            </Badge>
          </div>

          <div className="bg-white/90 rounded-xl p-3 border border-[#000080]/15 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#52606D]">Classified Issue:</span>
              <span className="font-bold text-[#17202A]">{currentReport.aiTag}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52606D]">Auto Department:</span>
              <span className="font-bold text-[#000080]">{departmentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52606D]">Severity Rating:</span>
              <span className="font-bold text-[#D97706]">{currentReport.severity}/10</span>
            </div>
          </div>
        </div>

        {/* Photo Proof */}
        {currentReport.imageUrl && (
          <div className="rounded-xl border border-[#E5E0D8] overflow-hidden bg-white">
            <div className="p-3 border-b border-[#E5E0D8] flex items-center justify-between">
              <span className="text-xs font-bold text-[#000080] uppercase tracking-wider">
                Photo Evidence
              </span>
              <span className="text-[10px] text-[#52606D] font-medium">Stored in Database</span>
            </div>
            <div className="aspect-video relative bg-[#F8F6F2]">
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
          <div className="bg-white rounded-xl border border-[#E5E0D8] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#000080] uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-[#FF9933]" />
                Citizen Voice Note
              </span>
              <span className="text-[10px] text-[#138808] bg-[#EAF5E8] px-2 py-0.5 rounded border border-green-200 font-bold">
                Audio Attached
              </span>
            </div>
            <audio
              controls
              src={currentReport.voiceUrl}
              className="w-full h-10 mt-1"
            />
          </div>
        )}

        {/* Authority / Administrative Status Update Section */}
        <div className="bg-[#FFF1E3] rounded-xl border border-[#FF9933]/30 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D97706]" />
              <h3 className="text-xs font-bold text-[#17202A] uppercase tracking-wider">
                Authority Status Control
              </h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowStatusControl(!showStatusControl)}
              className="text-xs h-7 px-2 bg-white border-[#FF9933]/40 text-[#17202A] font-bold"
            >
              {showStatusControl ? 'Hide' : 'Update Status'}
            </Button>
          </div>

          <p className="text-[11px] text-[#52606D]">
            Simulate or execute municipal authority transitions ({`Submitted -> Acknowledged -> In Progress -> Resolved`}).
          </p>

          {showStatusControl && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#FF9933]/20">
              <Button
                variant={normalizedStatus === 'submitted' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'submitted'}
                onClick={() => handleAuthorityStatusChange('submitted')}
                className={`text-xs justify-start h-8 font-bold ${
                  normalizedStatus === 'submitted' ? 'bg-[#FF9933] text-[#17202A]' : 'bg-white text-[#17202A] border-[#E5E0D8]'
                }`}
              >
                1. Submitted
              </Button>
              <Button
                variant={normalizedStatus === 'acknowledged' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'acknowledged'}
                onClick={() => handleAuthorityStatusChange('acknowledged')}
                className={`text-xs justify-start h-8 font-bold ${
                  normalizedStatus === 'acknowledged' ? 'bg-[#000080] text-white' : 'bg-white text-[#17202A] border-[#E5E0D8]'
                }`}
              >
                2. Acknowledged
              </Button>
              <Button
                variant={normalizedStatus === 'in_progress' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'in_progress'}
                onClick={() => handleAuthorityStatusChange('in_progress')}
                className={`text-xs justify-start h-8 font-bold ${
                  normalizedStatus === 'in_progress' ? 'bg-[#000080] text-white' : 'bg-white text-[#17202A] border-[#E5E0D8]'
                }`}
              >
                3. In Progress
              </Button>
              <Button
                variant={normalizedStatus === 'resolved' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'resolved'}
                onClick={() => handleAuthorityStatusChange('resolved')}
                className={`text-xs justify-start h-8 font-bold ${
                  normalizedStatus === 'resolved' ? 'bg-[#138808] text-white' : 'bg-white text-[#17202A] border-[#E5E0D8]'
                }`}
              >
                4. Resolved
              </Button>
            </div>
          )}
        </div>

      </div>

      {/* Footer Close Button */}
      <div className="sticky bottom-0 bg-white border-t border-[#E5E0D8] p-3 flex gap-2 z-20">
        <Button
          onClick={onClose}
          className="w-full bg-[#FF9933] hover:bg-[#e88825] text-[#17202A] font-bold shadow-xs h-10 text-sm rounded-xl"
        >
          Close Tracking View
        </Button>
      </div>
    </motion.div>
  );
}
