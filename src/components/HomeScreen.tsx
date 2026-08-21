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
      'other': { name: 'MC', fullName: 'Municipal Corporation', color: 'bg-[#F8F6F2] text-[#52606D] border border-slate-200' }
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
      default: return 'bg-[#F8F6F2] text-[#52606D] border border-slate-200';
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
    <div className="min-h-screen bg-[#F8F6F2] text-[#17202A]">
      {/* Header */}
      <div className="bg-[#0B1F3A] text-white border-b-2 border-[#FF9933] sticky top-0 z-40 shadow-md">
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-2.5">
                <img 
                  src="/logo.svg" 
                  alt="CleanCity Official Logo" 
                  className="h-8 w-auto object-contain bg-white px-1.5 py-0.5 rounded-md"
                />
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight leading-none">CleanCity</h1>
                  <p className="text-[11px] text-[#FFF1E3] mt-1">{user.district || 'Wadala, Mumbai'} • National Civic Portal</p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-[#138808] bg-[#EAF5E8] px-2.5 py-1 rounded-md shadow-xs inline-block">
                {filteredReports.length} Active Reports
              </div>
              <div className="text-[10px] text-slate-300 mt-0.5">Real-time DB updates</div>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#52606D] w-4 h-4" />
            <Input
              placeholder={t.search}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-[#F8F6F2] text-[#17202A] placeholder:text-[#6B7280] border-0 focus-visible:ring-2 focus-visible:ring-[#FF9933] shadow-inner"
            />
          </div>
        </div>
      </div>

      {/* Reports Feed */}
      <div className="p-3 space-y-4 bg-[#F8F6F2]">
        {filteredReports.map((report) => (
          <motion.div
            key={report.id}
            className="bg-white rounded-xl shadow-xs border border-[#E5E0D8] overflow-hidden cursor-pointer hover:shadow-md transition-all duration-200 h-96 flex flex-col"
            onClick={() => onReportSelect(report)}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
          >
            {/* Location full width at top */}
            <div className="pl-4 pr-4 pt-3 pb-2.5 bg-[#EAF0FA]/50 border-b border-[#E5E0D8]">
              <div className="flex items-center gap-2 mb-1">
                <MapPin className="w-4 h-4 text-[#000080]" />
                <span className="font-bold text-[#000080] text-sm">{report.ward}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#52606D]">{report.street}</span>
                <span className="text-[#6B7280]">•</span>
                <span className="text-xs font-semibold text-[#138808]">{report.distance}km away</span>
                <div className="flex items-center justify-center gap-1 ml-auto">
                  <Clock className="w-3 h-3 text-[#52606D]" />
                  <span className="text-[11px] text-[#52606D]">{formatTimeAgo(report.timestamp)}</span>
                </div>
              </div>
            </div>

            {/* Report title and description */}
            <div className="mt-2.5 px-4 pb-2 flex-shrink-0">
              <h4 className="font-bold text-[#000080] text-base mb-1 leading-snug line-clamp-2">{report.title}</h4>
              <p className="text-sm text-[#52606D] leading-relaxed line-clamp-2">{report.description}</p>
            </div>
            
            {/* Media Carousel - Fixed height container */}
            <div className="relative flex-1 min-h-0 bg-slate-900">
              <MediaCarousel
                media={report.media || [{
                  id: `${report.id}-main`,
                  type: 'image',
                  url: report.imageUrl
                }]}
                className="w-full h-full"
              />
              {report.isTamperDetected && (
                <div className="absolute top-3 right-3 bg-[#FF9933] text-[#17202A] text-xs px-2.5 py-1 rounded-full font-bold shadow-md">
                  ⚠️ AI Verified
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="px-4 pb-3 pt-2.5 bg-white border-t border-[#E5E0D8] flex-shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <motion.button
                    className={`flex items-center gap-1.5 text-xs font-bold transition-all duration-200 px-3 py-1.5 rounded-lg shadow-2xs ${
                      report.hasUserUpvoted 
                        ? 'text-[#138808] bg-[#EAF5E8] border border-[#138808]/40' 
                        : 'text-[#17202A] bg-[#F8F6F2] hover:bg-[#FFF1E3] border border-[#E5E0D8] hover:text-[#000080]'
                    }`}
                    onClick={(e: React.MouseEvent) => handleUpvoteClick(e, report.id)}
                    whileTap={{ scale: 1.1 }}
                  >
                    <motion.div
                      animate={report.hasUserUpvoted ? { scale: [1, 1.3, 1] } : {}}
                      transition={{ duration: 0.3 }}
                    >
                      <ArrowUp className={`w-4 h-4 ${report.hasUserUpvoted ? 'fill-current' : ''}`} />
                    </motion.div>
                    <span>{report.upvotes}</span>
                  </motion.button>
                  
                  <button className="flex items-center gap-1.5 text-xs font-bold text-[#17202A] hover:text-[#000080] transition-all duration-200 px-3 py-1.5 rounded-lg shadow-2xs bg-[#F8F6F2] hover:bg-[#EAF0FA] border border-[#E5E0D8]">
                    <MessageCircle className="w-4 h-4 text-[#000080]" />
                    <span>{report.comments.length}</span>
                  </button>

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
                
                {/* Status badge */}
                <Badge className={`text-xs px-2 py-0.5 font-bold ${getStatusColor(report.status)}`}>
                  {getStatusText(report.status)}
                </Badge>
              </div>
            </div>
          </motion.div>
        ))}

        {filteredReports.length === 0 && (
          <div className="text-center py-12 text-[#52606D] bg-[#F8F6F2] rounded-xl border border-dashed border-[#E5E0D8]">
            <p className="font-medium">No reports found for your search.</p>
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