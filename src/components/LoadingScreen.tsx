import React from 'react';
import { motion } from 'motion/react';
import { Heart, Users, Loader } from 'lucide-react';

export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-[#FAFBF8] flex flex-col items-center justify-center p-6 text-[#17202A]">
      <motion.div 
        className="text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        {/* App Logo */}
        <motion.div 
          className="w-48 mx-auto mb-6 p-3 bg-[#EAF5E8] rounded-2xl border border-[#138808]/30 shadow-md"
          animate={{ 
            scale: [1, 1.03, 1] 
          }}
          transition={{ 
            duration: 2.5,
            repeat: Infinity,
            repeatType: "reverse"
          }}
        >
          <img 
            src="/logo.svg" 
            alt="CleanCity Official Logo" 
            className="w-full h-auto object-contain"
          />
        </motion.div>

        {/* Circular Loader */}
        <motion.div 
          className="w-12 h-12 mx-auto mb-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
        >
          <Loader className="w-8 h-8 text-[#000080] animate-spin mx-auto" />
        </motion.div>

        {/* App Name */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="mb-6"
        >
          <h1 className="text-2xl font-bold text-[#000080]">CleanCity</h1>
          <p className="text-xs font-semibold text-[#52606D] mt-1">National Citizen Civic Portal</p>
        </motion.div>

        {/* Features */}
        <motion.div 
          className="space-y-3 bg-[#F4F9F2] p-4 rounded-xl border border-[#138808]/25 shadow-2xs max-w-xs mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.8 }}
        >
          <div className="flex items-center justify-center space-x-2 text-[#17202A]">
            <Heart className="w-4 h-4 text-[#D92D20]" />
            <span className="text-xs font-medium">Building a cleaner community</span>
          </div>
          <div className="flex items-center justify-center space-x-2 text-[#17202A]">
            <Users className="w-4 h-4 text-[#000080]" />
            <span className="text-xs font-medium">Connecting citizens & authorities</span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
