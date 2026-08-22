import React, { useState, useMemo } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Search, 
  Filter, 
  Trash2, 
  Eye, 
  RefreshCw, 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  MapPin, 
  Building2, 
  Sparkles, 
  Calendar, 
  User, 
  Copy, 
  Check, 
  Volume2, 
  ExternalLink,
  Layers,
  ChevronDown
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';
import { ImageWithFallback } from './figma/ImageWithFallback';
import type { Report, User as AppUser } from '../App';
import { updateReportStatus, deleteReport, getDepartmentName } from '../services/reportService';
import { supabase } from '../lib/supabase';

interface AdminScreenProps {
  reports: Report[];
  user: AppUser;
  onBackToCitizen: () => void;
  onRefreshReports: () => Promise<void>;
  onReportSelect?: (report: Report) => void;
  onReportUpdated?: (updatedReport: Report) => void;
  onReportDeleted?: (deletedReportId: string) => void;
  onGrantAdminAccess?: () => Promise<void>;
}

export function AdminScreen({
  reports,
  user,
  onBackToCitizen,
  onRefreshReports,
  onReportSelect,
  onReportUpdated,
  onReportDeleted,
  onGrantAdminAccess,
}: AdminScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null);

  // Delete dialog state
  const [reportToDelete, setReportToDelete] = useState<Report | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // View detail modal state
  const [inspectingReport, setInspectingReport] = useState<Report | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Check if current user has verified admin or authority role in public.profiles
  const isAuthorizedAdmin = user.role === 'admin' || user.role === 'authority';

  // Statistics
  const stats = useMemo(() => {
    const total = reports.length;
    const submitted = reports.filter(r => r.status === 'submitted' || r.status === 'pending').length;
    const inProgress = reports.filter(r => r.status === 'in_progress' || r.status === 'acknowledged').length;
    const resolved = reports.filter(r => r.status === 'resolved').length;
    return { total, submitted, inProgress, resolved };
  }, [reports]);

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = r.title?.toLowerCase().includes(q);
        const matchesDesc = r.description?.toLowerCase().includes(q);
        const matchesId = r.id?.toLowerCase().includes(q);
        const matchesDept = (r.aiDepartment || getDepartmentName(r.type)).toLowerCase().includes(q);
        const matchesWard = r.ward?.toLowerCase().includes(q);
        const matchesStreet = r.street?.toLowerCase().includes(q);
        const matchesAiTag = r.aiTag?.toLowerCase().includes(q);

        if (!matchesTitle && !matchesDesc && !matchesId && !matchesDept && !matchesWard && !matchesStreet && !matchesAiTag) {
          return false;
        }
      }

      // Status filter
      if (statusFilter !== 'all') {
        if (statusFilter === 'submitted' && r.status !== 'submitted' && r.status !== 'pending') return false;
        if (statusFilter === 'acknowledged' && r.status !== 'acknowledged') return false;
        if (statusFilter === 'in_progress' && r.status !== 'in_progress') return false;
        if (statusFilter === 'resolved' && r.status !== 'resolved') return false;
      }

      // Department filter
      if (departmentFilter !== 'all') {
        const dept = (r.aiDepartment || getDepartmentName(r.type)).toLowerCase();
        if (!dept.includes(departmentFilter.toLowerCase())) return false;
      }

      // Priority filter
      if (priorityFilter !== 'all') {
        if (r.priority !== priorityFilter) return false;
      }

      // Category filter
      if (categoryFilter !== 'all') {
        if (r.type?.toLowerCase() !== categoryFilter.toLowerCase()) return false;
      }

      return true;
    });
  }, [reports, searchQuery, statusFilter, departmentFilter, priorityFilter, categoryFilter]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshReports();
      toast.success('Database records synchronized');
    } catch (err: any) {
      toast.error('Failed to sync records', { description: err.message });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleStatusChange = async (reportId: string, newStatus: 'pending' | 'submitted' | 'acknowledged' | 'in_progress' | 'resolved') => {
    setUpdatingReportId(reportId);
    try {
      const updated = await updateReportStatus(reportId, newStatus);
      toast.success(`Complaint status updated to ${newStatus.replace('_', ' ').toUpperCase()}`);
      if (onReportUpdated) {
        onReportUpdated(updated);
      }
      if (inspectingReport && inspectingReport.id === reportId) {
        setInspectingReport(updated);
      }
    } catch (err: any) {
      console.error('Status update failed:', err);
      toast.error('Status update failed', {
        description: err.message || 'Permission denied or database error.'
      });
    } finally {
      setUpdatingReportId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!reportToDelete) return;
    setIsDeleting(true);

    try {
      await deleteReport(reportToDelete.id, reportToDelete.imageUrl, reportToDelete.voiceUrl);
      toast.success(`Complaint #${reportToDelete.id.slice(-6).toUpperCase()} deleted permanently`, {
        description: 'Record and Storage image removed from Supabase.'
      });

      if (onReportDeleted) {
        onReportDeleted(reportToDelete.id);
      }

      if (inspectingReport?.id === reportToDelete.id) {
        setInspectingReport(null);
      }

      setReportToDelete(null);
    } catch (err: any) {
      console.error('Failed to delete complaint:', err);
      toast.error('Deletion failed', {
        description: err.message || 'Could not delete database row or storage asset.'
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    toast.success('Complaint UUID copied to clipboard');
    setTimeout(() => setCopiedId(null), 2500);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'resolved':
        return <Badge className="bg-[#138808] hover:bg-[#107507] text-white font-semibold text-[11px]">✓ Resolved</Badge>;
      case 'in_progress':
        return <Badge className="bg-[#000080] hover:bg-[#000066] text-white font-semibold text-[11px]">⚡ In Progress</Badge>;
      case 'acknowledged':
        return <Badge className="bg-[#000080]/85 hover:bg-[#000080] text-white font-semibold text-[11px]">👁 Acknowledged</Badge>;
      case 'submitted':
      case 'pending':
      default:
        return <Badge className="bg-[#FF9933] hover:bg-[#e88825] text-slate-950 font-bold text-[11px]">⏳ Submitted</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return <Badge variant="destructive" className="text-[10px] px-1.5 py-0 font-bold uppercase bg-red-600 text-white">High</Badge>;
      case 'low':
        return <Badge variant="secondary" className="text-[10px] px-1.5 py-0 uppercase bg-[#EAF5E8] text-[#0B6B06] border border-[#138808]/30 font-bold">Low</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px] px-1.5 py-0 uppercase border-[#FF9933] text-[#c26d0e] font-semibold">Med</Badge>;
    }
  };

  // If user is not authorized as admin/authority, show permission gate
  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#FFF1E3] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#FFF8F0] rounded-2xl border border-[#FF9933]/40 shadow-xl p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#FFF1E3] text-[#D97706] border-2 border-[#FF9933] flex items-center justify-center mx-auto shadow-sm">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <h2 className="text-xl font-bold text-[#000080]">Admin Authorization Required</h2>
          <p className="text-sm text-[#52606D] leading-relaxed">
            The Swachh Nagar Authority Portal requires municipal administrator privileges in <code className="font-mono text-xs bg-[#FFF1E3] px-1.5 py-0.5 rounded text-[#D97706] border border-[#FF9933]/30">public.profiles.role</code> to manage complaints and update database records.
          </p>

          <div className="bg-[#FFF1E3]/80 rounded-xl p-3.5 text-xs text-left space-y-1.5 font-mono text-[#17202A] border border-[#FF9933]/30">
            <div><span className="text-[#52606D]">Authenticated Email:</span> <strong className="text-[#000080]">{user.email || 'Citizen User'}</strong></div>
            <div><span className="text-[#52606D]">Supabase User UID:</span> <span className="text-[#17202A]">{user.id || 'Anonymous'}</span></div>
            <div><span className="text-[#52606D]">Verified Database Role:</span> <span className="font-bold text-[#D97706] bg-[#FFF1E3] px-1.5 py-0.5 rounded border border-[#FF9933]/40">{user.role || 'citizen'}</span></div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <Button 
              variant="default" 
              onClick={onBackToCitizen}
              className="w-full text-white bg-[#000080] hover:bg-[#000066] font-bold shadow-md"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Return to Citizen Portal
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF8F0] text-[#17202A] pb-20">
      {/* Top Header - Saffron & Dark Navy Admin Identity */}
      <header className="sticky top-0 bg-[#000080] text-white z-20 shadow-md border-b-4 border-[#FF9933]">
        <div className="px-4 py-3 flex items-center justify-between gap-2 max-w-5xl mx-auto">
          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBackToCitizen}
              className="text-[#FFF1E3] hover:text-white hover:bg-white/15 h-8 px-2.5 font-bold border border-white/20 text-xs"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Citizen App
            </Button>
            <div className="h-4 w-px bg-white/20 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-[#FF9933] text-[#000080] font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded shadow-xs">
                  Authority Officer
                </span>
                <h1 className="text-sm sm:text-base font-bold tracking-tight text-white">Municipal Dashboard</h1>
              </div>
              <p className="text-[11px] text-[#FFF1E3]/80 hidden sm:block">
                Swachh Nagar • Authority Management Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="h-8 text-xs bg-[#FF9933] border-[#D97706] text-[#000080] hover:bg-[#D97706] hover:text-white font-bold shadow-xs transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Sync DB
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 space-y-4">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#FFF1E3] rounded-xl border border-[#FF9933]/35 p-3.5 shadow-xs border-t-3 border-t-[#000080]">
            <div className="flex items-center justify-between text-[#000080] text-xs font-bold">
              <span>Total Reports</span>
              <Layers className="w-4 h-4 text-[#000080]" />
            </div>
            <div className="text-2xl font-bold text-[#000080] mt-1">{stats.total}</div>
            <div className="text-[10px] text-[#52606D] mt-0.5">Municipal database records</div>
          </div>

          <div className="bg-[#FFF1E3] rounded-xl border border-[#FF9933]/40 p-3.5 shadow-xs border-l-4 border-l-[#FF9933]">
            <div className="flex items-center justify-between text-[#D97706] text-xs font-bold">
              <span>Pending Review</span>
              <Clock className="w-4 h-4 text-[#D97706]" />
            </div>
            <div className="text-2xl font-bold text-[#D97706] mt-1">{stats.submitted}</div>
            <div className="text-[10px] text-[#52606D] mt-0.5">Awaiting triage & action</div>
          </div>

          <div className="bg-[#EAF0FA] rounded-xl border border-[#000080]/30 p-3.5 shadow-xs border-l-4 border-l-[#000080]">
            <div className="flex items-center justify-between text-[#000080] text-xs font-bold">
              <span>In Progress</span>
              <AlertTriangle className="w-4 h-4 text-[#000080]" />
            </div>
            <div className="text-2xl font-bold text-[#000080] mt-1">{stats.inProgress}</div>
            <div className="text-[10px] text-[#52606D] mt-0.5">Assigned to field staff</div>
          </div>

          <div className="bg-[#EAF5E8] rounded-xl border border-[#138808]/30 p-3.5 shadow-xs border-l-4 border-l-[#138808]">
            <div className="flex items-center justify-between text-[#138808] text-xs font-bold">
              <span>Resolved</span>
              <CheckCircle2 className="w-4 h-4 text-[#138808]" />
            </div>
            <div className="text-2xl font-bold text-[#138808] mt-1">{stats.resolved}</div>
            <div className="text-[10px] text-[#52606D] mt-0.5">Civic works completed</div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-[#FFF9F3] rounded-xl border border-[#FF9933]/30 p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#D97706] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Search by title, ID, ward, street, or department..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs sm:text-sm bg-[#FFF1E3]/80 border-[#FF9933]/40 text-[#17202A] placeholder:text-[#52606D] focus-visible:ring-[#FF9933]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#D97706] hover:text-[#000080] font-bold"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Clear All Filters Button */}
            {(statusFilter !== 'all' || departmentFilter !== 'all' || priorityFilter !== 'all' || categoryFilter !== 'all' || searchQuery) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setDepartmentFilter('all');
                  setPriorityFilter('all');
                  setCategoryFilter('all');
                }}
                className="text-xs h-9 text-[#D97706] hover:text-[#000080] hover:bg-[#FFF1E3] font-bold shrink-0"
              >
                Reset Filters
              </Button>
            )}
          </div>

          {/* Filter Selectors Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#FF9933]/20">
            {/* Status Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#000080]">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 text-xs bg-[#FFF1E3]/80 border-[#FF9933]/40 text-[#17202A]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent className="bg-[#FFF8F0] border-[#FF9933]/40">
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="acknowledged">Acknowledged</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Department Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#000080]">Department</label>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="h-8 text-xs bg-[#FFF1E3]/80 border-[#FF9933]/40 text-[#17202A]">
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent className="bg-[#FFF8F0] border-[#FF9933]/40">
                  <SelectItem value="all">All Departments</SelectItem>
                  <SelectItem value="Public Works">Public Works (Roads)</SelectItem>
                  <SelectItem value="Waste Management">Waste Management</SelectItem>
                  <SelectItem value="Electrical">Electrical (Lighting)</SelectItem>
                  <SelectItem value="Water Supply">Water Supply</SelectItem>
                  <SelectItem value="Drainage">Drainage</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#000080]">Priority</label>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="h-8 text-xs bg-[#FFF1E3]/80 border-[#FF9933]/40 text-[#17202A]">
                  <SelectValue placeholder="All Priorities" />
                </SelectTrigger>
                <SelectContent className="bg-[#FFF8F0] border-[#FF9933]/40">
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="high">High Priority</SelectItem>
                  <SelectItem value="medium">Medium Priority</SelectItem>
                  <SelectItem value="low">Low Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Category Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#000080]">Category</label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-8 text-xs bg-[#FFF1E3]/80 border-[#FF9933]/40 text-[#17202A]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent className="bg-[#FFF8F0] border-[#FF9933]/40">
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="road">Road / Pothole</SelectItem>
                  <SelectItem value="garbage">Garbage / Waste</SelectItem>
                  <SelectItem value="streetlight">Streetlight</SelectItem>
                  <SelectItem value="water">Water Supply</SelectItem>
                  <SelectItem value="drainage">Drainage</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Complaints Table / Card List */}
        <div className="bg-[#FFF9F3] rounded-xl border border-[#FF9933]/30 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-[#FF9933]/25 bg-[#FFF1E3] flex items-center justify-between">
            <div className="text-xs font-bold text-[#000080] uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#D97706]" />
              <span>Complaints Database ({filteredReports.length} {filteredReports.length === 1 ? 'record' : 'records'})</span>
            </div>
            <div className="text-[11px] text-[#52606D]">
              Direct live sync with Supabase <code className="bg-[#FFF8F0] border border-[#FF9933]/30 px-1 rounded font-mono text-[#000080]">public.reports</code>
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className="p-12 text-center space-y-3 bg-[#FFF9F3]">
              <div className="w-12 h-12 rounded-full bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/30 flex items-center justify-center mx-auto">
                <Filter className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[#000080]">No matching complaints found</h3>
              <p className="text-xs text-[#52606D] max-w-sm mx-auto">
                {reports.length === 0 
                  ? 'There are currently no civic complaints in the Supabase database. Submit a complaint from the citizen app to populate records.'
                  : 'Try clearing your filters or search keywords to see all registered complaints.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#FF9933]/15">
              {filteredReports.map((report) => {
                const shortId = report.id.length > 8 ? report.id.slice(-6).toUpperCase() : report.id;
                const department = report.aiDepartment || getDepartmentName(report.type);

                return (
                  <div 
                    key={report.id}
                    className="p-3 sm:p-4 hover:bg-[#FFF1E3]/50 transition-colors flex flex-col sm:flex-row gap-3 sm:items-center justify-between bg-[#FFF9F3]"
                  >
                    {/* Left: Thumbnail & Details */}
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Image Thumbnail */}
                      <button
                        type="button"
                        onClick={() => setInspectingReport(report)}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-[#FF9933]/30 bg-[#FFF1E3] shrink-0 relative group"
                        title="Click to view full image & details"
                      >
                        {report.imageUrl ? (
                          <ImageWithFallback
                            src={report.imageUrl}
                            alt={report.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#D97706] text-xs font-mono">
                            No Img
                          </div>
                        )}
                        <div className="absolute inset-0 bg-[#000080]/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Eye className="w-4 h-4 text-white" />
                        </div>
                      </button>

                      {/* Content */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#000080] font-mono">
                            #SN-{shortId}
                          </span>
                          {getStatusBadge(report.status)}
                          {getPriorityBadge(report.priority)}
                          <span className="text-[11px] text-[#52606D] font-mono">
                            Sev: {report.severity}/10
                          </span>
                        </div>

                        <h3 
                          onClick={() => setInspectingReport(report)}
                          className="text-xs sm:text-sm font-bold text-[#000080] truncate hover:text-[#D97706] cursor-pointer"
                        >
                          {report.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-[11px] text-[#52606D]">
                          <span className="flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-[#D97706]" />
                            {department}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#000080]" />
                            {report.ward || 'Ward 1'}, {report.district}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#52606D]" />
                            {new Date(report.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {report.voiceUrl && (
                            <span className="flex items-center gap-0.5 text-[#000080] font-bold">
                              <Volume2 className="w-3 h-3 text-[#000080]" /> Voice Note
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions & Status Dropdown */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#FF9933]/20 w-full sm:w-auto justify-between sm:justify-end">
                      {/* Status Dropdown */}
                      <div className="w-36">
                        <Select
                          value={report.status}
                          disabled={updatingReportId === report.id}
                          onValueChange={(val: any) => handleStatusChange(report.id, val)}
                        >
                          <SelectTrigger className="h-8 text-xs bg-[#FFF1E3] border-[#FF9933]/40 text-[#000080] font-bold">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-[#FFF8F0] border-[#FF9933]/40">
                            <SelectItem value="submitted">⏳ Submitted</SelectItem>
                            <SelectItem value="acknowledged">👁 Acknowledged</SelectItem>
                            <SelectItem value="in_progress">⚡ In Progress</SelectItem>
                            <SelectItem value="resolved">✓ Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* View Details Button */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setInspectingReport(report)}
                        className="h-8 px-2.5 text-xs text-[#000080] hover:text-[#D97706] hover:bg-[#FFF1E3] border-[#FF9933]/40 font-bold"
                        title="View Full Details"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1 text-[#D97706]" />
                        View
                      </Button>

                      {/* Delete Button */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setReportToDelete(report)}
                        className="h-8 px-2.5 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                        title="Permanently Delete Complaint"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Confirmation Dialog for Permanent Deletion */}
      <AlertDialog open={Boolean(reportToDelete)} onOpenChange={(open) => !open && setReportToDelete(null)}>
        <AlertDialogContent className="max-w-md bg-[#FFF8F0] border border-[#FF9933]/40">
          <AlertDialogHeader>
            <div className="w-10 h-10 rounded-full bg-red-100 text-[#D32F2F] flex items-center justify-center mb-2">
              <Trash2 className="w-5 h-5" />
            </div>
            <AlertDialogTitle className="text-base font-bold text-[#000080]">
              Delete this complaint permanently?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-[#52606D] space-y-2">
              <p>
                This will permanently remove the complaint <strong className="text-[#17202A]">"{reportToDelete?.title}"</strong> (#{reportToDelete?.id.slice(-6).toUpperCase()}) and its uploaded photo proof from Supabase Storage bucket <code className="bg-[#FFF1E3] text-[#000080] px-1 py-0.5 rounded font-mono border border-[#FF9933]/30">report-images</code>.
              </p>
              <p className="text-[#D32F2F] font-medium">
                This action cannot be undone and will delete the row directly from <code className="font-mono">public.reports</code>.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel disabled={isDeleting} className="text-xs h-9 bg-[#FFF1E3] text-[#000080] border-[#FF9933]/40 font-bold hover:bg-[#ffe5cb]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              className="bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-semibold text-xs h-9 flex items-center gap-1.5"
            >
              {isDeleting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Deleting from Supabase...
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  Confirm Permanent Delete
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Complaint Full Details Modal */}
      <AnimatePresence>
        {inspectingReport && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-[#FFF8F0] w-full max-w-2xl rounded-2xl shadow-2xl border border-[#FF9933]/40 overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="px-5 py-3.5 bg-[#000080] text-white flex items-center justify-between shrink-0 border-b-2 border-[#FF9933]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#000080] bg-[#FF9933] px-2 py-0.5 rounded shadow-sm">
                    #SN-{inspectingReport.id.slice(-6).toUpperCase()}
                  </span>
                  <h3 className="text-sm font-bold truncate max-w-md text-white">{inspectingReport.title}</h3>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setInspectingReport(null)}
                  className="text-white/80 hover:text-white hover:bg-white/20 h-8 w-8 p-0"
                >
                  ✕
                </Button>
              </div>

              {/* Body */}
              <div className="p-5 overflow-y-auto space-y-4 text-xs text-[#17202A]">
                {/* Photo Proof */}
                {inspectingReport.imageUrl && (
                  <div className="rounded-xl overflow-hidden border border-[#FF9933]/30 bg-[#FFF1E3] relative max-h-72">
                    <ImageWithFallback
                      src={inspectingReport.imageUrl}
                      alt={inspectingReport.title}
                      className="w-full h-full max-h-72 object-contain bg-black/5"
                    />
                    <div className="absolute top-2 right-2 bg-[#000080]/90 text-white text-[10px] px-2 py-1 rounded backdrop-blur-sm font-semibold">
                      Verified Supabase Storage Photo
                    </div>
                  </div>
                )}

                {/* Status & Priority Ribbon */}
                <div className="bg-[#FFF1E3] border border-[#FF9933]/35 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-[#000080]">Live Database Status</div>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(inspectingReport.status)}
                      <span className="text-[11px] text-[#52606D] font-medium">
                        Updated: {new Date(inspectingReport.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-[#000080]">Change Status:</span>
                    <Select
                      value={inspectingReport.status}
                      disabled={updatingReportId === inspectingReport.id}
                      onValueChange={(val: any) => handleStatusChange(inspectingReport.id, val)}
                    >
                      <SelectTrigger className="h-8 w-36 text-xs bg-[#FFF8F0] font-bold border-[#FF9933]/40 text-[#000080]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#FFF8F0] border-[#FF9933]/40">
                        <SelectItem value="submitted">⏳ Submitted</SelectItem>
                        <SelectItem value="acknowledged">👁 Acknowledged</SelectItem>
                        <SelectItem value="in_progress">⚡ In Progress</SelectItem>
                        <SelectItem value="resolved">✓ Resolved</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="font-bold text-[#000080] mb-1">Citizen Description</h4>
                  <p className="p-3 bg-[#FFF1E3]/60 rounded-lg border border-[#FF9933]/25 leading-relaxed text-[#17202A] font-medium">
                    {inspectingReport.description || 'No additional notes provided by citizen.'}
                  </p>
                </div>

                {/* Technical Meta Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-lg bg-[#FFF1E3]/60 border border-[#FF9933]/25 space-y-1">
                    <div className="text-[10px] font-bold text-[#D97706] uppercase tracking-wider">AI Classification</div>
                    <div className="font-bold text-[#000080] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                      {inspectingReport.aiTag}
                    </div>
                    <div className="text-[11px] text-[#52606D]">
                      Model Confidence: <strong className="text-[#000080]">{inspectingReport.aiConfidence}%</strong>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#FFF1E3]/60 border border-[#FF9933]/25 space-y-1">
                    <div className="text-[10px] font-bold text-[#D97706] uppercase tracking-wider">Department Assignment</div>
                    <div className="font-bold text-[#000080] flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#000080]" />
                      {inspectingReport.aiDepartment || getDepartmentName(inspectingReport.type)}
                    </div>
                    <div className="text-[11px] text-[#52606D]">
                      Issue Category: <span className="uppercase font-mono font-bold text-[#000080]">{inspectingReport.type}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#FFF1E3]/60 border border-[#FF9933]/25 space-y-1">
                    <div className="text-[10px] font-bold text-[#D97706] uppercase tracking-wider">Location & Geo Data</div>
                    <div className="font-bold text-[#000080] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#D92D20]" />
                      {inspectingReport.ward || 'Ward 1'}, {inspectingReport.district}
                    </div>
                    <div className="text-[11px] text-[#52606D] truncate">
                      {inspectingReport.street} ({inspectingReport.coordinates.lat.toFixed(4)}, {inspectingReport.coordinates.lng.toFixed(4)})
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#FFF1E3]/60 border border-[#FF9933]/25 space-y-1">
                    <div className="text-[10px] font-bold text-[#D97706] uppercase tracking-wider">Priority & Severity</div>
                    <div className="flex items-center gap-2">
                      {getPriorityBadge(inspectingReport.priority)}
                      <span className="font-bold text-[#000080]">
                        Severity Score: {inspectingReport.severity}/10
                      </span>
                    </div>
                    <div className="text-[11px] text-[#52606D]">
                      Upvotes by Community: <strong className="text-[#000080]">{inspectingReport.upvotes}</strong>
                    </div>
                  </div>
                </div>

                {/* Voice Audio Player if exists */}
                {inspectingReport.voiceUrl && (
                  <div className="p-3 rounded-lg bg-[#EAF0FA] border border-[#000080]/25 space-y-2">
                    <div className="text-[11px] font-bold text-[#000080] flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-[#000080]" /> Citizen Voice Note Attachment
                    </div>
                    <audio controls className="w-full h-8" src={inspectingReport.voiceUrl}>
                      Your browser does not support audio playback.
                    </audio>
                  </div>
                )}

                {/* Database Identifiers */}
                <div className="bg-[#FFF1E3] rounded-lg p-3 space-y-1 font-mono text-[11px] text-[#52606D] border border-[#FF9933]/25">
                  <div className="flex items-center justify-between">
                    <span>Full Supabase UUID:</span>
                    <button
                      onClick={() => copyToClipboard(inspectingReport.id)}
                      className="text-[#000080] hover:underline flex items-center gap-1 font-bold"
                    >
                      {copiedId === inspectingReport.id ? <Check className="w-3 h-3 text-[#138808]" /> : <Copy className="w-3 h-3" />}
                      <span className="truncate max-w-[200px]">{inspectingReport.id}</span>
                    </button>
                  </div>
                  {inspectingReport.userId && (
                    <div className="flex items-center justify-between">
                      <span>Citizen User ID:</span>
                      <span className="truncate max-w-[200px] text-[#17202A]">{inspectingReport.userId}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 py-3 bg-[#FFF1E3] border-t border-[#FF9933]/30 flex items-center justify-between shrink-0">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setReportToDelete(inspectingReport);
                  }}
                  className="h-8 text-xs font-bold flex items-center gap-1.5 bg-[#D32F2F] hover:bg-[#B71C1C] text-white"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Complaint
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setInspectingReport(null)}
                  className="h-8 text-xs bg-[#FFF8F0] text-[#000080] border-[#FF9933]/40 font-bold hover:bg-[#FFF1E3]"
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
