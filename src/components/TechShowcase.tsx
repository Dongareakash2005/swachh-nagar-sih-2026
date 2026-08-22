import React from 'react';
import { Brain, MapPin, Mic, Building2, BarChart3, Shield } from 'lucide-react';
import { motion } from 'motion/react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface TechShowcaseProps {
  language: string;
}

export function TechShowcase({ language }: TechShowcaseProps) {
  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Classification',
      description: 'Automatically detects issue type with 90%+ accuracy using advanced computer vision',
      color: 'bg-purple-50 text-purple-700',
      iconColor: 'text-purple-600'
    },
    {
      icon: MapPin,
      title: 'Smart GPS Tagging',
      description: 'Precise location detection with automatic ward and district identification',
      color: 'bg-blue-50 text-blue-700',
      iconColor: 'text-blue-600'
    },
    {
      icon: Mic,
      title: 'Voice Recognition',
      description: 'Multi-language voice notes with real-time transcription support',
      color: 'bg-green-50 text-green-700',
      iconColor: 'text-green-600'
    },
    {
      icon: Building2,
      title: 'Department Routing',
      description: 'Intelligent routing to appropriate municipal departments based on issue type',
      color: 'bg-orange-50 text-orange-700',
      iconColor: 'text-orange-600'
    },
    {
      icon: BarChart3,
      title: 'Real-time Analytics',
      description: 'Live dashboard with issue trends, resolution metrics, and performance insights',
      color: 'bg-cyan-50 text-cyan-700',
      iconColor: 'text-cyan-600'
    },
    {
      icon: Shield,
      title: 'Tamper Detection',
      description: 'AI-based verification system to prevent fake reports and ensure data integrity',
      color: 'bg-red-50 text-red-700',
      iconColor: 'text-red-600'
    }
  ];

  return (
    <div className="space-y-4">
      <div className="text-center mb-4">
        <h2 className="text-base font-bold text-[#000080]">Civic AI Tech Capabilities</h2>
        <p className="text-xs text-[#52606D]">
          Built with Gemini AI Vision, GPS Geo-Fencing, and Real-Time Sync
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="p-4 bg-[#FAFBF8] border-[#138808]/20 rounded-2xl shadow-xs hover:border-[#138808]/40 transition-all h-full">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EAF0FA] flex items-center justify-center shrink-0 border border-[#000080]/15">
                  <feature.icon className="w-4.5 h-4.5 text-[#000080]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-xs sm:text-sm text-[#000080] mb-0.5">{feature.title}</h3>
                  <p className="text-[11px] text-[#52606D] leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="text-center pt-2">
        <Badge variant="outline" className="bg-[#FFF1E3] text-[#D97706] border-[#FF9933]/30 font-bold text-[10px]">
          Smart India Hackathon • Team The Black Pearl
        </Badge>
      </div>
    </div>
  );
}