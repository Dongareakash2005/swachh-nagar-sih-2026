import React, { useState, useEffect } from 'react';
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
import { submitComplaint, fetchReports, getDepartmentName } from './services/reportService';
import type { ReportSubmitPayload } from './components/ReportScreen';

export interface Report {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  media?: MediaItem[];
  district: string;
  ward: string;
  street: string;
  coordinates: { lat: number; lng: number };
  distance: number;
  timestamp: Date;
  aiTag: string;
  aiConfidence: number;
  status: 'pending' | 'acknowledged' | 'submitted' | 'resolved';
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
  district: string;
  coordinates: { lat: number; lng: number };
  language: Language;
  customLanguage?: string;
  isOnline: boolean;
}

export type Screen = 'onboarding' | 'home' | 'report' | 'map' | 'profile' | 'analytics';

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isPostLocationLoading, setIsPostLocationLoading] = useState(false);
  const [currentScreen, setCurrentScreen] = useState<Screen>('onboarding');
  const [user, setUser] = useState<User>({
    district: 'Siliguri',
    coordinates: { lat: 26.7271, lng: 88.3953 }, // Siliguri coordinates
    language: 'english',
    isOnline: true
  });
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  // App initialization loading
  useEffect(() => {
    const initializeApp = () => {
      setTimeout(() => {
        setIsLoading(false);
      }, 3000); // 3 second loading screen
    };

    initializeApp();
  }, []);

  // Fetch real complaints from Supabase
  const loadReports = async (district?: string) => {
    try {
      const realReports = await fetchReports(district);
      setReports(realReports);
    } catch (err) {
      console.error('Failed to load reports from Supabase:', err);
      // Empty array on error or zero rows, never populate fake reports
      setReports([]);
    }
  };

  useEffect(() => {
    loadReports(user.district);
  }, [user.district]);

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
    
    // Show post-location loading screen
    setIsPostLocationLoading(true);
    
    // Simulate setup time after location detection
    setTimeout(() => {
      setIsPostLocationLoading(false);
      setHasCompletedOnboarding(true);
      setCurrentScreen('home');
    }, 3000); // 3 second post-location loading
  };

  const handleAddReport = async (newReport: ReportSubmitPayload) => {
    try {
      const savedReport = await submitComplaint(
        {
          title: newReport.title,
          description: newReport.description,
          imageUrl: newReport.imageUrl,
          imageFile: newReport.imageFile,
          district: newReport.district || user.district,
          ward: newReport.ward,
          street: newReport.street,
          coordinates: newReport.coordinates,
          aiTag: newReport.aiTag,
          aiConfidence: newReport.aiConfidence,
          severity: newReport.severity,
          type: newReport.type,
          priority: newReport.priority,
        },
        user
      );

      // Add the real inserted report to local state feed
      setReports(prev => [savedReport, ...prev]);

      const shortId = savedReport.id.length > 8 ? savedReport.id.slice(-4) : savedReport.id;
      toast.success(
        `🎉 ${translations[user.language].reportSubmitted} #${shortId}`,
        {
          description: `Routed to ${getDepartmentName(savedReport.type)} for processing`,
          duration: 4000,
        }
      );

      setCurrentScreen('home');
    } catch (error: any) {
      console.error('Failed to submit complaint:', error);
      toast.error('Complaint submission failed', {
        description: error?.message || 'Please check your connection and try again.',
        duration: 6000,
      });
      // Re-throw so caller knows submission did not succeed
      throw error;
    }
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
      author: 'You'
    };

    setReports(prev => prev.map(report => {
      if (report.id === reportId) {
        const updatedReport = {
          ...report,
          comments: [...report.comments, newComment]
        };
        
        // Update selectedReport if it's the same report being commented on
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

  const t = translations[user.language];

  // Show loading screen first
  if (isLoading) {
    return (
      <>
        <SIHBackground />
        <LoadingScreen />
      </>
    );
  }

  // Show post-location loading screen
  if (isPostLocationLoading) {
    return (
      <>
        <SIHBackground />
        <PostLocationLoadingScreen detectedLocation={user.district} />
      </>
    );
  }

  if (!hasCompletedOnboarding) {
    return (
      <>
        <SIHBackground />
        <div className="min-h-screen bg-background w-full mx-auto relative mobile-container">
          <OnboardingScreen 
            onComplete={handleCompleteOnboarding}
            currentLanguage={user.language}
            customLanguage={user.customLanguage}
            onLanguageChange={handleLanguageChange}
          />
          <Toaster />
        </div>
      </>
    );
  }

  return (
    <>
      <SIHBackground />
      <div className="min-h-screen bg-background w-full mx-auto relative mobile-container">
        <DesktopMobileNotice />
        {currentScreen !== 'map' && (
          // Other screens with bottom padding for navigation
          <div className="pb-20">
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
                reports={reports.filter(r => r.userId === 'current-user')}
                user={user}
                onLanguageChange={handleLanguageChange}
                onToggleOnline={() => setUser(prev => ({ ...prev, isOnline: !prev.isOnline }))}
                onReportAgain={() => setCurrentScreen('report')}
              />
            )}
          </div>
        )}
        
        {currentScreen === 'map' && (
          // Map screen handles its own layout
          <LeafletMapScreen 
            reports={reports}
            user={user}
            onReportSelect={setSelectedReport}
            onUpvote={handleUpvote}
          />
        )}

        <BottomNavigation 
          currentScreen={currentScreen}
          onScreenChange={setCurrentScreen}
          language={user.language}
        />
        
        <Toaster />
      </div>
    </>
  );
}