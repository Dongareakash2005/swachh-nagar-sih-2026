import React from 'react';
import { motion } from 'motion/react';
import { MapPin, Loader, CheckCircle2 } from 'lucide-react';

interface PostLocationLoadingScreenProps {
  detectedLocation: string;
}

export function PostLocationLoadingScreen({ detectedLocation }: PostLocationLoadingScreenProps) {
  return (
    <div className="min-h-screen bg-[#FAFBF8] flex flex-col items-center justify-center p-6 text-[#17202A]">
      <motion.div 
        className="text-center w-full max-w-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Success Icon */}
        <motion.div 
          className="w-16 h-16 bg-[#EAF5E8] border-2 border-[#138808]/40 rounded-full flex items-center justify-center mx-auto mb-5 shadow-xs"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, duration: 0.5, type: "spring" }}
        >
          <CheckCircle2 className="w-8 h-8 text-[#138808]" />
        </motion.div>

        {/* Location Detected */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="bg-[#F4F9F2] p-4 rounded-xl border border-[#138808]/25 shadow-2xs mb-5"
        >
          <h2 className="text-sm font-bold text-[#17202A] mb-1">GPS Location Verified</h2>
          <div className="flex items-center justify-center space-x-1.5 mt-2">
            <MapPin className="w-4 h-4 text-[#000080]" />
            <span className="text-base font-bold text-[#000080]">{detectedLocation}</span>
          </div>
        </motion.div>

        {/* Circular Loader */}
        <motion.div 
          className="w-8 h-8 mx-auto mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
        >
          <Loader className="w-6 h-6 text-[#000080] animate-spin mx-auto" />
        </motion.div>

        {/* Loading Messages */}
        <motion.div 
          className="space-y-1.5"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          <p className="text-xs font-bold text-[#17202A]">Configuring civic dashboard...</p>
          <p className="text-[11px] text-[#52606D]">Connecting to {detectedLocation} Municipal Grid</p>
        </motion.div>

        {/* Progress Indicator */}
        <motion.div 
          className="mt-6 w-36 h-1.5 bg-[#E5E0D8] rounded-full mx-auto overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.6 }}
        >
          <motion.div 
            className="h-full bg-[#FF9933] rounded-full"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ delay: 1.2, duration: 1.8, ease: "easeInOut" }}
          />
        </motion.div>
      </motion.div>
    </div>
  );
}
