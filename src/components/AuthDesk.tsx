import React, { useState, useEffect } from 'react';
import { LogIn, UserPlus, LogOut, ShieldAlert, User, CheckCircle2, KeyRound, Mail, ArrowLeft, RefreshCw, CheckCircle } from 'lucide-react';

interface AuthDeskProps {
  userEmail: string | null;
  isRealSupabase: boolean;
  onLogin: (email: string, pass: string) => Promise<void>;
  onSignup: (email: string, pass: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onResetPasswordRequest: (email: string) => Promise<void>;
  onUpdatePassword: (newPass: string) => Promise<void>;
  addLog: (message: string, type: 'info' | 'success' | 'warn' | 'error', source: 'auth' | 'database') => void;
}

export default function AuthDesk({
  userEmail,
  isRealSupabase,
  onLogin,
  onSignup,
  onLogout,
  onResetPasswordRequest,
  onUpdatePassword,
  addLog
}: AuthDeskProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Parse location hash on mount to detect recovery/reset flows from email links
  useEffect(() => {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    
    if (hash.includes('type=recovery') || hash.includes('access_token=') || search.includes('type=recovery')) {
      setAuthMode('reset');
      addLog("Detected Supabase recovery token in URL query context. Redirected to password reset workspace.", "info", "auth");
    }
  }, [addLog]);

  // Speed dial profiles for quick sandbox login
  const sandBoxUsers = [
    { email: 'alex_designer@example.com', name: 'Alex' },
    { email: 'sarah_dev@example.com', name: 'Sarah' },
    { email: 'marcus_lead@example.com', name: 'Marcus' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (authMode === 'register') {
        if (!email || !password) return;
        await onSignup(email, password);
        addLog(`Auth action initiated: sign up for ${email}`, 'info', 'auth');
        setSuccessMsg("Registration link sent or profile updated successfully!");
        setEmail('');
        setPassword('');
      } else if (authMode === 'login') {
        if (!email || !password) return;
        await onLogin(email, password);
        addLog(`Auth action completed: logged in as ${email}`, 'success', 'auth');
        setEmail('');
        setPassword('');
      } else if (authMode === 'forgot') {
        if (!email) return;
        await onResetPasswordRequest(email);
        setSuccessMsg(`Recovery link dispatched to ${email}. If that account exists, instructions will arrive shortly.`);
        addLog(`Forgot Password trigger processed for ${email}`, 'info', 'auth');
      } else if (authMode === 'reset') {
        if (!newPassword) return;
        if (newPassword !== confirmPassword) {
          throw new Error("Passwords do not match");
        }
        await onUpdatePassword(newPassword);
        setSuccessMsg("Your password has been successfully updated! You can now sign in.");
        addLog("Updated password credentials flow finalized.", "success", "auth");
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setAuthMode('login'), 3000);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Operation failed");
      addLog(`Auth action failed: ${err.message || 'unknown'}`, 'error', 'auth');
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxLogin = async (selectedEmail: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      await onLogin(selectedEmail, 'sandbox-password');
      addLog(`Sandbox Profile Selected: ${selectedEmail}`, 'success', 'auth');
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="auth-desk" className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-800 p-5 shadow-xl flex flex-col h-full justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg animate-pulse">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-medium text-lg text-slate-100">Identity Control</h2>
              <p className="text-xs text-slate-400">Manage user access & session keys</p>
            </div>
          </div>
          <span className={`text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full ${
            isRealSupabase 
              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' 
              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
          }`}>
            {isRealSupabase ? 'live' : 'sandbox'}
          </span>
        </div>

        {userEmail ? (
          /* Logged In State */
          <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800 space-y-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-widest text-slate-500 font-bold">session active</p>
                <p className="text-sm font-semibold text-slate-200 truncate">{userEmail}</p>
              </div>
            </div>

            <div className="text-xs text-slate-400 leading-relaxed bg-slate-900/50 p-2.5 rounded-lg border border-slate-800/60">
              Your session logs actions under this email ID. Changes to Kanban rows and message boards broadcast this identity tag.
            </div>

            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-slate-950 rounded-xl font-medium text-xs transition-all duration-200 border border-red-500/20 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Terminate Auth Session
            </button>
          </div>
        ) : (
          /* Auth Form or Option Selection */
          <div className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs flex items-center gap-2 animate-fade-in">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs flex items-start gap-2 animate-fade-in">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Reset Password Form */}
              {authMode === 'reset' && (
                <>
                  <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs text-indigo-300 mb-2">
                    Enter your brand new password below. We will secure your database credentials.
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500/80 placeholder:text-slate-600 transition-all font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500/80 placeholder:text-slate-600 transition-all font-sans"
                    />
                  </div>
                </>
              )}

              {/* Email Address field for everything else */}
              {authMode !== 'reset' && (
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    required
                    className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500/80 placeholder:text-slate-600 transition-all font-sans"
                  />
                </div>
              )}

              {/* Password field only for Login / Create Account */}
              {(authMode === 'login' || authMode === 'register') && (
                <div>
                  <div className="flex justify-between items-center mb-1 mr-1">
                    <label className="block text-[10px] uppercase font-bold text-slate-500">Secure Password</label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('forgot');
                          setErrorMsg(null);
                          setSuccessMsg(null);
                        }}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold focus:outline-none"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500/80 placeholder:text-slate-600 transition-all font-sans"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-slate-100 rounded-xl font-medium text-xs transition-all cursor-pointer"
                >
                  {loading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : authMode === 'forgot' ? (
                    <Mail className="w-4 h-4" />
                  ) : authMode === 'reset' ? (
                    <KeyRound className="w-4 h-4" />
                  ) : authMode === 'register' ? (
                    <UserPlus className="w-4 h-4" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}

                  {loading 
                    ? 'Processing event...' 
                    : authMode === 'forgot' 
                      ? 'Dispatch Recovery Email' 
                      : authMode === 'reset' 
                        ? 'Update Credentials' 
                        : authMode === 'register' 
                          ? 'Register User' 
                          : 'Sign In Now'
                  }
                </button>
              </div>
            </form>

            <div className="text-center pt-1 space-y-1">
              {authMode === 'forgot' ? (
                <button
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </button>
              ) : authMode === 'reset' ? (
                <button
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                >
                  Cancel and Sign In
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                >
                  {authMode === 'login' ? 'Need an account? Register free' : 'Already have an account? Sign In'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sandbox Quick Dial (shown only when not logged in AND in sandbox mode) */}
      {!userEmail && !isRealSupabase && (authMode === 'login' || authMode === 'forgot') && (
        <div className="mt-5 pt-4 border-t border-slate-800/60">
          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 mb-2">Sandbox Quick Login Profiles</p>
          <div className="grid grid-cols-3 gap-1.5">
            {sandBoxUsers.map((p) => (
              <button
                key={p.email}
                onClick={() => handleSandboxLogin(p.email)}
                className="py-1.5 px-1 bg-slate-950/60 hover:bg-slate-950 text-[10px] text-slate-300 hover:text-indigo-400 border border-slate-800 hover:border-indigo-500/30 rounded-lg transition-all text-center font-mono truncate"
                title={`Log in as ${p.email}`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

