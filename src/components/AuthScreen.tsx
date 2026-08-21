import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { AlertCircle, Eye, EyeOff, Loader2, ShieldCheck, Mail, Lock, User as UserIcon } from 'lucide-react';
import { motion } from 'motion/react';
import SIHBackground from './SIHBackground';

interface AuthScreenProps {
  onAuthenticated: () => void;
  defaultDistrict?: string;
  defaultLanguage?: string;
}

export function AuthScreen({ 
  onAuthenticated, 
  defaultDistrict = 'Wadala, Mumbai', 
  defaultLanguage = 'english' 
}: AuthScreenProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formatAuthError = (err: any): string => {
    if (!err) return 'Authentication failed. Please try again.';
    const msg = (err.message || String(err)).toLowerCase();
    
    if (msg.includes('user already registered') || msg.includes('already registered')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Please check your inbox to confirm your email before signing in.';
    }
    if (msg.includes('password should be at least') || msg.includes('weak password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Too many attempts. Please wait a moment before trying again.';
    }
    if (msg.includes('failed to fetch') || msg.includes('network error')) {
      return 'Network connection failed. Please check your internet connectivity.';
    }
    return err.message || 'Authentication failed. Please check your details.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    const trimmedPassword = password;

    if (!trimmedEmail) {
      setErrorMessage('Please enter your email address.');
      toast.error('Please enter your email address.');
      return;
    }

    // Basic email validation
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
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: trimmedPassword,
          options: {
            data: {
              display_name: displayName.trim() || trimmedEmail.split('@')[0],
              district: defaultDistrict,
              language: defaultLanguage,
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          toast.success('Account created successfully!');
          onAuthenticated();
        } else if (data.user) {
          // If auto-confirm is enabled in Supabase or session is created
          if (data.user.identities && data.user.identities.length === 0) {
            setErrorMessage('An account with this email already exists. Please sign in.');
            toast.error('An account with this email already exists. Please sign in.');
          } else {
            toast.success('Registration successful! Signing you in...');
            // Attempt immediate login if auto-confirm is active
            const { error: signInErr } = await supabase.auth.signInWithPassword({
              email: trimmedEmail,
              password: trimmedPassword,
            });
            if (!signInErr) {
              onAuthenticated();
            } else {
              toast.info('Please verify your email or sign in with your credentials.');
              setIsRegister(false);
            }
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: trimmedPassword,
        });

        if (error) throw error;

        if (data.session) {
          toast.success('Welcome back!');
          onAuthenticated();
        }
      }
    } catch (err: any) {
      console.error('Supabase Auth error:', err);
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
      <div className="min-h-screen flex items-center justify-center p-4 mobile-container mx-auto">
        <motion.div 
          className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {/* Header Banner */}
          <div className="bg-[#000080] text-white p-5 text-center relative border-b-4 border-b-[#FF9933]">
            <div className="w-36 mx-auto mb-2 p-1.5 bg-white rounded-xl shadow-md">
              <img 
                src="/logo.svg" 
                alt="CleanCity Logo" 
                className="w-full h-auto object-contain"
              />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">CleanCity</h1>
            <p className="text-xs text-[#FFF1E3] mt-0.5 font-medium">
              National Citizen Portal • SIH 2026
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex border-b border-gray-200 bg-gray-50/50">
            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
                setErrorMessage(null);
              }}
              className={`flex-1 py-3 text-xs font-bold tracking-wide uppercase transition-colors ${
                !isRegister 
                  ? 'text-[#000080] border-b-2 border-[#FF9933] bg-white' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegister(true);
                setErrorMessage(null);
              }}
              className={`flex-1 py-3 text-xs font-bold tracking-wide uppercase transition-colors ${
                isRegister 
                  ? 'text-[#000080] border-b-2 border-[#FF9933] bg-white' 
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Form Body */}
          <div className="p-6 space-y-4">
            <div className="text-left">
              <h2 className="text-base font-semibold text-gray-900">
                {isRegister ? 'Citizen Registration' : 'Citizen Sign In'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isRegister
                  ? 'Create an account to submit complaints and track resolutions.'
                  : 'Sign in to access your complaints, track progress and upvote issues.'}
              </p>
            </div>

            {/* Error Message Box */}
            {errorMessage && (
              <motion.div 
                className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 text-xs text-red-800"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{errorMessage}</div>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Optional Display Name on Register */}
              {isRegister && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="auth-name" className="text-xs font-semibold text-gray-700">
                    Full Name
                  </Label>
                  <div className="relative flex items-center w-full">
                    <UserIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none shrink-0 z-10" />
                    <Input
                      id="auth-name"
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full pl-10 pr-3 h-11 text-sm bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 rounded-lg focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                      autoComplete="name"
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="auth-email" className="text-xs font-semibold text-gray-700">
                  Email Address <span className="text-red-500">*</span>
                </Label>
                <div className="relative flex items-center w-full">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none shrink-0 z-10" />
                  <Input
                    id="auth-email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3 h-11 text-sm bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 rounded-lg focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-password" className="text-xs font-semibold text-gray-700">
                    Password <span className="text-red-500">*</span>
                  </Label>
                  {isRegister && (
                    <span className="text-[11px] text-gray-500 font-normal">Min. 6 chars</span>
                  )}
                </div>
                <div className="relative flex items-center w-full">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none shrink-0 z-10" />
                  <Input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 h-11 text-sm bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 rounded-lg focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 z-10"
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

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 font-bold text-sm mt-1 flex items-center justify-center gap-2 rounded-lg bg-[#FF9933] hover:bg-[#e88825] text-slate-950 shadow-md disabled:bg-slate-200 disabled:text-slate-400"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>{isRegister ? 'Creating Account...' : 'Signing In...'}</span>
                  </>
                ) : (
                  <span>{isRegister ? 'Create Citizen Account' : 'Sign In'}</span>
                )}
              </Button>
            </form>

            {/* Toggle Helper */}
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegister((prev) => !prev);
                  setErrorMessage(null);
                }}
                className="text-xs text-[#000080] font-semibold hover:text-[#FF9933] hover:underline"
              >
                {isRegister
                  ? 'Already have an account? Sign in'
                  : "Don't have an account? Create one"}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
}
