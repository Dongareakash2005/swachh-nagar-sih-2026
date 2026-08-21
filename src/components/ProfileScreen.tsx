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
      case 'pending': return 'bg-red-100 text-red-800';
      case 'acknowledged': return 'bg-blue-100 text-blue-800';
      case 'submitted': return 'bg-yellow-100 text-yellow-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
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
    <div className="min-h-screen bg-[#F8F6F2] pb-24 text-[#17202A]">
      {/* Header */}
      <div className="bg-[#0B1F3A] text-white border-b-2 border-[#FF9933] sticky top-0 z-40 shadow-xs">
        <div className="p-4">
          <h1 className="text-xl font-bold text-white tracking-tight">{t.profile}</h1>
          <p className="text-xs text-[#FFF1E3]">Citizen ID & Application Preferences</p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* User Info */}
        <div className="bg-white rounded-xl border border-[#E5E0D8] p-4 shadow-2xs">
          <div className="flex items-center gap-3.5 mb-4">
            <div className="w-12 h-12 bg-[#FF9933] rounded-full flex items-center justify-center text-[#17202A] font-bold text-lg shadow-xs">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-[#17202A] text-base truncate">{userName}</h2>
              {user.email && (
                <p className="text-xs text-[#52606D] truncate">{user.email}</p>
              )}
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-[#138808] font-bold">📍 {user.district}</span>
                {user.id && (
                  <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-[#52606D] bg-[#F8F6F2] border-[#E5E0D8]">
                    ID: {user.id.slice(0, 8)}...
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-2 text-center border-t border-[#E5E0D8] pt-3">
            <div className="bg-[#F8F6F2] p-2 rounded-lg">
              <p className="text-base font-bold text-[#000080]">{userReports.length}</p>
              <p className="text-[11px] font-medium text-[#52606D]">My Reports</p>
            </div>
            <div className="bg-[#FFF1E3] p-2 rounded-lg">
              <p className="text-base font-bold text-[#D97706]">{userReports.reduce((sum, report) => sum + report.upvotes, 0)}</p>
              <p className="text-[11px] font-medium text-[#52606D]">Upvotes</p>
            </div>
            <div className="bg-[#EAF5E8] p-2 rounded-lg">
              <p className="text-base font-bold text-[#138808]">{userReports.filter(r => r.status === 'resolved').length}</p>
              <p className="text-[11px] font-medium text-[#52606D]">Resolved</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="settings" className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-[#E5E0D8]/60 p-1 rounded-xl">
            <TabsTrigger value="settings" className="text-xs font-bold data-[state=active]:bg-[#FF9933] data-[state=active]:text-[#17202A]">Settings</TabsTrigger>
            <TabsTrigger value="reports" className="text-xs font-bold data-[state=active]:bg-[#FF9933] data-[state=active]:text-[#17202A]">My Reports</TabsTrigger>
            <TabsTrigger value="tech" className="text-xs font-bold data-[state=active]:bg-[#FF9933] data-[state=active]:text-[#17202A]">Tech Stack</TabsTrigger>
          </TabsList>
          
          <TabsContent value="settings" className="space-y-4 mt-3">
            {/* Settings */}
            <div className="bg-white rounded-xl border border-[#E5E0D8] p-4 shadow-2xs">
              <h3 className="font-bold text-[#000080] text-sm mb-4 flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#000080]" />
                {t.settings}
              </h3>
              
              <div className="space-y-4">
                {/* Language Selection */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Languages className="w-4 h-4 text-[#000080]" />
                      <span className="text-sm font-medium text-[#17202A]">{t.language}</span>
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
                      <SelectTrigger className="w-auto bg-[#F8F6F2] border-[#E5E0D8] text-xs font-bold text-[#17202A]">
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
                    <div className="p-3 bg-[#FFF1E3] rounded-xl border border-[#FF9933]/30 space-y-2">
                      <label className="block text-xs font-bold text-[#17202A]">
                        Which language do you prefer?
                      </label>
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          placeholder="Enter your language"
                          value={customLangInput}
                          onChange={(e) => setCustomLangInput(e.target.value)}
                          className="h-8 text-xs bg-white border-[#E5E0D8]"
                        />
                        <Button 
                          size="sm" 
                          className="h-8 px-3 text-xs bg-[#FF9933] hover:bg-[#e88825] text-[#17202A] font-bold"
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

                <Separator className="bg-[#E5E0D8]" />

                {/* Online/Offline Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {user.isOnline ? (
                      <Wifi className="w-4 h-4 text-[#138808]" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-[#D92D20]" />
                    )}
                    <span className="text-sm font-medium text-[#17202A]">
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
            <div className="bg-white rounded-xl border border-[#E5E0D8] p-4 space-y-3 shadow-2xs">
              <h3 className="font-bold flex items-center gap-2 text-sm text-[#000080]">
                <ShieldCheck className="w-4 h-4 text-[#000080]" />
                Citizen Account
              </h3>

              <div className="bg-[#F8F6F2] rounded-xl p-3 space-y-2 text-xs border border-[#E5E0D8]">
                <div className="flex items-center justify-between">
                  <span className="text-[#52606D] flex items-center gap-1.5 font-medium">
                    <Mail className="w-3.5 h-3.5 text-[#000080]" /> Email
                  </span>
                  <span className="font-bold text-[#17202A] truncate max-w-[180px]">{user.email || 'Citizen Account'}</span>
                </div>
                {user.id && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#52606D] flex items-center gap-1.5 font-medium">
                      <Key className="w-3.5 h-3.5 text-[#000080]" /> Citizen ID
                    </span>
                    <span className="font-mono text-[11px] text-[#52606D] truncate max-w-[180px]" title={user.id}>
                      {user.id}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[#52606D] flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#138808]" /> Database Role
                  </span>
                  <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
                    user.role === 'admin' || user.role === 'authority' 
                      ? 'bg-[#EAF5E8] text-[#138808] border border-green-300' 
                      : 'bg-white text-[#52606D] border border-[#E5E0D8]'
                  }`}>
                    {user.role || 'citizen'}
                  </span>
                </div>
              </div>

              {/* Authority Admin Portal Button */}
              {onOpenAdmin && (
                <Button
                  variant="default"
                  className={`w-full flex items-center justify-center gap-2 h-9 text-xs font-bold shadow-xs ${
                    user.role === 'admin' || user.role === 'authority'
                      ? 'bg-[#FF9933] hover:bg-[#e88825] text-[#17202A]'
                      : 'bg-[#000080] hover:bg-[#000066] text-white'
                  }`}
                  onClick={onOpenAdmin}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {user.role === 'admin' || user.role === 'authority'
                    ? 'Authority Admin Dashboard' 
                    : 'Open Authority Admin Portal'}
                </Button>
              )}

              {onLogout && (
                <Button
                  variant="outline"
                  className="w-full text-[#D92D20] border-red-200 hover:bg-red-50 hover:text-[#D92D20] flex items-center justify-center gap-2 h-9 text-xs font-bold"
                  onClick={onLogout}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out of Swachh Nagar
                </Button>
              )}
            </div>
          </TabsContent>

          <TabsContent value="reports" className="space-y-4 mt-3">
            {/* My Reports */}
            <div className="bg-white rounded-xl border border-[#E5E0D8] p-4 shadow-2xs">
              <h3 className="font-bold text-[#000080] text-sm mb-3.5">{t.myReports}</h3>
              
              <div className="space-y-3">
                {userReports.map((report) => (
                  <motion.div
                    key={report.id}
                    className="border border-[#E5E0D8] rounded-xl p-3 bg-[#F8F6F2] hover:bg-white cursor-pointer transition-colors"
                    onClick={() => onReportSelect?.(report)}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex gap-3">
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[#E5E0D8] bg-white">
                        <ImageWithFallback
                          src={report.imageUrl}
                          alt={report.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-1">
                          <h4 className="text-xs font-bold text-[#17202A] truncate">{report.title}</h4>
                          <Badge className={`text-[10px] font-bold ${getStatusColor(report.status)}`}>
                            {getStatusText(report.status)}
                          </Badge>
                        </div>
                        
                        <p className="text-[11px] text-[#52606D] mb-1.5">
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
                                className="text-[11px] font-bold h-7 py-0 px-2 flex items-center gap-1 bg-white border-[#E5E0D8] text-[#138808]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadCertificate(report.id);
                                }}
                              >
                                <Download className="w-3 h-3" />
                                Download Certificate
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-[11px] font-bold h-7 py-0 px-2 flex items-center gap-1 bg-white border-[#E5E0D8] text-[#52606D]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReportAgain(report);
                                }}
                              >
                                <RotateCcw className="w-3 h-3" />
                                Report Again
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
                <div className="text-center py-8 text-[#52606D]">
                  <p className="text-xs font-medium">No complaints submitted by you yet</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 bg-[#FF9933] text-[#17202A] border-0 font-bold text-xs"
                    onClick={onReportAgain}
                  >
                    {t.report}
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="tech" className="mt-3">
            <TechShowcase language={user.language} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}