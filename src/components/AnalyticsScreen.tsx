import React from 'react';
import { BarChart3, TrendingUp, TrendingDown, Minus, MapPin, Clock, Users, CheckCircle } from 'lucide-react';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import { motion } from 'motion/react';
import { Report, User } from '../App';
import { translations } from './translations';
import { generateInsights } from '../utils/aiClassification';

interface AnalyticsScreenProps {
  reports: Report[];
  user: User;
}

export function AnalyticsScreen({ reports, user }: AnalyticsScreenProps) {
  const t = translations[user.language];
  const insights = generateInsights(reports);

  const statsCards = [
    {
      title: 'Total Reports',
      value: insights.totalReports,
      icon: BarChart3,
      color: 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/20',
      iconColor: 'text-[#000080]'
    },
    {
      title: 'Resolution Rate',
      value: `${insights.resolvedPercentage}%`,
      icon: CheckCircle,
      color: 'bg-[#EAF5E8] text-[#138808] border border-[#138808]/20',
      iconColor: 'text-[#138808]'
    },
    {
      title: 'Avg. Resolution',
      value: insights.averageResolutionTime,
      icon: Clock,
      color: 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/20',
      iconColor: 'text-[#000080]'
    },
    {
      title: 'Active Citizens',
      value: Math.floor(insights.totalReports * 0.7),
      icon: Users,
      color: 'bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/30',
      iconColor: 'text-[#FF9933]'
    }
  ];

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up': return <TrendingUp className="w-3.5 h-3.5 text-[#D92D20]" />;
      case 'down': return <TrendingDown className="w-3.5 h-3.5 text-[#138808]" />;
      default: return <Minus className="w-3.5 h-3.5 text-[#6B7280]" />;
    }
  };

  const recentActivity = reports
    .filter(r => r.district === user.district)
    .slice(0, 5)
    .map(report => ({
      ...report,
      timeAgo: Math.floor((Date.now() - report.timestamp.getTime()) / (1000 * 60))
    }));

  return (
    <div className="min-h-screen bg-[#F4F9F2] pb-28 text-[#17202A] w-full">
      {/* Header */}
      <div className="bg-[#000080] text-white border-b-4 border-[#138808] sticky top-0 z-40 shadow-md">
        <div className="max-w-6xl mx-auto p-4 sm:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">Civic Analytics & SLA Insights</h1>
            <p className="text-xs text-[#EAF5E8] font-medium mt-0.5">{user.district} Municipal Ward Intelligence</p>
          </div>
          <span className="bg-[#138808] text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-lg shadow-sm border border-white/20">
            Live Feed
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statsCards.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <div className={`p-4 rounded-2xl shadow-sm ${stat.color}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold opacity-80">{stat.title}</p>
                    <p className="text-2xl sm:text-3xl font-bold mt-1">{stat.value}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#FAFBF8] flex items-center justify-center shadow-xs border border-current/20">
                    <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* 2-Column Desktop Grid for Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Top Issue Types */}
          <div className="p-5 bg-[#FAFBF8] border border-[#138808]/20 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-bold text-[#000080] text-base flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#138808]" />
              Top Issue Categories
            </h3>
            <div className="space-y-3">
              {insights.topIssueTypes.map((issue, index) => (
                <div key={issue.type} className="flex items-center justify-between p-2.5 rounded-xl bg-[#F4F9F2] border border-[#138808]/15">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#EAF5E8] border border-[#138808]/30 rounded-lg flex items-center justify-center text-xs font-bold text-[#0B6B06]">
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[#000080] capitalize">{issue.type}</p>
                      <p className="text-[11px] text-[#52606D]">{issue.count} complaints logged</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(issue.trend)}
                    <Badge variant="secondary" className="text-xs font-bold bg-[#EAF5E8] text-[#000080] border border-[#138808]/30">
                      {Math.floor((issue.count / (insights.totalReports || 1)) * 100)}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Critical Areas */}
          <div className="p-5 bg-[#FAFBF8] border border-[#138808]/20 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-bold text-[#000080] text-base flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#138808]" />
              High Density Complaint Zones
            </h3>
            <div className="space-y-3">
              {insights.criticalAreas.map((area, index) => (
                <div key={area.ward} className="flex items-center justify-between p-2.5 rounded-xl bg-[#F4F9F2] border border-[#138808]/15">
                  <div className="flex items-center gap-3">
                    <div className={`w-3.5 h-3.5 rounded-full ${
                      index === 0 ? 'bg-[#D92D20]' : 
                      index === 1 ? 'bg-[#FF9933]' : 'bg-[#138808]'
                    }`} />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[#000080]">{area.ward}</p>
                      <p className="text-[11px] text-[#52606D]">Requires proactive field sanitation</p>
                    </div>
                  </div>
                  <Badge className={`text-xs font-bold ${
                    index === 0 ? "bg-red-100 text-[#D92D20] border-red-300" : 
                    index === 1 ? "bg-[#FFF1E3] text-[#D97706] border-amber-300" : 
                    "bg-[#EAF0FA] text-[#000080] border-blue-300"
                  }`}>
                    {area.issueCount} active issues
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="p-5 bg-[#FAFBF8] border border-[#138808]/20 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-bold text-[#000080] text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#138808]" />
              Recent Ward Activity
            </h3>
            <div className="space-y-3">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-2.5 rounded-xl bg-[#F4F9F2] border border-[#138808]/15">
                  <div className={`w-3 h-3 rounded-full mt-1.5 shrink-0 ${
                    activity.status === 'resolved' ? 'bg-[#138808]' :
                    activity.status === 'submitted' ? 'bg-[#FF9933]' : 'bg-[#000080]'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#000080] truncate">{activity.title}</p>
                    <p className="text-[11px] text-[#52606D]">{activity.ward}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge className={`text-[10px] font-bold px-2 py-0.5 ${
                        activity.priority === 'high' ? 'bg-red-100 text-[#D92D20] border border-red-300' :
                        activity.priority === 'medium' ? 'bg-[#FFF1E3] text-[#D97706] border border-amber-300' :
                        'bg-[#EAF5E8] text-[#138808] border border-green-300'
                      }`}>
                        {activity.priority.toUpperCase()} PRIORITY
                      </Badge>
                      <span className="text-[11px] font-medium text-[#52606D]">
                        {activity.timeAgo}m ago
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="p-5 bg-[#FAFBF8] border border-[#138808]/20 rounded-2xl shadow-sm space-y-4">
            <h3 className="font-bold text-[#000080] text-base">Municipal Service Level Agreement (SLA)</h3>
            <div className="space-y-4 pt-1">
              <div className="p-3 bg-[#F4F9F2] rounded-xl border border-[#138808]/15">
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-bold text-[#000080]">AI Grievance Triage Accuracy</span>
                  <span className="font-bold text-[#138808]">91%</span>
                </div>
                <div className="w-full h-2.5 bg-[#EAF5E8] rounded-full overflow-hidden border border-[#138808]/20">
                  <div className="w-[91%] h-full bg-[#138808] rounded-full"></div>
                </div>
              </div>
              
              <div className="p-3 bg-[#F4F9F2] rounded-xl border border-[#138808]/15">
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-bold text-[#000080]">Avg Response Time (Target: 48h)</span>
                  <span className="font-bold text-[#000080]">1.7 days</span>
                </div>
                <div className="w-full h-2.5 bg-[#EAF0FA] rounded-full overflow-hidden border border-[#000080]/20">
                  <div className="w-[85%] h-full bg-[#000080] rounded-full"></div>
                </div>
              </div>
              
              <div className="p-3 bg-[#F4F9F2] rounded-xl border border-[#138808]/15">
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-bold text-[#000080]">Citizen Satisfaction Index</span>
                  <span className="font-bold text-[#D97706]">4.4 / 5.0 ⭐</span>
                </div>
                <div className="w-full h-2.5 bg-[#FFF1E3] rounded-full overflow-hidden border border-[#FF9933]/30">
                  <div className="w-[88%] h-full bg-[#FF9933] rounded-full"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}