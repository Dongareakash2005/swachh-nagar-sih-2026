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
      color: 'bg-white text-[#17202A] border border-[#E5E0D8]',
      iconColor: 'text-[#52606D]'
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
    <div className="min-h-screen bg-[#F8F6F2] pb-24 text-[#17202A]">
      {/* Header */}
      <div className="bg-[#0B1F3A] text-white border-b-2 border-[#FF9933] sticky top-0 z-40 shadow-xs">
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Analytics & Insights</h1>
              <p className="text-xs text-[#FFF1E3] font-medium mt-0.5">{user.district} Municipal Ward Analytics</p>
            </div>
            <span className="bg-[#FF9933] text-[#17202A] text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-xs">
              Live Data
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {statsCards.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <div className={`p-3.5 rounded-xl shadow-2xs ${stat.color}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold opacity-80">{stat.title}</p>
                    <p className="text-xl font-bold mt-0.5">{stat.value}</p>
                  </div>
                  <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Top Issue Types */}
        <Card className="p-4 bg-white border-[#E5E0D8] rounded-xl shadow-2xs">
          <h3 className="font-bold text-[#000080] text-sm mb-3.5 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#000080]" />
            Top Issue Types
          </h3>
          <div className="space-y-3">
            {insights.topIssueTypes.map((issue, index) => (
              <div key={issue.type} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-[#FFF1E3] border border-[#FF9933]/40 rounded-full flex items-center justify-center text-xs font-bold text-[#D97706]">
                    {index + 1}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#17202A] capitalize">{issue.type}</p>
                    <p className="text-[11px] text-[#52606D]">{issue.count} reports</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getTrendIcon(issue.trend)}
                  <Badge variant="secondary" className="text-xs font-bold bg-[#F8F6F2] text-[#000080] border border-[#E5E0D8]">
                    {Math.floor((issue.count / (insights.totalReports || 1)) * 100)}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Critical Areas */}
        <Card className="p-4 bg-white border-[#E5E0D8] rounded-xl shadow-2xs">
          <h3 className="font-bold text-[#000080] text-sm mb-3.5 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#000080]" />
            Critical Areas
          </h3>
          <div className="space-y-3">
            {insights.criticalAreas.map((area, index) => (
              <div key={area.ward} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${
                    index === 0 ? 'bg-[#D92D20]' : 
                    index === 1 ? 'bg-[#FF9933]' : 'bg-[#138808]'
                  }`} />
                  <div>
                    <p className="text-xs font-bold text-[#17202A]">{area.ward}</p>
                    <p className="text-[11px] text-[#52606D]">Needs municipal focus</p>
                  </div>
                </div>
                <Badge className={`text-xs font-bold ${
                  index === 0 ? "bg-red-100 text-[#D92D20] border-red-300" : 
                  index === 1 ? "bg-[#FFF1E3] text-[#D97706] border-amber-300" : 
                  "bg-[#EAF0FA] text-[#000080] border-blue-300"
                }`}>
                  {area.issueCount} issues
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Activity */}
        <Card className="p-4 bg-white border-[#E5E0D8] rounded-xl shadow-2xs">
          <h3 className="font-bold text-[#000080] text-sm mb-3.5 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#000080]" />
            Recent Activity
          </h3>
          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 pb-3 border-b border-[#E5E0D8] last:border-0">
                <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                  activity.status === 'resolved' ? 'bg-[#138808]' :
                  activity.status === 'submitted' ? 'bg-[#FF9933]' : 'bg-[#000080]'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#17202A] truncate">{activity.title}</p>
                  <p className="text-[11px] text-[#52606D]">{activity.ward}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className={`text-[10px] font-bold px-1.5 py-0 ${
                      activity.priority === 'high' ? 'bg-red-100 text-[#D92D20] border border-red-300' :
                      activity.priority === 'medium' ? 'bg-[#FFF1E3] text-[#D97706] border border-amber-300' :
                      'bg-[#EAF5E8] text-[#138808] border border-green-300'
                    }`}>
                      {activity.priority.toUpperCase()}
                    </Badge>
                    <span className="text-[11px] font-medium text-[#6B7280]">
                      {activity.timeAgo}m ago
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Performance Metrics */}
        <Card className="p-4 bg-white border-[#E5E0D8] rounded-xl shadow-2xs">
          <h3 className="font-bold text-[#000080] text-sm mb-3.5">Performance Benchmarks</h3>
          <div className="space-y-3.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-medium text-[#17202A]">AI Classification Accuracy</span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-2 bg-[#E5E0D8] rounded-full overflow-hidden">
                  <div className="w-[91%] h-2 bg-[#138808] rounded-full"></div>
                </div>
                <span className="font-bold text-[#138808]">91%</span>
              </div>
            </div>
            
            <div className="flex justify-between items-center text-xs">
              <span className="font-medium text-[#17202A]">Response Time (Target: 2 days)</span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-2 bg-[#E5E0D8] rounded-full overflow-hidden">
                  <div className="w-[85%] h-2 bg-[#000080] rounded-full"></div>
                </div>
                <span className="font-bold text-[#000080]">1.7d</span>
              </div>
            </div>
            
            <div className="flex justify-between items-center text-xs">
              <span className="font-medium text-[#17202A]">Citizen Satisfaction</span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-2 bg-[#E5E0D8] rounded-full overflow-hidden">
                  <div className="w-[88%] h-2 bg-[#FF9933] rounded-full"></div>
                </div>
                <span className="font-bold text-[#D97706]">4.4/5</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}