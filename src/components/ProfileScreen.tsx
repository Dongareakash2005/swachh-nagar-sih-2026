import React, { useState } from 'react';
import { Settings, Globe, Wifi, WifiOff, Plus, User, MapPin, Calendar, Award, TrendingUp, Languages, Clock, Star, Download, RotateCcw, Check, LogOut, ShieldCheck, Mail, Key } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import { Separator } from './ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { motion } from 'motion/react';
import { Report, User as UserType } from '../App';
import { translations, Language, languageOptions } from './translations';
import { TechShowcase } from './TechShowcase';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface ProfileScreenProps {
  reports: Report[];
  user: UserType;
  onLanguageChange: (language: Language, customLanguage?: string) => void;
  onToggleOnline: () => void;
  onReportAgain: () => void;
  onReportSelect?: (report: Report) => void;
  onLogout?: () => void;
  onOpenAdmin?: () => void;
}

export function ProfileScreen({ 
  reports, 
  user, 
  onLanguageChange, 
  onToggleOnline,
  onReportAgain,
  onReportSelect,
  onLogout,
  onOpenAdmin 
}: ProfileScreenProps) {
  const [showCustomLanguagePrompt, setShowCustomLanguagePrompt] = useState(user.language === 'others');
  const [customLangInput, setCustomLangInput] = useState(user.customLanguage || '');

  const t = translations[user.language] || translations.english;

  const getStatusColor = (status: Report['status']) => {
    switch (status) {
      case 'pending': return 'bg-red-100 text-[#D32F2F] border border-red-200';
      case 'acknowledged': return 'bg-[#EAF0FA] text-[#000080] border border-[#000080]/30';
      case 'submitted': return 'bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/30';
      case 'resolved': return 'bg-[#EAF5E8] text-[#138808] border border-[#138808]/30';
      default: return 'bg-[#EAF5E8] text-[#0B6B06] border border-[#138808]/30';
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

  const handleDownloadCertificate = (reportId: string) => {
    // Generate a simple certificate download
    const certificateData = `
      MUNICIPAL CORPORATION OF GREATER MUMBAI
      ISSUE RESOLUTION CERTIFICATE
      
      Report ID: ${reportId}
      Issue Status: RESOLVED
      Date: ${new Date().toLocaleDateString()}
      
      This certifies that the reported civic issue has been 
      successfully resolved by the municipal authorities.
      
      Thank you for your civic participation.
    `;
    
    const blob = new Blob([certificateData], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `certificate-${reportId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleReportAgain = (originalReport: Report) => {
    // This would typically pre-fill the report form with similar details
    onReportAgain();
  };

  // Derive user reports from actual reports prop linked to authenticated user id
  const userReports = reports.filter(
    (r) => (user.id && r.userId === user.id) || (!user.id && r.userId === 'current-user')
  );

  const userName = user.displayName || (user.email ? user.email.split('@')[0] : 'Citizen');

  return (
    <div className="min-h-screen bg-[#F4F9F2] pb-28 text-[#17202A] w-full">
      {/* Header */}
      <div className="bg-[#000080] text-white border-b-4 border-[#138808] sticky top-0 z-40 shadow-md">
        <div className="max-w-4xl mx-auto p-4 sm:px-6 flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{t.profile}</h1>
            <p className="text-xs text-[#EAF5E8]">Citizen Identity & Grievance Preferences</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#0B6B06] bg-[#EAF5E8] px-3 py-1 rounded-lg border border-[#138808]/30">
              {user.district || 'National Portal'}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {/* User Info Card */}
        <div className="bg-[#FAFBF8] rounded-2xl border border-[#138808]/25 p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-[#138808] rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-md border-2 border-white">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-[#000080] text-lg truncate">{userName}</h2>
                {user.email && (
                  <p className="text-xs text-[#52606D] truncate">{user.email}</p>
                )}
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs text-[#138808] font-bold">📍 {user.district}</span>
                  {user.id && (
                    <Badge variant="outline" className="text-[10px] py-0.5 px-2 font-mono text-[#000080] bg-[#EAF5E8] border-[#138808]/30">
                      ID: {user.id.slice(0, 8)}...
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Authority Portal shortcut if admin or requested */}
            {onOpenAdmin && (
              <Button
                className="bg-[#FF9933] hover:bg-[#D97706] text-[#000080] font-bold text-xs shadow-md border border-[#FF9933]/50 flex items-center gap-2 self-start sm:self-auto"
                onClick={onOpenAdmin}
              >
                <ShieldCheck className="w-4 h-4 text-[#000080]" />
                <span>Authority Admin Portal</span>
              </Button>
            )}
          </div>
          
          <div className="grid grid-cols-3 gap-3 text-center border-t border-[#138808]/15 pt-4">
            <div className="bg-[#EAF0FA] p-3 rounded-xl border border-[#000080]/15">
              <p className="text-xl font-bold text-[#000080]">{userReports.length}</p>
              <p className="text-xs font-semibold text-[#52606D] mt-0.5">My Reports</p>
            </div>
            <div className="bg-[#FFF1E3] p-3 rounded-xl border border-[#FF9933]/25">
              <p className="text-xl font-bold text-[#D97706]">{userReports.reduce((sum, report) => sum + report.upvotes, 0)}</p>
              <p className="text-xs font-semibold text-[#52606D] mt-0.5">Total Upvotes</p>
            </div>
            <div className="bg-[#EAF5E8] p-3 rounded-xl border border-[#138808]/25">
              <p className="text-xl font-bold text-[#138808]">{userReports.filter(r => r.status === 'resolved').length}</p>
              <p className="text-xs font-semibold text-[#52606D] mt-0.5">Resolved Issues</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="settings" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-[#EAF5E8] p-1.5 rounded-xl border border-[#138808]/20 h-12">
            <TabsTrigger value="settings" className="text-xs font-bold data-[state=active]:bg-[#138808] data-[state=active]:text-white rounded-lg">Settings</TabsTrigger>
            <TabsTrigger value="reports" className="text-xs font-bold data-[state=active]:bg-[#138808] data-[state=active]:text-white rounded-lg">My Reports ({userReports.length})</TabsTrigger>
            <TabsTrigger value="tech" className="text-xs font-bold data-[state=active]:bg-[#138808] data-[state=active]:text-white rounded-lg">Tech Architecture</TabsTrigger>
          </TabsList>
          
          <TabsContent value="settings" className="space-y-4 mt-4">
            {/* Preferences */}
            <div className="bg-[#FAFBF8] rounded-2xl border border-[#138808]/20 p-5 shadow-sm">
              <h3 className="font-bold text-[#000080] text-base mb-4 flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#138808]" />
                {t.settings}
              </h3>
              
              <div className="space-y-4">
                {/* Language Selection */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Languages className="w-4 h-4 text-[#000080]" />
                      <span className="text-sm font-semibold text-[#000080]">{t.language}</span>
                    </div>
                    <Select 
                      value={user.language} 
                      onValueChange={(value: string) => {
                        if (value === 'others') {
                          setShowCustomLanguagePrompt(true);
                          onLanguageChange('others', customLangInput.trim() || 'Others');
                        } else {
                          setShowCustomLanguagePrompt(false);
                          onLanguageChange(value as Language, undefined);
                        }
                      }}
                    >
                      <SelectTrigger className="w-auto bg-[#EAF5E8] border-[#138808]/30 text-xs font-bold text-[#000080] rounded-lg h-9">
                        <SelectValue placeholder="Select Language" />
                      </SelectTrigger>
                      <SelectContent>
                        {languageOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.value === 'others' && user.customLanguage
                              ? `Others (${user.customLanguage})`
                              : option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* When Others is active or selected */}
                  {(showCustomLanguagePrompt || user.language === 'others') && (
                    <div className="p-3.5 bg-[#FFF1E3] rounded-xl border border-[#FF9933]/30 space-y-2">
                      <label className="block text-xs font-bold text-[#17202A]">
                        Which language do you prefer?
                      </label>
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          placeholder="Enter your language"
                          value={customLangInput}
                          onChange={(e) => setCustomLangInput(e.target.value)}
                          className="h-9 text-xs bg-[#FAFBF8] border-[#FF9933]/30"
                        />
                        <Button 
                          size="sm" 
                          className="h-9 px-4 text-xs bg-[#138808] hover:bg-[#0B6B06] text-white font-bold"
                          onClick={() => {
                            const chosen = customLangInput.trim() || 'Others';
                            onLanguageChange('others', chosen);
                          }}
                        >
                          Save
                        </Button>
                      </div>
                      {user.customLanguage && (
                        <p className="text-xs text-[#52606D]">
                          Current preference: <strong className="text-[#000080]">{user.customLanguage}</strong>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <Separator className="bg-[#138808]/15" />

                {/* Online/Offline Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {user.isOnline ? (
                      <Wifi className="w-4 h-4 text-[#138808]" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-[#D92D20]" />
                    )}
                    <span className="text-sm font-semibold text-[#000080]">
                      {user.isOnline ? t.onlineMode : t.offlineMode} (Auto-sync)
                    </span>
                  </div>
                  <Switch 
                    checked={user.isOnline} 
                    onCheckedChange={onToggleOnline}
                  />
                </div>
              </div>
            </div>

            {/* Account & Session Management */}
            <div className="bg-[#FAFBF8] rounded-2xl border border-[#138808]/20 p-5 space-y-4 shadow-sm">
              <h3 className="font-bold flex items-center gap-2 text-base text-[#000080]">
                <ShieldCheck className="w-4 h-4 text-[#138808]" />
                Citizen Account & Security
              </h3>

              <div className="bg-[#EAF5E8]/60 rounded-xl p-4 space-y-2.5 text-xs border border-[#138808]/25">
                <div className="flex items-center justify-between">
                  <span className="text-[#52606D] flex items-center gap-1.5 font-medium">
                    <Mail className="w-3.5 h-3.5 text-[#000080]" /> Verified Email
                  </span>
                  <span className="font-bold text-[#000080] truncate max-w-[220px]">{user.email || 'Citizen Account'}</span>
                </div>
                {user.id && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#52606D] flex items-center gap-1.5 font-medium">
                      <Key className="w-3.5 h-3.5 text-[#000080]" /> Citizen ID
                    </span>
                    <span className="font-mono text-[11px] text-[#52606D] truncate max-w-[220px]" title={user.id}>
                      {user.id}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[#52606D] flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#138808]" /> Database Role
                  </span>
                  <span className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-md ${
                    user.role === 'admin' || user.role === 'authority' 
                      ? 'bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/40' 
                      : 'bg-[#EAF5E8] text-[#138808] border border-[#138808]/30'
                  }`}>
                    {user.role || 'citizen'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {onOpenAdmin && (
                  <Button
                    variant="default"
                    className="w-full flex items-center justify-center gap-2 h-10 text-xs font-bold shadow-sm bg-[#FF9933] hover:bg-[#D97706] text-[#000080] rounded-xl"
                    onClick={onOpenAdmin}
                  >
                    <ShieldCheck className="w-4 h-4 text-[#000080]" />
                    <span>Authority Admin Portal</span>
                  </Button>
                )}

                {onLogout && (
                  <Button
                    variant="outline"
                    className="w-full text-[#D92D20] border-red-200 hover:bg-red-50 hover:text-[#D92D20] flex items-center justify-center gap-2 h-10 text-xs font-bold rounded-xl"
                    onClick={onLogout}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out of CleanCity
                  </Button>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="reports" className="space-y-4 mt-4">
            {/* My Reports */}
            <div className="bg-[#FAFBF8] rounded-2xl border border-[#138808]/20 p-5 shadow-sm">
              <h3 className="font-bold text-[#000080] text-base mb-4">{t.myReports}</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {userReports.map((report) => (
                  <motion.div
                    key={report.id}
                    className="border border-[#138808]/20 rounded-xl p-4 bg-[#F4F9F2] hover:bg-[#EAF5E8]/60 cursor-pointer transition-colors"
                    onClick={() => onReportSelect?.(report)}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                  >
                    <div className="flex gap-3.5">
                      <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-[#138808]/25 bg-slate-900">
                        <ImageWithFallback
                          src={report.imageUrl}
                          alt={report.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-1 gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-[#000080] truncate">{report.title}</h4>
                          <Badge className={`text-[10px] font-bold shrink-0 ${getStatusColor(report.status)}`}>
                            {getStatusText(report.status)}
                          </Badge>
                        </div>
                        
                        <p className="text-[11px] text-[#52606D] mb-1.5 truncate">
                          {report.ward} • {formatTimeAgo(report.timestamp)}
                        </p>
                        
                        {report.status === 'submitted' && (
                          <div className="flex items-center gap-1 text-[11px] font-bold text-[#D97706] mb-2">
                            <Clock className="w-3 h-3 text-[#FF9933]" />
                            {t.slaCountdown}
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2 flex-wrap pt-1">
                          {report.status === 'resolved' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-[11px] font-bold h-7 py-0 px-2.5 flex items-center gap-1 bg-[#EAF5E8] border-[#138808]/30 text-[#138808]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadCertificate(report.id);
                                }}
                              >
                                <Download className="w-3 h-3" />
                                Certificate
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-[11px] font-bold h-7 py-0 px-2.5 flex items-center gap-1 bg-[#EAF5E8] hover:bg-[#DFF0DC] border-[#138808]/30 text-[#000080]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReportAgain(report);
                                }}
                              >
                                <RotateCcw className="w-3 h-3" />
                                Re-report
                              </Button>
                            </>
                          )}
                          
                          {report.status === 'acknowledged' && (
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#000080]">
                              <Clock className="w-3 h-3" />
                              <span>Acknowledged by Municipal Authority</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
              
              {userReports.length === 0 && (
                <div className="text-center py-12 text-[#52606D] bg-[#EAF5E8]/40 rounded-xl border border-dashed border-[#138808]/30">
                  <p className="text-sm font-semibold text-[#000080]">No complaints submitted by you yet</p>
                  <p className="text-xs text-[#52606D] mt-1">Submit your first civic grievance to improve your city.</p>
                  <Button
                    size="sm"
                    className="mt-4 bg-[#138808] hover:bg-[#0B6B06] text-white font-bold text-xs"
                    onClick={onReportAgain}
                  >
                    Report Civic Issue
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="tech" className="mt-4">
            <TechShowcase language={user.language} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}