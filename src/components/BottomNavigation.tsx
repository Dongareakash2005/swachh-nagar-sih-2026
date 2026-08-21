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
    <div className="fixed bottom-0 left-0 right-0 max-w-sm mx-auto bg-[#F8F6F2] border-t border-[#E5E0D8] px-3 py-2 safe-area-pb z-[9999] shadow-lg pointer-events-auto">
      <div className="flex items-center justify-around pointer-events-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id;
          
          return (
            <motion.button
              key={item.id}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all ${
                item.isCenter
                  ? 'bg-[#FF9933] text-[#17202A] shadow-md hover:bg-[#e88825] font-bold'
                  : isActive
                  ? 'text-[#000080] bg-[#FFF1E3] font-bold shadow-2xs border border-[#FF9933]/40'
                  : 'text-[#52606D] hover:text-[#000080] hover:bg-[#EAF0FA]/50 font-medium'
              }`}
              onClick={() => onScreenChange(item.id)}
              whileTap={{ scale: 0.95 }}
              whileHover={{ scale: item.isCenter ? 1.05 : 1.02 }}
            >
              <Icon className={`w-5 h-5 ${item.isCenter ? 'w-6 h-6 text-[#17202A]' : ''}`} />
              <span className={`text-[11px] mt-0.5 ${item.isCenter ? 'hidden' : ''}`}>
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}