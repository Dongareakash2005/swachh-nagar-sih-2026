import React, { useState } from 'react';
import { Search, ArrowUp, MessageCircle, Flag, X, Mic, Building2, Clock, MapPin, CheckCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { motion, AnimatePresence } from 'motion/react';
import { Report, Comment, User } from '../App';
import { translations } from './translations';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { MediaCarousel } from './MediaCarousel';
import { FloatingActionButton } from './FloatingActionButton';

interface HomeScreenProps {
  reports: Report[];
  user: User;
  onReportSelect: (report: Report) => void;
  onUpvote: (reportId: string) => void;
  onAddComment: (reportId: string, comment: string) => void;
  selectedReport: Report | null;
  onCloseModal: () => void;
  onReportAgain: () => void;
}

export function HomeScreen({
  reports,
  user,
  onReportSelect,
  onUpvote,
  onAddComment,
  selectedReport,
  onCloseModal,
  onReportAgain
}: HomeScreenProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [newComment, setNewComment] = useState('');
  const [showUpvotePopup, setShowUpvotePopup] = useState(false);
  const [showCommentPopup, setShowCommentPopup] = useState(false);
  const [upvotedReportId, setUpvotedReportId] = useState<string | null>(null);
  const [commentedReportId, setCommentedReportId] = useState<string | null>(null);
  const [tempComment, setTempComment] = useState('');

  const t = translations[user.language];

  const getDepartmentInfo = (issueType: string) => {
    const departments: Record<string, { name: string; fullName: string; color: string }> = {
      'road': { name: 'PWD', fullName: 'Public Works Department', color: 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/20' },
      'garbage': { name: 'WMD', fullName: 'Waste Management Department', color: 'bg-[#EAF5E8] text-[#138808] border border-[#138808]/20' },
      'streetlight': { name: 'ED', fullName: 'Electrical Department', color: 'bg-[#FFF1E3] text-[#D97706] border border-[#D97706]/20' },
      'water': { name: 'WSD', fullName: 'Water Supply Department', color: 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/20' },
      'drainage': { name: 'DD', fullName: 'Drainage Department', color: 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/20' },
      'other': { name: 'MC', fullName: 'Municipal Corporation', color: 'bg-[#FAFBF8] text-[#52606D] border border-[#138808]/20' }
    };
    return departments[issueType.toLowerCase()] || departments.other;
  };

  const formatTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - timestamp.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60) {
      return `${diffMins} ${t.minutesAgo}`;
    } else if (diffHours < 24) {
      return `${diffHours} ${t.hoursAgo}`;
    } else {
      return `${diffDays} ${t.daysAgo}`;
    }
  };

  const getStatusColor = (status: Report['status']) => {
    switch (status) {
      case 'pending': return 'bg-[#FFF1E3] text-[#D97706] border border-[#D97706]/30';
      case 'acknowledged': return 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/30';
      case 'submitted': return 'bg-[#FFF1E3] text-[#17202A] border border-[#FF9933]/50';
      case 'in_progress': return 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/50';
      case 'resolved': return 'bg-[#EAF5E8] text-[#138808] border border-[#138808]/50';
      default: return 'bg-[#FAFBF8] text-[#52606D] border border-[#138808]/20';
    }
  };

  const getStatusText = (status: Report['status']) => {
    switch (status) {
      case 'pending': return t.statusPending;
      case 'acknowledged': return 'Acknowledged';
      case 'submitted': return t.statusInProgress;
      case 'resolved': return t.statusResolved;
      default: return status;
    }
  };

  const filteredReports = reports
    .filter(report => 
      report.district === user.district &&
      (searchTerm === '' || 
       report.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
       report.ward.toLowerCase().includes(searchTerm.toLowerCase()) ||
       report.street.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      // Sort by distance then by recency
      if (a.distance !== b.distance) {
        return a.distance - b.distance;
      }
      return b.timestamp.getTime() - a.timestamp.getTime();
    });

  const handleUpvoteClick = (e: React.MouseEvent, reportId: string) => {
    e.stopPropagation();
    onUpvote(reportId);
    
    // Show upvote confirmation popup
    setUpvotedReportId(reportId);
    setShowUpvotePopup(true);
    
    // Auto-hide popup after 2 seconds
    setTimeout(() => {
      setShowUpvotePopup(false);
      setUpvotedReportId(null);
    }, 2000);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim() && selectedReport) {
      onAddComment(selectedReport.id, newComment.trim());
      setTempComment(newComment.trim());
      setNewComment('');
      
      // Show comment confirmation popup
      setCommentedReportId(selectedReport.id);
      setShowCommentPopup(true);
      
      // Auto-hide popup after 2 seconds
      setTimeout(() => {
        setShowCommentPopup(false);
        setCommentedReportId(null);
        setTempComment('');
      }, 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F9F2] text-[#17202A] w-full">
      {/* Header */}
      <div className="bg-[#000080] text-white border-b-4 border-[#138808] sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto p-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img 
                  src="/logo.svg" 
                  alt="CleanCity Official Logo" 
                  className="h-9 w-auto object-contain bg-[#EAF0FA] px-2 py-1 rounded-lg border border-[#000080]/30 shadow-xs"
                />
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-none">CleanCity</h1>
                  <p className="text-xs text-[#EAF5E8] mt-1 font-medium">{user.district || 'Wadala, Mumbai'} • National Civic Grievance Portal</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 self-start md:self-auto">
              <div className="text-xs font-bold text-[#0B6B06] bg-[#EAF5E8] px-3 py-1.5 rounded-lg shadow-xs border border-[#138808]/30 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#138808] animate-pulse"></span>
                <span>{filteredReports.length} Active Local Reports</span>
              </div>
            </div>
          </div>

          <div className="relative max-w-2xl">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-[#138808] w-4 h-4" />
            <Input
              placeholder={`${t.search} (Ward, street, issue type...)`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-[#EAF5E8]/95 text-[#000080] placeholder:text-[#52606D] border border-[#138808]/30 focus-visible:ring-2 focus-visible:ring-[#138808] shadow-inner font-medium h-10 rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Reports Feed Container */}
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReports.map((report) => (
            <motion.div
              key={report.id}
              className="bg-[#FAFBF8] rounded-2xl shadow-sm border border-[#138808]/25 overflow-hidden cursor-pointer hover:shadow-lg hover:border-[#138808]/50 transition-all duration-200 h-[430px] flex flex-col"
              onClick={() => onReportSelect(report)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.99 }}
            >
              {/* Location full width at top */}
              <div className="px-4 py-3 bg-[#EAF5E8]/80 border-b border-[#138808]/20">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <MapPin className="w-4 h-4 text-[#138808] shrink-0" />
                    <span className="font-bold text-[#000080] text-sm truncate">{report.ward}</span>
                  </div>
                  <Badge className={`text-[11px] px-2 py-0.5 font-bold shrink-0 ${getStatusColor(report.status)}`}>
                    {getStatusText(report.status)}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-[#52606D]">
                  <span className="truncate pr-2">{report.street}</span>
                  <div className="flex items-center gap-1 shrink-0 font-medium text-[#138808]">
                    <Clock className="w-3 h-3 text-[#52606D]" />
                    <span className="text-[11px] text-[#52606D]">{formatTimeAgo(report.timestamp)}</span>
                  </div>
                </div>
              </div>

              {/* Report title and description */}
              <div className="px-4 py-2.5 flex-shrink-0 bg-[#FAFBF8]">
                <h4 className="font-bold text-[#000080] text-base mb-1 leading-snug line-clamp-1">{report.title}</h4>
                <p className="text-xs text-[#52606D] leading-relaxed line-clamp-2">{report.description}</p>
              </div>
              
              {/* Media Carousel - Fixed height container */}
              <div className="relative flex-1 min-h-0 bg-slate-900 overflow-hidden">
                <MediaCarousel
                  media={report.media || [{
                    id: `${report.id}-main`,
                    type: 'image',
                    url: report.imageUrl
                  }]}
                  className="w-full h-full"
                />
                {report.isTamperDetected && (
                  <div className="absolute top-3 right-3 bg-[#138808] text-white text-[11px] px-2.5 py-1 rounded-full font-bold shadow-md">
                    ✓ AI Verified
                  </div>
                )}
                {report.distance !== undefined && (
                  <div className="absolute bottom-2.5 left-2.5 bg-[#000080]/90 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded-md font-semibold">
                    📍 {report.distance}km away
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="px-4 py-3 bg-[#F4F9F2] border-t border-[#138808]/20 flex-shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <motion.button
                      className={`flex items-center gap-1.5 text-xs font-bold transition-all duration-200 px-3 py-1.5 rounded-lg shadow-2xs ${
                        report.hasUserUpvoted 
                          ? 'text-white bg-[#138808] border border-[#0B6B06]' 
                          : 'text-[#000080] bg-[#EAF5E8] hover:bg-[#DFF0DC] border border-[#138808]/30'
                      }`}
                      onClick={(e: React.MouseEvent) => handleUpvoteClick(e, report.id)}
                      whileTap={{ scale: 1.08 }}
                    >
                      <ArrowUp className={`w-3.5 h-3.5 ${report.hasUserUpvoted ? 'text-white fill-current' : 'text-[#138808]'}`} />
                      <span>{report.upvotes} Upvotes</span>
                    </motion.button>
                    
                    <button className="flex items-center gap-1.5 text-xs font-bold text-[#000080] hover:text-[#138808] transition-all duration-200 px-3 py-1.5 rounded-lg shadow-2xs bg-[#EAF5E8] hover:bg-[#DFF0DC] border border-[#138808]/30">
                      <MessageCircle className="w-3.5 h-3.5 text-[#138808]" />
                      <span>{report.comments.length}</span>
                    </button>
                  </div>
                  
                  {/* Priority indicator */}
                  {report.priority && (
                    <div className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      report.priority === 'high' 
                        ? 'bg-red-100 text-[#D92D20] border border-red-200' 
                        : report.priority === 'medium'
                        ? 'bg-[#FFF1E3] text-[#D97706] border border-amber-200'
                        : 'bg-[#EAF5E8] text-[#138808] border border-green-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        report.priority === 'high' 
                          ? 'bg-[#D92D20]' 
                          : report.priority === 'medium'
                          ? 'bg-[#D97706]'
                          : 'bg-[#138808]'
                      }`}></span>
                      {report.priority.toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredReports.length === 0 && (
          <div className="text-center py-16 text-[#52606D] bg-[#EAF5E8]/50 rounded-2xl border-2 border-dashed border-[#138808]/30 my-8">
            <p className="font-bold text-base text-[#000080]">No civic reports found matching your filter.</p>
            <p className="text-xs text-[#52606D] mt-1">Try changing your search term or submit a new grievance.</p>
            <Button
              className="mt-4 bg-[#138808] hover:bg-[#0B6B06] text-white font-bold text-xs"
              onClick={onReportAgain}
            >
              Report New Civic Issue
            </Button>
          </div>
        )}
      </div>

      {/* Floating Action Button */}
      <FloatingActionButton
        onReportClick={onReportAgain}
        onQuickPhotoClick={onReportAgain}
        isVisible={true}
      />

      {/* Upvote Confirmation Popup */}
      <AnimatePresence>
        {showUpvotePopup && (
          <motion.div
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed bottom-20 right-4 z-[9999] bg-[#138808] text-white px-5 py-2.5 rounded-lg shadow-xl flex items-center gap-2 max-w-xs font-bold text-xs"
          >
            <CheckCircle className="w-4 h-4 text-white" />
            <span>Upvoted successfully!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comment Confirmation Popup */}
      <AnimatePresence>
        {showCommentPopup && (
          <motion.div
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed bottom-36 right-4 z-[9999] bg-[#000080] text-white px-5 py-2.5 rounded-lg shadow-xl flex items-center gap-2 max-w-xs font-medium text-xs"
          >
            <MessageCircle className="w-4 h-4 text-[#FF9933]" />
            <div className="flex flex-col">
              <span className="font-bold">Comment added!</span>
              <span className="text-[11px] text-blue-100 truncate">{tempComment}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}