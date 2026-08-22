import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle, AlertCircle, Clock, Zap } from 'lucide-react';
import { Badge } from './ui/badge';

interface LiveUpdate {
  id: string;
  type: 'status_update' | 'new_report' | 'resolved' | 'department_assigned';
  message: string;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high';
}

interface LiveFeedProps {
  isVisible: boolean;
}

export function LiveFeed({ isVisible }: LiveFeedProps) {
  const [updates, setUpdates] = useState<LiveUpdate[]>([]);

  const mockUpdates: LiveUpdate[] = [
    {
      id: '1',
      type: 'status_update',
      message: 'Pothole on Katrak Road, Wadala marked for immediate repair',
      timestamp: new Date(),
      priority: 'high'
    },
    {
      id: '2',
      type: 'department_assigned',
      message: 'MCGM / BMC team assigned to drainage issue near Wadala Station',
      timestamp: new Date(Date.now() - 30000),
      priority: 'medium'
    },
    {
      id: '3',
      type: 'resolved',
      message: 'Street light at Five Gardens, Matunga / Wadala has been restored',
      timestamp: new Date(Date.now() - 120000),
      priority: 'low'
    },
    {
      id: '4',
      type: 'new_report',
      message: 'New water supply issue reported in Dadar East area',
      timestamp: new Date(Date.now() - 300000),
      priority: 'high'
    }
  ];

  useEffect(() => {
    if (isVisible) {
      // Simulate real-time updates
      const interval = setInterval(() => {
        const randomUpdate = mockUpdates[Math.floor(Math.random() * mockUpdates.length)];
        const newUpdate = {
          ...randomUpdate,
          id: Date.now().toString(),
          timestamp: new Date(),
        };
        
        setUpdates(prev => [newUpdate, ...prev.slice(0, 4)]); // Keep only 5 updates
      }, 8000); // New update every 8 seconds

      return () => clearInterval(interval);
    }
  }, [isVisible]);

  const getIcon = (type: LiveUpdate['type']) => {
    switch (type) {
      case 'resolved': return <CheckCircle className="w-4 h-4 text-[#138808]" />;
      case 'status_update': return <Clock className="w-4 h-4 text-[#000080]" />;
      case 'department_assigned': return <AlertCircle className="w-4 h-4 text-[#D97706]" />;
      case 'new_report': return <Zap className="w-4 h-4 text-[#000080]" />;
    }
  };

  const getBadgeColor = (type: LiveUpdate['type']) => {
    switch (type) {
      case 'resolved': return 'bg-[#EAF5E8] text-[#138808] border border-[#138808]/30 font-bold';
      case 'status_update': return 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/30 font-bold';
      case 'department_assigned': return 'bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/40 font-bold';
      case 'new_report': return 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/30 font-bold';
    }
  };

  const formatTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - timestamp.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${Math.floor(diffMins / 60)}h ago`;
  };

  if (!isVisible || updates.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-40 max-w-sm w-full">
      <AnimatePresence>
        {updates.slice(0, 1).map((update) => (
          <motion.div
            key={update.id}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="bg-[#FAFBF8] border-2 border-[#138808]/30 rounded-2xl shadow-xl p-3.5 mb-2 backdrop-blur-md"
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 mt-0.5">
                {getIcon(update.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge className={`text-[10px] px-2 py-0.5 ${getBadgeColor(update.type)}`}>
                    Live Update
                  </Badge>
                  <span className="text-[11px] text-[#52606D]">
                    {formatTimeAgo(update.timestamp)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#17202A] leading-snug">
                  {update.message}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}