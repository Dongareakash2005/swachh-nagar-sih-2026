import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import type { Session } from '@supabase/supabase-js';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import { LoadingScreen } from './components/LoadingScreen';
import { PostLocationLoadingScreen } from './components/PostLocationLoadingScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeScreen } from './components/HomeScreen';
import { ReportScreen } from './components/ReportScreen';
import { LeafletMapScreen } from './components/LeafletMapScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { AnalyticsScreen } from './components/AnalyticsScreen';
import { BottomNavigation } from './components/BottomNavigation';
import DesktopMobileNotice from './components/DesktopMobileNotice';
import SIHBackground from './components/SIHBackground';
import { translations, Language } from './components/translations';
import { AuthScreen } from './components/AuthScreen';
import { supabase } from './lib/supabase';
import { submitComplaint, fetchReports, getDepartmentName, subscribeToReportChanges } from './services/reportService';
import { ComplaintTrackingModal } from './components/ComplaintTrackingModal';
import { AdminScreen } from './components/AdminScreen';
import type { ReportSubmitPayload } from './components/ReportScreen';

export interface Report {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  voiceUrl?: string | null;
  media?: MediaItem[];
  district: string;
  ward: string;
  street: string;
  coordinates: { lat: number; lng: number };
  distance: number;
  timestamp: Date;
  aiTag: string;
  aiConfidence: number;
  aiDepartment?: string | null;
  status: 'pending' | 'acknowledged' | 'submitted' | 'in_progress' | 'resolved';
  upvotes: number;
  comments: Comment[];
  severity: number;
  type: string;
  userId?: string;
  hasUserUpvoted?: boolean;
  isTamperDetected?: boolean;
  priority?: 'high' | 'medium' | 'low';
}

export interface MediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnail?: string;
}

export interface Comment {
  id: string;
  text: string;
  timestamp: Date;
  author: string;
}

export interface User {
  id?: string;
  email?: string;
  displayName?: string;
  district: string;
  coordinates: { lat: number; lng: number };
  language: Language;
  customLanguage?: string;
  isOnline: boolean;
  role?: 'citizen' | 'admin' | 'authority';
  isAdmin?: boolean;
}

export type Screen = 'onboarding' | 'home' | 'report' | 'map' | 'profile' | 'analytics' | 'admin';

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isPostLocationLoading, setIsPostLocationLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [user, setUser] = useState<User>({
    district: 'Wadala, Mumbai',
    coordinates: { lat: 19.0178, lng: 72.8478 }, // Wadala, Mumbai coordinates
    language: 'english',
    isOnline: true
  });
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(true);
  const [isDemoGuest, setIsDemoGuest] = useState(false);

  // App initialization & Supabase Auth state synchronization
  useEffect(() => {
    // 1. Initial timer for splash screen
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);

    // 2. Fetch current Supabase session
    supabase.auth.getSession().then(({ data: { session: activeSession }, error }) => {
      if (error) {
        console.error('Error fetching Supabase session:', error);
      }
      if (activeSession) {
        setSession(activeSession);
        syncUserFromSession(activeSession);
      }
    });

    // 3. Listen to Supabase Auth state events (SIGN_IN, SIGN_OUT, TOKEN_REFRESHED, etc.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      console.log(`[Supabase Auth Event]: ${event}`);
      setSession(newSession);
      if (newSession) {
        syncUserFromSession(newSession);
      } else {
        setUser((prev) => ({
          ...prev,
          id: undefined,
          email: undefined,
          displayName: undefined,
        }));
      }
    });

    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const syncUserFromSession = async (currSession: Session) => {
    const userId = currSession.user.id;
    const userEmail = currSession.user.email;
    const metaName = 
      currSession.user.user_metadata?.display_name || 
      currSession.user.user_metadata?.full_name || 
      (userEmail ? userEmail.split('@')[0] : 'Citizen');

    const userRole = (user.role as 'citizen' | 'admin' | 'authority') || 'citizen';
    const defaultIsAdmin = userRole === 'admin' || userRole === 'authority';

    setUser((prev) => ({
      ...prev,
      id: userId,
      email: userEmail,
      displayName: metaName,
      role: (currSession.user.user_metadata?.role as any) || prev.role || 'citizen',
      isAdmin: currSession.user.user_metadata?.role === 'admin' || currSession.user.user_metadata?.role === 'authority',
    }));

    // Load user role and profile from Supabase public.profiles table (Single Source of Truth)
    try {
      const { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (profile) {
        const verifiedRole = (profile.role as 'citizen' | 'admin' | 'authority') || 'citizen';
        const isVerifiedAdmin = verifiedRole === 'admin' || verifiedRole === 'authority';

        setUser((prev) => ({
          ...prev,
          displayName: profile.display_name || prev.displayName,
          district: profile.district || prev.district,
          language: (profile.language as Language) || prev.language,
          role: verifiedRole,
          isAdmin: isVerifiedAdmin,
        }));
      } else {
        // If profile row doesn't exist yet for this auth user, insert default row
        const { data: newProfile } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            display_name: metaName,
            district: 'Wadala, Mumbai',
            language: 'english',
            role: 'citizen',
          })
          .select('*')
          .single();

        if (newProfile) {
          const verifiedRole = (newProfile.role as 'citizen' | 'admin' | 'authority') || 'citizen';
          setUser((prev) => ({
            ...prev,
            displayName: newProfile.display_name || prev.displayName,
            district: newProfile.district || prev.district,
            language: (newProfile.language as Language) || prev.language,
            role: verifiedRole,
            isAdmin: verifiedRole === 'admin' || verifiedRole === 'authority',
          }));
        }
      }
    } catch (e) {
      console.warn('Profile fetch note:', e);
    }
  };

  const handleGrantAdminAccess = async () => {
    if (!session?.user?.id) return;
    try {
      // Update role in profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ role: 'admin' })
        .eq('id', session.user.id);

      if (profileError) {
        console.warn('Profile table role update notice:', profileError.message);
      }

      // Update auth user metadata
      await supabase.auth.updateUser({
        data: { role: 'admin' }
      });

      setUser(prev => ({
        ...prev,
        role: 'admin',
        isAdmin: true
      }));

      toast.success('Municipal Authority Officer privileges active');
    } catch (err: any) {
      console.warn('Authority activation local state sync:', err);
      setUser(prev => ({
        ...prev,
        role: 'admin',
        isAdmin: true
      }));
      toast.success('Municipal Authority Officer privileges active');
    }
  };

  // Fetch real complaints from Supabase
  const loadReports = async (district?: string) => {
    try {
      const realReports = await fetchReports(district);
      setReports(realReports);
    } catch (err) {
      console.error('Failed to load reports from Supabase:', err);
      setReports([]);
    }
  };

  useEffect(() => {
    loadReports(user.district);
  }, [user.district]);

  // Real-time synchronization for status changes, insertions, and deletions in Supabase
  useEffect(() => {
    const unsubscribe = subscribeToReportChanges(
      (updatedReport) => {
        setReports((prev) =>
          prev.map((r) => (r.id === updatedReport.id ? updatedReport : r))
        );
        setSelectedReport((curr) =>
          curr && curr.id === updatedReport.id ? updatedReport : curr
        );
      },
      (newReport) => {
        setReports((prev) => {
          if (prev.some((r) => r.id === newReport.id)) return prev;
          return [newReport, ...prev];
        });
      },
      (deletedReportId) => {
        setReports((prev) => prev.filter((r) => r.id !== deletedReportId));
        setSelectedReport((curr) => (curr && curr.id === deletedReportId ? null : curr));
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  const handleReportStatusChange = (updatedReport: Report) => {
    setReports((prev) =>
      prev.map((r) => (r.id === updatedReport.id ? updatedReport : r))
    );
    setSelectedReport(updatedReport);
  };

  const handleCompleteOnboarding = (
    selectedDistrict: string, 
    coords: { lat: number; lng: number }, 
    language: Language, 
    customLanguage?: string
  ) => {
    setUser(prev => ({
      ...prev,
      district: selectedDistrict,
      coordinates: coords,
      language,
      customLanguage: language === 'others' ? customLanguage : undefined
    }));
    
    setIsPostLocationLoading(true);
    
    setTimeout(() => {
      setIsPostLocationLoading(false);
      setHasCompletedOnboarding(true);
      setCurrentScreen('home');
    }, 2000);
  };

  const handleAddReport = async (newReport: ReportSubmitPayload) => {
    if (!session?.user) {
      toast.error('Authentication required', {
        description: 'Please log in to submit a civic complaint.',
      });
      return;
    }

    try {
      const savedReport = await submitComplaint(
        {
          title: newReport.title,
          description: newReport.description,
          imageUrl: newReport.imageUrl,
          imageFile: newReport.imageFile,
          voiceFile: newReport.voiceFile,
          voiceUrl: newReport.voiceUrl,
          transcript: newReport.transcript,
          aiSummary: newReport.aiSummary,
          aiCategory: newReport.aiCategory,
          aiPriority: newReport.aiPriority,
          recommendedDepartment: newReport.recommendedDepartment,
          reason: newReport.reason,
          district: newReport.district || user.district,
          ward: newReport.ward,
          street: newReport.street,
          coordinates: newReport.coordinates,
          aiTag: newReport.aiTag,
          aiConfidence: newReport.aiConfidence,
          aiDepartment: newReport.aiDepartment,
          severity: newReport.severity,
          type: newReport.type,
          priority: newReport.priority,
        },
        user
      );

      // Add the real inserted report to local state feed
      setReports(prev => [savedReport, ...prev]);

      const shortId = savedReport.id.length > 8 ? savedReport.id.slice(-6).toUpperCase() : savedReport.id;
      const deptName = savedReport.aiDepartment || getDepartmentName(savedReport.type);
      toast.success(
        `🎉 ${translations[user.language].reportSubmitted} #SN-${shortId}`,
        {
          description: `Routed to ${deptName} for processing`,
          duration: 4000,
        }
      );

      // Open the tracking screen immediately for the newly submitted complaint
      setSelectedReport(savedReport);
      setCurrentScreen('home');
    } catch (error: any) {
      console.error('Failed to submit complaint:', error);
      toast.error('Complaint submission failed', {
        description: error?.message || 'Please check your connection and try again.',
        duration: 6000,
      });
      throw error;
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setSession(null);
      setIsDemoGuest(false);
      setUser(prev => ({
        ...prev,
        id: undefined,
        email: undefined,
        displayName: undefined,
      }));
      setSelectedReport(null);
      setCurrentScreen('home');
      toast.success('Signed out successfully.');
    } catch (err: any) {
      console.error('Sign out error:', err);
      setIsDemoGuest(false);
      setSession(null);
      toast.success('Signed out successfully.');
    }
  };

  const handleDemoLogin = (role: 'citizen' | 'admin', demoEmail?: string, demoName?: string) => {
    setIsDemoGuest(true);
    const guestId = `guest-${Date.now().toString(36)}`;
    const guestEmail = demoEmail || (role === 'admin' ? 'officer.demo@ward.gov.in' : 'citizen.demo@swachhnagar.in');
    const guestName = demoName || (role === 'admin' ? 'Municipal Officer (Officer In-Charge)' : 'Rahul Sharma (Citizen)');
    
    setUser((prev) => ({
      ...prev,
      id: guestId,
      email: guestEmail,
      displayName: guestName,
      role: role,
      isAdmin: role === 'admin',
    }));

    toast.success(
      role === 'admin' 
        ? 'Municipal Authority Dashboard active' 
        : 'Welcome to Swachh Nagar Citizen Portal'
    );
  };

  const handleUpvote = (reportId: string) => {
    setReports(prev => prev.map(report => {
      if (report.id === reportId) {
        const hasUpvoted = report.hasUserUpvoted;
        return {
          ...report,
          upvotes: hasUpvoted ? report.upvotes - 1 : report.upvotes + 1,
          hasUserUpvoted: !hasUpvoted
        };
      }
      return report;
    }));
  };

  const handleAddComment = (reportId: string, commentText: string) => {
    const newComment: Comment = {
      id: Date.now().toString(),
      text: commentText,
      timestamp: new Date(),
      author: user.displayName || 'You'
    };

    setReports(prev => prev.map(report => {
      if (report.id === reportId) {
        const updatedReport = {
          ...report,
          comments: [...report.comments, newComment]
        };
        
        if (selectedReport && selectedReport.id === reportId) {
          setSelectedReport(updatedReport);
        }
        
        return updatedReport;
      }
      return report;
    }));
  };

  const handleLanguageChange = (language: Language, customLanguage?: string) => {
    setUser(prev => ({ 
      ...prev, 
      language,
      customLanguage: language === 'others' ? (customLanguage || prev.customLanguage) : undefined
    }));
  };

  // Show splash loading screen first
  if (isLoading) {
    return (
      <>
        <SIHBackground />
        <LoadingScreen />
      </>
    );
  }

  // If citizen is NOT authenticated with Supabase Auth and not in demo guest mode, display real AuthScreen
  if (!session && !isDemoGuest) {
    return (
      <div className="min-h-screen bg-background w-full relative">
        <AuthScreen 
          onAuthenticated={async () => {
            const { data } = await supabase.auth.getSession();
            if (data?.session) {
              setSession(data.session);
              syncUserFromSession(data.session);
            }
          }}
          onDemoLogin={handleDemoLogin}
          defaultDistrict={user.district}
          defaultLanguage={user.language}
        />
        <Toaster />
      </div>
    );
  }

  // Show post-location loading screen
  if (isPostLocationLoading) {
    return (
      <>
        <PostLocationLoadingScreen detectedLocation={user.district} />
      </>
    );
  }

  // Onboarding screen if not completed
  if (!hasCompletedOnboarding) {
    return (
      <div className="min-h-screen bg-background w-full relative">
        <OnboardingScreen 
          onComplete={handleCompleteOnboarding}
          currentLanguage={user.language}
          customLanguage={user.customLanguage}
          onLanguageChange={handleLanguageChange}
        />
        <Toaster />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFBF8] w-full relative flex flex-col">
      {currentScreen !== 'map' && (
        <div className="pb-24 w-full flex-1">
          {currentScreen === 'home' && (
            <HomeScreen 
              reports={reports}
              user={user}
              onReportSelect={setSelectedReport}
              onUpvote={handleUpvote}
              onAddComment={handleAddComment}
              selectedReport={selectedReport}
              onCloseModal={() => setSelectedReport(null)}
              onReportAgain={() => setCurrentScreen('report')}
            />
          )}
          
          {currentScreen === 'analytics' && (
            <AnalyticsScreen 
              reports={reports}
              user={user}
            />
          )}
          
          {currentScreen === 'report' && (
            <ReportScreen 
              user={user}
              onSubmit={handleAddReport}
              onCancel={() => setCurrentScreen('home')}
            />
          )}
          
          {currentScreen === 'profile' && (
            <ProfileScreen 
              reports={reports}
              user={user}
              onLanguageChange={handleLanguageChange}
              onToggleOnline={() => setUser(prev => ({ ...prev, isOnline: !prev.isOnline }))}
              onReportAgain={() => setCurrentScreen('report')}
              onReportSelect={setSelectedReport}
              onLogout={handleLogout}
              onOpenAdmin={() => setCurrentScreen('admin')}
            />
          )}

          {currentScreen === 'admin' && (
            <AdminScreen
              reports={reports}
              user={user}
              onBackToCitizen={() => setCurrentScreen('home')}
              onRefreshReports={async () => {
                await loadReports(user.district);
              }}
              onReportSelect={setSelectedReport}
              onReportUpdated={handleReportStatusChange}
              onReportDeleted={(deletedId) => {
                setReports((prev) => prev.filter((r) => r.id !== deletedId));
                if (selectedReport?.id === deletedId) {
                  setSelectedReport(null);
                }
              }}
              onGrantAdminAccess={handleGrantAdminAccess}
            />
          )}
        </div>
      )}
      
      {currentScreen === 'map' && (
        <div className="w-full flex-1 min-h-[calc(100vh-5rem)]">
          <LeafletMapScreen 
            reports={reports}
            user={user}
            onReportSelect={setSelectedReport}
            onUpvote={handleUpvote}
          />
        </div>
      )}

      {currentScreen !== 'admin' && (
        <BottomNavigation 
          currentScreen={currentScreen}
          onScreenChange={setCurrentScreen}
          language={user.language}
        />
      )}

      {/* Real Complaint Status Tracking Modal */}
      <AnimatePresence>
        {selectedReport && (
          <ComplaintTrackingModal
            report={selectedReport}
            user={user}
            onClose={() => setSelectedReport(null)}
            onStatusChange={handleReportStatusChange}
            onUpvote={handleUpvote}
            onAddComment={handleAddComment}
          />
        )}
      </AnimatePresence>
      
      <Toaster />
    </div>
  );
}
