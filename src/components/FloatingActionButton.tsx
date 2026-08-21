import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Camera, Mic, MapPin, X } from 'lucide-react';
import { Button } from './ui/button';

interface FloatingActionButtonProps {
  onReportClick: () => void;
  onQuickPhotoClick: () => void;
  isVisible: boolean;
}

export function FloatingActionButton({ 
  onReportClick, 
  onQuickPhotoClick, 
  isVisible 
}: FloatingActionButtonProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const actions = [
    {
      icon: Camera,
      label: 'Quick Photo',
      color: 'bg-[#FF9933] hover:bg-[#e88825] text-[#17202A]',
      onClick: () => {
        onQuickPhotoClick();
        setIsExpanded(false);
      }
    },
    {
      icon: Mic,
      label: 'Voice Report',
      color: 'bg-[#138808] hover:bg-[#107507] text-white',
      onClick: () => {
        onReportClick();
        setIsExpanded(false);
      }
    },
    {
      icon: MapPin,
      label: 'Location Issue',
      color: 'bg-[#000080] hover:bg-[#000066] text-white',
      onClick: () => {
        onReportClick();
        setIsExpanded(false);
      }
    }
  ];

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-24 right-4 z-40">
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="mb-4 space-y-3"
          >
            {actions.map((action, index) => (
              <motion.div
                key={action.label}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-3"
              >
                <span className="bg-[#0B1F3A] text-white text-xs px-3 py-1 rounded-full whitespace-nowrap shadow-md font-bold">
                  {action.label}
                </span>
                <Button
                  size="sm"
                  className={`w-12 h-12 rounded-full shadow-lg ${action.color} border-0 font-bold`}
                  onClick={action.onClick}
                >
                  <action.icon className="w-5 h-5" />
                </Button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        <Button
          size="lg"
          className={`w-14 h-14 rounded-full shadow-xl border-0 transition-all duration-200 ${
            isExpanded 
              ? 'bg-[#D92D20] hover:bg-[#b8251a] text-white rotate-45' 
              : 'bg-[#FF9933] hover:bg-[#e88825] text-[#17202A] border-2 border-white/60 shadow-lg'
          }`}
          onClick={() => isExpanded ? setIsExpanded(false) : setIsExpanded(true)}
        >
          {isExpanded ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6 stroke-[2.5]" />}
        </Button>
      </motion.div>
    </div>
  );
}