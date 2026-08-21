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
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'acknowledged':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'pending':
      case 'submitted':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300';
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
      className="fixed inset-0 max-w-md mx-auto bg-white z-[10000] flex flex-col shadow-2xl overflow-hidden"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 26, stiffness: 450 }}
    >
      {/* Sticky Top Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between z-20 shadow-xs">
        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
              {displayId}
            </span>
            <button
              type="button"
              onClick={handleCopyId}
              title="Copy Full UUID"
              className="text-gray-400 hover:text-gray-600 p-0.5 rounded"
            >
              {copiedId ? (
                <Check className="w-3.5 h-3.5 text-green-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
          <h2 className="text-sm font-semibold text-gray-900 truncate mt-1">
            {currentReport.title}
          </h2>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-1.5 h-8 w-8 text-gray-500 hover:text-gray-900"
            title="Refresh latest status from Supabase"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="p-1.5 h-8 w-8 text-gray-500 hover:text-gray-900"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Scrollable Tracking Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        
        {/* Status Header Banner */}
        <div className="bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-xl p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] text-blue-200 uppercase tracking-wider font-semibold">
                Current Status
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl font-bold">
                  {getStatusDisplayLabel(currentReport.status)}
                </span>
                <span className="flex h-2.5 w-2.5 relative">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    normalizedStatus === 'resolved' ? 'bg-emerald-400' : 'bg-blue-400'
                  }`} />
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    normalizedStatus === 'resolved' ? 'bg-emerald-500' : 'bg-blue-500'
                  }`} />
                </span>
              </div>
            </div>
            <Badge className={`text-xs px-2.5 py-1 ${getStatusBadgeStyle(normalizedStatus)}`}>
              Stage {activeStep} of 4
            </Badge>
          </div>

          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-blue-200">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-blue-300" />
              {departmentName}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-blue-300" />
              {formatFullDate(currentReport.timestamp)}
            </span>
          </div>
        </div>

        {/* Real Status Progress Timeline */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-600" />
              Live Resolution Lifecycle
            </h3>
            <span className="text-[11px] text-muted-foreground font-medium">
              Real-time Supabase Sync
            </span>
          </div>

          <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
            {timelineSteps.map((stepItem) => {
              const isCompleted = activeStep > stepItem.step || (stepItem.step === 4 && activeStep === 4);
              const isCurrent = activeStep === stepItem.step && activeStep !== 4;
              const isPending = activeStep < stepItem.step;

              return (
                <div key={stepItem.step} className="relative group">
                  {/* Step Node Icon */}
                  <div className="absolute -left-6 top-0 flex items-center justify-center">
                    {isCompleted ? (
                      <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    ) : isCurrent ? (
                      <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md ring-4 ring-blue-100">
                        <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-gray-100 border-2 border-gray-300 text-gray-400 flex items-center justify-center">
                        <Circle className="w-2.5 h-2.5 fill-gray-300 text-gray-300" />
                      </div>
                    )}
                  </div>

                  {/* Step Content */}
                  <div className="pl-3">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-semibold ${
                        isCompleted ? 'text-emerald-950' : isCurrent ? 'text-blue-900' : 'text-gray-400'
                      }`}>
                        {stepItem.title}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        isCompleted
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : isCurrent
                          ? 'bg-blue-50 text-blue-700 border border-blue-200 animate-pulse'
                          : 'bg-gray-50 text-gray-400 border border-gray-100'
                      }`}>
                        {isCompleted ? '✓ Completed' : isCurrent ? '● Active' : '○ Pending'}
                      </span>
                    </div>
                    <p className={`text-xs mt-0.5 ${
                      isPending ? 'text-gray-400' : 'text-gray-600'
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
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3 shadow-2xs">
          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            Grievance Overview
          </h3>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
              <span className="text-muted-foreground block text-[10px]">Category</span>
              <strong className="text-gray-900 capitalize">{currentReport.aiTag || currentReport.type}</strong>
            </div>
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
              <span className="text-muted-foreground block text-[10px]">Department</span>
              <strong className="text-blue-900 truncate block">{departmentName}</strong>
            </div>
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
              <span className="text-muted-foreground block text-[10px]">Priority Level</span>
              <span className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-bold uppercase ${
                currentReport.priority === 'high' ? 'bg-red-100 text-red-800' :
                currentReport.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-green-100 text-green-800'
              }`}>
                {currentReport.priority || 'Medium'}
              </span>
            </div>
            <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
              <span className="text-muted-foreground block text-[10px]">Severity Score</span>
              <strong className="text-orange-700">{currentReport.severity || 5} / 10</strong>
            </div>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 space-y-1 text-xs">
            <div className="flex items-start gap-1.5 text-gray-700">
              <MapPin className="w-3.5 h-3.5 text-gray-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-gray-900">{currentReport.district}</strong>
                <p className="text-muted-foreground">
                  {currentReport.ward} • {currentReport.street}
                </p>
                <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                  GPS: {currentReport.coordinates.lat.toFixed(5)}, {currentReport.coordinates.lng.toFixed(5)}
                </p>
              </div>
            </div>
          </div>

          {currentReport.description && (
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
              <span className="text-muted-foreground block text-[10px] mb-1 font-medium">Description</span>
              <p className="text-xs text-gray-800 whitespace-pre-wrap leading-relaxed">
                {currentReport.description}
              </p>
            </div>
          )}
        </div>

        {/* AI Classification Card */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-blue-700" />
              <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                AI Classification
              </h3>
            </div>
            <Badge className="bg-blue-100 text-blue-800 border-blue-300 text-[10px]">
              {currentReport.aiConfidence || 90}% Confidence
            </Badge>
          </div>

          <div className="bg-white/80 rounded-lg p-3 border border-blue-100 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-500">Classified Issue:</span>
              <span className="font-semibold text-gray-900">{currentReport.aiTag}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Auto Department:</span>
              <span className="font-semibold text-blue-900">{departmentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Severity Rating:</span>
              <span className="font-semibold text-orange-700">{currentReport.severity}/10</span>
            </div>
          </div>
        </div>

        {/* Photo Proof */}
        {currentReport.imageUrl && (
          <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
            <div className="p-3 border-b border-gray-100 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Photo Evidence
              </span>
              <span className="text-[10px] text-muted-foreground">Stored in Supabase</span>
            </div>
            <div className="aspect-video relative bg-gray-100">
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
          <div className="bg-white rounded-xl border border-gray-200 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-primary" />
                Citizen Voice Note
              </span>
              <span className="text-[10px] text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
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
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-700" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Authority Status Control
              </h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowStatusControl(!showStatusControl)}
              className="text-xs h-7 px-2"
            >
              {showStatusControl ? 'Hide' : 'Update Status'}
            </Button>
          </div>

          <p className="text-[11px] text-slate-600">
            Simulate or execute municipal authority transitions ({`Submitted -> Acknowledged -> In Progress -> Resolved`}).
          </p>

          {showStatusControl && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
              <Button
                variant={normalizedStatus === 'submitted' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'submitted'}
                onClick={() => handleAuthorityStatusChange('submitted')}
                className="text-xs justify-start h-8"
              >
                1. Submitted
              </Button>
              <Button
                variant={normalizedStatus === 'acknowledged' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'acknowledged'}
                onClick={() => handleAuthorityStatusChange('acknowledged')}
                className="text-xs justify-start h-8"
              >
                2. Acknowledged
              </Button>
              <Button
                variant={normalizedStatus === 'in_progress' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'in_progress'}
                onClick={() => handleAuthorityStatusChange('in_progress')}
                className="text-xs justify-start h-8"
              >
                3. In Progress
              </Button>
              <Button
                variant={normalizedStatus === 'resolved' ? 'default' : 'outline'}
                size="sm"
                disabled={isUpdatingStatus || normalizedStatus === 'resolved'}
                onClick={() => handleAuthorityStatusChange('resolved')}
                className="text-xs justify-start h-8"
              >
                4. Resolved
              </Button>
            </div>
          )}
        </div>

      </div>

      {/* Footer Close Button */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200 p-3 flex gap-2 z-20">
        <Button
          onClick={onClose}
          className="w-full bg-primary hover:bg-primary/90 text-white font-medium"
        >
          Close Tracking View
        </Button>
      </div>
    </motion.div>
  );
}
