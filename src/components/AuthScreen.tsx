import React, { useState, useRef, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Loader2, 
  ShieldCheck, 
  Mail, 
  Lock, 
  User as UserIcon, 
  CheckCircle2, 
  Building2, 
  Sparkles,
  Users,
  Send,
  RefreshCw,
  Info,
  ArrowRight,
  Sparkle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SIHBackground from './SIHBackground';

interface AuthScreenProps {
  onAuthenticated: () => void;
  onDemoLogin?: (role: AuthRole, email?: string, name?: string) => void;
  defaultDistrict?: string;
  defaultLanguage?: string;
}

export type AuthRole = 'citizen' | 'admin';

export function AuthScreen({ 
  onAuthenticated, 
  onDemoLogin,
  defaultDistrict = 'Wadala, Mumbai', 
  defaultLanguage = 'english' 
}: AuthScreenProps) {
  const [authRole, setAuthRole] = useState<AuthRole>('citizen');
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailNotConfirmed, setEmailNotConfirmed] = useState(false);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string>('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isCitizen = authRole === 'citizen';

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startCooldownTimer = (seconds: number) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setResendCooldown(seconds);
    timerRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const formatAuthError = (err: any): string => {
    if (!err) return 'Authentication failed. Please try again.';
    const msg = (err.message || String(err)).toLowerCase();
    
    if (msg.includes('user already registered') || msg.includes('already registered')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (msg.includes('email not confirmed') || msg.includes('not confirmed')) {
      return 'Your email has not been verified yet. Please check your inbox or click "Resend Confirmation Email" below.';
    }
    if (msg.includes('password should be at least') || msg.includes('weak password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (msg.includes('security purposes') || msg.includes('only request this after')) {
      const match = (err.message || String(err)).match(/after\s+(\d+)\s+seconds?/i) || (err.message || String(err)).match(/(\d+)\s+seconds?/i);
      const secs = match ? match[1] : 'a few';
      return `For security, please wait ${secs}s before requesting another confirmation link.`;
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Too many attempts. Please wait a moment before trying again.';
    }
    if (msg.includes('failed to fetch') || msg.includes('network error')) {
      return 'Network connection failed. Please check your internet connectivity.';
    }
    return err.message || 'Authentication failed. Please check your details.';
  };

  const handleResendConfirmation = async (targetEmail?: string) => {
    const emailToUse = targetEmail || unconfirmedEmail || email.trim();
    if (!emailToUse) {
      toast.error('Please enter your email address to resend confirmation.');
      return;
    }

    if (resendCooldown > 0) {
      toast.info(`Please wait ${resendCooldown} seconds before requesting another email.`);
      return;
    }

    setResendingEmail(true);
    try {
      const redirectUrl = typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: emailToUse,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) throw error;

      toast.success(`Verification link sent to ${emailToUse}! Please check your inbox & spam folder.`);
      startCooldownTimer(60);
    } catch (err: any) {
      const rawMsg = err.message || String(err);
      console.warn('Resend confirmation feedback:', rawMsg);
      const match = rawMsg.match(/after\s+(\d+)\s+seconds?/i) || rawMsg.match(/(\d+)\s+seconds?/i);
      if (match && match[1]) {
        const secs = parseInt(match[1], 10);
        startCooldownTimer(secs);
        toast.info(`For security purposes, please wait ${secs}s before requesting another link.`);
      } else {
        toast.error(formatAuthError(err));
      }
    } finally {
      setResendingEmail(false);
    }
  };

  const handleCheckVerification = async () => {
    const emailToUse = unconfirmedEmail || email.trim();
    const pwdToUse = password;

    if (!emailToUse) {
      toast.error('Please provide your email address.');
      return;
    }

    setCheckingVerification(true);
    try {
      if (pwdToUse) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailToUse,
          password: pwdToUse,
        });

        if (error) {
          const errMsg = (error.message || '').toLowerCase();
          if (errMsg.includes('email not confirmed') || errMsg.includes('not confirmed')) {
            toast.info('Email is not verified yet. Please check your inbox and click the confirmation link.');
            return;
          }
          throw error;
        }

        if (data.session) {
          toast.success('Email verified successfully! Welcome back.');
          onAuthenticated();
          return;
        }
      } else {
        // Check current session
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
          toast.success('Session verified!');
          onAuthenticated();
        } else {
          toast.info('Please enter your password above and click Sign In after confirming your email.');
        }
      }
    } catch (err: any) {
      toast.error(formatAuthError(err));
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setEmailNotConfirmed(false);

    const trimmedEmail = email.trim();
    const trimmedPassword = password;

    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      toast.error('Please enter your email address.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      toast.error('Please enter a valid email address.');
      return;
    }

    if (!trimmedPassword) {
      setErrorMessage('Please enter your password.');
      toast.error('Please enter your password.');
      return;
    }

    if (trimmedPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const redirectUrl = typeof window !== 'undefined' ? window.location.origin : undefined;

      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: trimmedPassword,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              display_name: displayName.trim() || trimmedEmail.split('@')[0],
              district: defaultDistrict,
              language: defaultLanguage,
              role: authRole,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          toast.success(
            authRole === 'admin' 
              ? 'Authority account registered successfully!' 
              : 'Citizen account registered successfully!'
          );
          onAuthenticated();
        } else if (data.user) {
          // Check if the user already existed
          if (data.user.identities && data.user.identities.length === 0) {
            setErrorMessage('An account with this email already exists. Please sign in.');
            toast.error('An account with this email already exists. Please sign in.');
            setIsRegister(false);
          } else {
            // Email confirmation is required by Supabase project settings
            setEmailNotConfirmed(true);
            setUnconfirmedEmail(trimmedEmail);
            startCooldownTimer(60);
            toast.info('Account created! A confirmation email has been sent to your address.');
            setIsRegister(false);
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: trimmedPassword,
        });

        if (error) {
          const errMsg = (error.message || '').toLowerCase();
          if (errMsg.includes('email not confirmed') || errMsg.includes('not confirmed')) {
            setEmailNotConfirmed(true);
            setUnconfirmedEmail(trimmedEmail);
            toast.info('Email confirmation required. Please check your inbox or resend verification.');
            return;
          }
          throw error;
        }

        if (data.session) {
          toast.success(
            authRole === 'admin'
              ? 'Welcome Municipal Authority Officer!'
              : 'Welcome back, Citizen!'
          );
          onAuthenticated();
        }
      }
    } catch (err: any) {
      console.warn('Supabase Auth warning/error:', err);
      const friendlyMsg = formatAuthError(err);
      setErrorMessage(friendlyMsg);
      toast.error(friendlyMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SIHBackground />
      <div 
        className={`min-h-screen flex items-center justify-center p-4 sm:p-6 w-full transition-colors duration-300 ${
          isCitizen 
            ? 'bg-[#EAF5E8]' 
            : 'bg-[#FFF1E3]'
        }`}
      >
        <motion.div 
          key={authRole}
          className={`w-full max-w-md sm:max-w-lg rounded-2xl shadow-xl overflow-hidden border transition-all duration-300 ${
            isCitizen 
              ? 'bg-[#F4F9F2] border-[#138808]/30 shadow-[#138808]/10' 
              : 'bg-[#FFF8F0] border-[#FF9933]/35 shadow-[#FF9933]/10'
          }`}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
        >
          {/* Header Banner - Navy Blue with role-specific accent stripe */}
          <div className={`bg-[#000080] text-white p-4 text-center relative border-b-4 ${
            isCitizen ? 'border-b-[#138808]' : 'border-b-[#FF9933]'
          }`}>
            <div className="w-32 mx-auto mb-2 p-1.5 bg-[#EAF0FA] rounded-xl shadow-xs border border-[#000080]/20">
              <img 
                src="/logo.svg" 
                alt="CleanCity Logo" 
                className="w-full h-auto object-contain"
              />
            </div>
            
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center justify-center gap-1.5">
              <span>CleanCity</span>
            </h1>
            
            <p className="text-[11px] text-[#EAF0FA] mt-0.5 font-medium tracking-wide">
              Smart India Hackathon • National Civic Portal
            </p>

            {/* Role Switcher Pill Bar */}
            <div className="mt-3.5 flex items-center bg-[#071329] p-1 rounded-xl border border-white/15">
              <button
                type="button"
                id="role-citizen-tab"
                onClick={() => {
                  setAuthRole('citizen');
                  setErrorMessage(null);
                  setEmailNotConfirmed(false);
                }}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  isCitizen
                    ? 'bg-[#138808] text-white shadow-md'
                    : 'text-[#EAF5E8]/80 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Citizen Portal</span>
              </button>

              <button
                type="button"
                id="role-admin-tab"
                onClick={() => {
                  setAuthRole('admin');
                  setErrorMessage(null);
                  setEmailNotConfirmed(false);
                }}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  !isCitizen
                    ? 'bg-[#FF9933] text-[#000080] shadow-md'
                    : 'text-[#FFF1E3]/80 hover:text-white hover:bg-white/5'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Portal</span>
              </button>
            </div>
          </div>

          {/* Mode Switcher Tabs (Sign In / Register) */}
          <div className={`flex border-b ${
            isCitizen 
              ? 'border-[#138808]/20 bg-[#EAF5E8]/70' 
              : 'border-[#FF9933]/20 bg-[#FFF1E3]/70'
          }`}>
            <button
              type="button"
              id="auth-mode-signin"
              onClick={() => {
                setIsRegister(false);
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 text-xs font-bold tracking-wide uppercase transition-all ${
                !isRegister 
                  ? isCitizen
                    ? 'text-[#000080] border-b-2 border-[#138808] bg-[#F4F9F2]'
                    : 'text-[#000080] border-b-2 border-[#FF9933] bg-[#FFF8F0]'
                  : 'text-[#52606D] hover:text-[#000080]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              id="auth-mode-register"
              onClick={() => {
                setIsRegister(true);
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 text-xs font-bold tracking-wide uppercase transition-all ${
                isRegister 
                  ? isCitizen
                    ? 'text-[#000080] border-b-2 border-[#138808] bg-[#F4F9F2]'
                    : 'text-[#000080] border-b-2 border-[#FF9933] bg-[#FFF8F0]'
                  : 'text-[#52606D] hover:text-[#000080]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Form Body with role-tinted background */}
          <div className="p-5 space-y-4">
            <div className="text-left">
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  isCitizen
                    ? 'bg-[#EAF5E8] text-[#0B6B06] border border-[#138808]/30'
                    : 'bg-[#FFF1E3] text-[#D97706] border border-[#FF9933]/35'
                }`}>
                  {isCitizen ? (
                    <>
                      <Users className="w-3 h-3 text-[#138808]" />
                      <span>Citizen Verification</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3 h-3 text-[#D97706]" />
                      <span>Authority Officer</span>
                    </>
                  )}
                </span>
              </div>

              <h2 className="text-base font-bold text-[#000080] mt-1.5">
                {isCitizen 
                  ? (isRegister ? 'Register as Citizen' : 'Citizen Sign In')
                  : (isRegister ? 'Register Municipal Officer' : 'Municipal Authority Login')
                }
              </h2>
              
              <p className="text-xs text-[#52606D] mt-0.5">
                {isCitizen
                  ? (isRegister 
                      ? 'Submit grievances with location, image, voice note and track resolution.' 
                      : 'Access your submitted civic reports, upvote local issues and track PWD/WMD progress.')
                  : (isRegister
                      ? 'Create verified credentials to review, update status, and manage district complaints.'
                      : 'Sign in to access authority moderation console, SLA tracker, and issue status dispatch.')
                }
              </p>
            </div>

            {/* Email Not Confirmed Dedicated Notice Banner */}
            <AnimatePresence>
              {emailNotConfirmed && (
                <motion.div 
                  className="bg-[#FFFBEB] border-2 border-[#F59E0B] rounded-xl p-4 space-y-3 text-xs text-[#92400E] shadow-sm"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 bg-[#FEF3C7] rounded-lg border border-[#F59E0B]/30 text-[#D97706] shrink-0 mt-0.5">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-sm text-[#78350F] flex items-center justify-between">
                        <span>Email Confirmation Required</span>
                      </div>
                      <p className="mt-1 text-[#92400E] leading-relaxed">
                        A verification link was sent to <span className="font-bold underline text-[#78350F]">{unconfirmedEmail || email || 'your email'}</span>. Please check your inbox (and spam folder) and click the link to activate your account.
                      </p>
                    </div>
                  </div>

                  <div className="pt-1 flex flex-col gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleResendConfirmation()}
                        disabled={resendingEmail || resendCooldown > 0}
                        className="w-full h-8 text-xs font-bold bg-[#D97706] hover:bg-[#B45309] text-white flex items-center justify-center gap-1.5 rounded-lg shadow-xs disabled:opacity-60"
                      >
                        {resendingEmail ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Sending Link...</span>
                          </>
                        ) : resendCooldown > 0 ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Resend ({resendCooldown}s)</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Resend Verification</span>
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleCheckVerification}
                        disabled={checkingVerification}
                        className="w-full h-8 text-xs font-bold border-[#D97706]/40 text-[#78350F] hover:bg-[#FEF3C7] flex items-center justify-center gap-1.5 rounded-lg"
                      >
                        {checkingVerification ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#78350F]" />
                            <span>Checking...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#138808]" />
                            <span>I've Confirmed, Sign In</span>
                          </>
                        )}
                      </Button>
                    </div>

                    {/* Quick Demo Mode bypass if email server is slow or offline */}
                    {onDemoLogin && (
                      <div className="pt-1 border-t border-[#F59E0B]/20 flex items-center justify-between">
                        <span className="text-[10px] text-[#A16207]">Waiting for email?</span>
                        <button
                          type="button"
                          onClick={() => onDemoLogin(authRole, unconfirmedEmail || email, displayName)}
                          className="text-[11px] font-bold text-[#000080] hover:underline flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3 text-[#FF9933]" />
                          <span>Explore in Demo Mode &rarr;</span>
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* General Error Message Box (if not already email unconfirmed) */}
            {errorMessage && !emailNotConfirmed && (
              <motion.div 
                className="bg-[#FEE2E2] border border-[#EF4444]/40 rounded-xl p-3 flex items-start gap-2 text-xs text-[#991B1B]"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                <div className="flex-1 font-semibold">{errorMessage}</div>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              {/* Optional Display Name on Register */}
              {isRegister && (
                <div className="flex flex-col gap-1">
                  <Label htmlFor="auth-name" className="text-xs font-bold text-[#000080]">
                    {isCitizen ? 'Full Name' : 'Officer Name / Designation'}
                  </Label>
                  <div className="relative flex items-center w-full">
                    <UserIcon className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none shrink-0 z-10 ${
                      isCitizen ? 'text-[#138808]' : 'text-[#D97706]'
                    }`} />
                    <Input
                      id="auth-name"
                      type="text"
                      placeholder={isCitizen ? "e.g. Rahul Sharma" : "e.g. Inspector R. Deshmukh"}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className={`w-full pl-10 pr-3 h-10 text-sm font-medium rounded-lg text-[#17202A] placeholder:text-[#52606D]/70 border transition-all ${
                        isCitizen
                          ? 'bg-[#EAF5E8]/80 border-[#138808]/30 focus-visible:ring-2 focus-visible:ring-[#138808]/40 focus-visible:border-[#138808]'
                          : 'bg-[#FFF1E3]/80 border-[#FF9933]/40 focus-visible:ring-2 focus-visible:ring-[#FF9933]/40 focus-visible:border-[#FF9933]'
                      }`}
                      autoComplete="name"
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div className="flex flex-col gap-1">
                <Label htmlFor="auth-email" className="text-xs font-bold text-[#000080]">
                  {isCitizen ? 'Email Address' : 'Official / Department Email'} <span className="text-red-500">*</span>
                </Label>
                <div className="relative flex items-center w-full">
                  <Mail className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none shrink-0 z-10 ${
                    isCitizen ? 'text-[#138808]' : 'text-[#D97706]'
                  }`} />
                  <Input
                    id="auth-email"
                    type="email"
                    placeholder={isCitizen ? "citizen@example.com" : "officer@ward.gov.in"}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailNotConfirmed) setEmailNotConfirmed(false);
                    }}
                    className={`w-full pl-10 pr-3 h-10 text-sm font-medium rounded-lg text-[#17202A] placeholder:text-[#52606D]/70 border transition-all ${
                      isCitizen
                        ? 'bg-[#EAF5E8]/80 border-[#138808]/30 focus-visible:ring-2 focus-visible:ring-[#138808]/40 focus-visible:border-[#138808]'
                        : 'bg-[#FFF1E3]/80 border-[#FF9933]/40 focus-visible:ring-2 focus-visible:ring-[#FF9933]/40 focus-visible:border-[#FF9933]'
                    }`}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-password" className="text-xs font-bold text-[#000080]">
                    Password <span className="text-red-500">*</span>
                  </Label>
                  {isRegister && (
                    <span className="text-[11px] text-[#52606D] font-medium">Min. 6 characters</span>
                  )}
                </div>
                <div className="relative flex items-center w-full">
                  <Lock className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none shrink-0 z-10 ${
                    isCitizen ? 'text-[#138808]' : 'text-[#D97706]'
                  }`} />
                  <Input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full pl-10 pr-10 h-10 text-sm font-medium rounded-lg text-[#17202A] placeholder:text-[#52606D]/70 border transition-all ${
                      isCitizen
                        ? 'bg-[#EAF5E8]/80 border-[#138808]/30 focus-visible:ring-2 focus-visible:ring-[#138808]/40 focus-visible:border-[#138808]'
                        : 'bg-[#FFF1E3]/80 border-[#FF9933]/40 focus-visible:ring-2 focus-visible:ring-[#FF9933]/40 focus-visible:border-[#FF9933]'
                    }`}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52606D] hover:text-[#000080] rounded-md focus:outline-none z-10"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button - Citizen (Green) or Admin (Saffron) */}
              <Button
                type="submit"
                id="auth-submit-btn"
                disabled={loading}
                className={`w-full h-11 font-bold text-sm mt-1.5 flex items-center justify-center gap-2 rounded-xl shadow-md transition-all ${
                  isCitizen
                    ? 'bg-[#138808] hover:bg-[#0B6B06] text-white active:scale-[0.99]'
                    : 'bg-[#FF9933] hover:bg-[#D97706] text-[#000080] active:scale-[0.99]'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {loading ? (
                  <>
                    <Loader2 className={`w-4 h-4 animate-spin ${isCitizen ? 'text-white' : 'text-[#000080]'}`} />
                    <span>{isRegister ? 'Creating Account...' : 'Authenticating...'}</span>
                  </>
                ) : (
                  <span>
                    {isRegister 
                      ? (isCitizen ? 'Create Citizen Account' : 'Register Authority Account')
                      : (isCitizen ? 'Sign In to Citizen Portal' : 'Login to Admin Dashboard')
                    }
                  </span>
                )}
              </Button>
            </form>

            {/* Toggle Helper & Security Assurance */}
            <div className="pt-1 text-center space-y-2">
              <button
                type="button"
                id="auth-switch-mode"
                onClick={() => {
                  setIsRegister((prev) => !prev);
                  setErrorMessage(null);
                  setEmailNotConfirmed(false);
                }}
                className={`text-xs font-bold hover:underline transition-colors ${
                  isCitizen 
                    ? 'text-[#000080] hover:text-[#138808]' 
                    : 'text-[#000080] hover:text-[#D97706]'
                }`}
              >
                {isRegister
                  ? 'Already have an account? Sign in'
                  : "Don't have an account? Create one"}
              </button>

              {onDemoLogin && (
                <div className="pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onDemoLogin(authRole, email, displayName)}
                    className="w-full text-xs font-semibold text-[#000080] hover:bg-black/5 flex items-center justify-center gap-1.5 h-8"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF9933]" />
                    <span>Quick Preview as {isCitizen ? 'Citizen' : 'Officer'} (Demo Access)</span>
                  </Button>
                </div>
              )}

              <div className={`p-2 rounded-lg text-[11px] flex items-center justify-center gap-1.5 border ${
                isCitizen
                  ? 'bg-[#EAF5E8]/60 border-[#138808]/20 text-[#0B6B06]'
                  : 'bg-[#FFF1E3]/60 border-[#FF9933]/25 text-[#D97706]'
              }`}>
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="font-medium">
                  {isCitizen 
                    ? 'Direct dispatch to Municipal PWD, WMD & Ward Officers'
                    : 'Authorized Municipal Corporation of Greater Mumbai Officers'}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
}
