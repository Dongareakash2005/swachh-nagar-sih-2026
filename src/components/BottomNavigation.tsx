import React from 'react';
import { Home, Plus, Map, User, BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import { Screen } from '../App';
import { translations, Language } from './translations';

interface BottomNavigationProps {
  currentScreen: Screen;
  onScreenChange: (screen: Screen) => void;
  language: Language;
}

export function BottomNavigation({ currentScreen, onScreenChange, language }: BottomNavigationProps) {
  const t = translations[language];

  const navItems = [
    { id: 'home' as Screen, icon: Home, label: t.home },
    { id: 'analytics' as Screen, icon: BarChart3, label: 'Analytics' },
    { id: 'report' as Screen, icon: Plus, label: t.report, isCenter: true },
    { id: 'map' as Screen, icon: Map, label: t.map },
    { id: 'profile' as Screen, icon: User, label: t.profile },
  ];

  return (
    <div className="fixed bottom-0 md:bottom-4 left-0 right-0 max-w-full md:max-w-2xl mx-auto bg-[#FAFBF8]/95 backdrop-blur-md border-t md:border border-[#138808]/25 px-4 py-2 md:py-2.5 md:rounded-2xl safe-area-pb z-[9999] shadow-xl pointer-events-auto">
      <div className="flex items-center justify-around pointer-events-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          
          return (
            <motion.button
              key={item.id}
              className={`flex flex-col md:flex-row items-center justify-center py-1.5 px-3 md:px-4 rounded-xl transition-all gap-1 ${
                item.isCenter
                  ? 'bg-[#138808] text-white shadow-md hover:bg-[#0B6B06] font-bold px-4 md:px-5 py-2'
                  : isActive
                  ? 'text-[#0B6B06] bg-[#EAF5E8] font-bold shadow-xs border border-[#138808]/30'
                  : 'text-[#52606D] hover:text-[#000080] hover:bg-[#EAF5E8]/60 font-medium'
              }`}
              onClick={() => onScreenChange(item.id)}
              whileTap={{ scale: 0.95 }}
              whileHover={{ scale: 1.04 }}
            >
              <Icon className={`w-5 h-5 ${item.isCenter ? 'w-5 h-5 text-white' : ''}`} />
              <span className={`text-[11px] md:text-xs font-bold ${item.isCenter ? 'hidden md:inline text-white' : ''}`}>
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}