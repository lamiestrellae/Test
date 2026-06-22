import React, { useState } from 'react';
import { LogIn, UserPlus, LogOut, ShieldAlert, User, CheckCircle2 } from 'lucide-react';

interface AuthDeskProps {
  userEmail: string | null;
  isRealSupabase: boolean;
  onLogin: (email: string, pass: string) => Promise<void>;
  onSignup: (email: string, pass: string) => Promise<void>;
  onLogout: () => Promise<void>;
  addLog: (message: string, type: 'info' | 'success' | 'warn' | 'error', source: 'auth' | 'database') => void;
}

export default function AuthDesk({
  userEmail,
  isRealSupabase,
  onLogin,
  onSignup,
  onLogout,
  addLog
}: AuthDeskProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Speed dial profiles for quick sandbox login
  const sandBoxUsers = [
    { email: 'alex_designer@example.com', name: 'Alex' },
    { email: 'sarah_dev@example.com', name: 'Sarah' },
    { email: 'marcus_lead@example.com', name: 'Marcus' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setErrorMsg(null);
    setLoading(true);

    try {
      if (isRegistering) {
        await onSignup(email, password);
        addLog(`Auth action initiated: sign up for ${email}`, 'info', 'auth');
      } else {
        await onLogin(email, password);
        addLog(`Auth action completed: logged in as ${email}`, 'success', 'auth');
      }
      setEmail('');
      setPassword('');
    } catch (err: any) {
      setErrorMsg(err.message || "Authentication failed");
      addLog(`Auth action failed: ${err.message || 'unknown'}`, 'error', 'auth');
    } finally {
      setLoading(false);
    }
  };

  const handleSandboxLogin = async (selectedEmail: string) => {
    setErrorMsg(null);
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
              Your session logs actions under this email ID. Changes to Kanban rows and message boards broadcast this identify tag.
            </div>

            <button
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-slate-950 rounded-xl font-medium text-xs transition-all duration-200 border border-red-500/20"
            >
              <LogOut className="w-4 h-4" />
              Terminate Auth Session
            </button>
          </div>
        ) : (
          /* Auth Form or Option Selection */
          <div className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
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

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">Secure Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500/80 placeholder:text-slate-600 transition-all font-sans"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-slate-100 rounded-xl font-medium text-xs transition-all cursor-pointer"
                >
                  {isRegistering ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                  {loading ? 'Authenticating...' : isRegistering ? 'Register User' : 'Sign In Now'}
                </button>
              </div>
            </form>

            <div className="text-center">
              <button
                onClick={() => setIsRegistering(!isRegistering)}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
              >
                {isRegistering ? 'Already have an account? Sign In' : 'Need an account? Register free'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sandbox Quick Dial (shown only when not logged in AND in sandbox mode) */}
      {!userEmail && !isRealSupabase && (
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
