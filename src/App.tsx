import { useState, useEffect, useCallback } from 'react';
import { Database, Cable, ShieldCheck, HelpCircle, Activity, Wifi, WifiOff, RefreshCcw } from 'lucide-react';
import { HAS_SUPABASE, supabase } from './lib/supabase';
import { Message, Task, LogEntry } from './types';
import { getInitialMockMessages, getInitialMockTasks, getInitialMockLogs, RealtimeSimulator } from './lib/simulation';

import InstructionPanel from './components/InstructionPanel';
import AuthDesk from './components/AuthDesk';
import ChatChannel from './components/ChatChannel';
import TaskBoard from './components/TaskBoard';
import SystemLog from './components/SystemLog';

export default function App() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  const [channelStatus, setChannelStatus] = useState<'DISCONNECTED' | 'SUBSCRIBED' | 'CONNECTING'>('DISCONNECTED');
  const [showGuide, setShowGuide] = useState(!HAS_SUPABASE);
  const [syncMetric, setSyncMetric] = useState({ ping: 25, packets: 0 });

  // Custom log appender
  const addLogEntry = useCallback((
    message: string,
    type: LogEntry['type'] = 'info',
    source: LogEntry['source'] = 'system',
    payload?: any
  ) => {
    const newLog: LogEntry = {
      id: "log-" + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      type,
      source,
      message,
      payload
    };
    setLogs((prev) => [...prev, newLog]);
    setSyncMetric((prev) => ({ ...prev, packets: prev.packets + 1 }));
  }, []);

  // Initialize and check database / auth status
  useEffect(() => {
    // 1. Initial State Seed
    setMessages(getInitialMockMessages());
    setTasks(getInitialMockTasks());
    setLogs(getInitialMockLogs());

    if (!HAS_SUPABASE) {
      addLogEntry("Active session loaded in SANDBOX SIMULATION mode.", "warn", "system");
      setChannelStatus("SUBSCRIBED"); // simulate channel subscription active
      
      // Setup random feedback simulation so layout feels living and populated
      const simulator = new RealtimeSimulator(
        (newMsg, msgLog) => {
          setMessages((prev) => [...prev, newMsg]);
          setLogs((prev) => [...prev, msgLog]);
        },
        (updatedTask, operation, taskLog) => {
          setTasks((prev) => {
            if (operation === 'INSERT') {
              return [...prev, updatedTask];
            } else if (operation === 'UPDATE') {
              return prev.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t));
            } else if (operation === 'DELETE') {
              return prev.filter((t) => t.id !== updatedTask.id);
            }
            return prev;
          });
          setLogs((prev) => [...prev, taskLog]);
        }
      );

      simulator.start();
      return () => simulator.stop();
    }

    // 2. Real Supabase workflow
    addLogEntry("Verifying credentials. Launching Supabase WebSocket connection.", "info", "system");
    setChannelStatus("CONNECTING");

    const initRealSupabase = async () => {
      try {
        // Query active auth session
        const { data: { session }, error: sessionErr } = await supabase!.auth.getSession();
        if (sessionErr) throw sessionErr;

        if (session?.user) {
          setUserEmail(session.user.email || null);
          addLogEntry(`Client connection established. Active Auth: ${session.user.email}`, 'success', 'auth', session.user);
        } else {
          addLogEntry("Client connection established. No active session (Guest mode).", 'info', 'auth');
        }

        // Fetch pre-existing Chat messages
        const { data: remoteMsgs, error: msgsErr } = await supabase!.from('messages').select('*').order('created_at', { ascending: true }).limit(50);
        if (!msgsErr && remoteMsgs) {
          setMessages(remoteMsgs);
          addLogEntry(`Synchronized ${remoteMsgs.length} messages from public.messages table`, 'success', 'database');
        } else if (msgsErr) {
          addLogEntry(`Error loading public.messages: ${msgsErr.message}. Ensure database SQL schema has been applied in Supabase.`, 'error', 'database', msgsErr);
        }

        // Fetch pre-existing Kanban tasks
        const { data: remoteTasks, error: tasksErr } = await supabase!.from('tasks').select('*').order('created_at', { ascending: true });
        if (!tasksErr && remoteTasks) {
          setTasks(remoteTasks);
          addLogEntry(`Synchronized ${remoteTasks.length} Kanban cards from public.tasks table`, 'success', 'database');
        } else if (tasksErr) {
          addLogEntry(`Error loading public.tasks: ${tasksErr.message}. Ensure database SQL schema has been applied in Supabase.`, 'error', 'database', tasksErr);
        }

        // Setup real-time postgres listeners
        const msgChannel = supabase!.channel('public:messages')
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'messages' },
            (payload) => {
              const record = payload.new as Message;
              setMessages((prev) => {
                if (prev.some(m => m.id === record.id)) return prev;
                return [...prev, record];
              });
              addLogEntry(`Postgres event [INSERT] on public.messages`, 'realtime', 'database', payload);
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              setChannelStatus('SUBSCRIBED');
              addLogEntry("Subscribed to public.messages real-time stream.", "success", "presence");
            }
          });

        const taskChannel = supabase!.channel('public:tasks')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'tasks' },
            (payload) => {
              const eventType = payload.eventType;
              const record = payload.new as Task;
              const oldRecord = payload.old;

              setTasks((prev) => {
                if (eventType === 'INSERT') {
                  if (prev.some(t => t.id === record.id)) return prev;
                  return [...prev, record];
                } else if (eventType === 'UPDATE') {
                  return prev.map((t) => (t.id === record.id ? { ...t, ...record } : t));
                } else if (eventType === 'DELETE') {
                  return prev.filter((t) => t.id !== (oldRecord as any).id);
                }
                return prev;
              });

              addLogEntry(`Postgres event [${eventType}] on public.tasks`, 'realtime', 'database', payload);
            }
          )
          .subscribe();

        // Bind active Auth state changes
        const { data: { subscription } } = supabase!.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            setUserEmail(session.user.email || null);
            addLogEntry(`Session refreshed. Logged in: ${session.user.email}`, 'info', 'auth', session.user);
          } else {
            setUserEmail(null);
            addLogEntry("Session cleared. User signed out.", "warn", "auth");
          }
        });

        // Periodic simulated metric updates
        const metricId = setInterval(() => {
          setSyncMetric(prev => ({
            ...prev,
            ping: Math.floor(Math.random() * 15) + 15 // simulate real-time ping variability (15-30ms)
          }));
        }, 10000);

        return () => {
          msgChannel.unsubscribe();
          taskChannel.unsubscribe();
          subscription.unsubscribe();
          clearInterval(metricId);
        };

      } catch (err: any) {
        setChannelStatus('DISCONNECTED');
        addLogEntry(`Initialization error: ${err.message}`, 'error', 'system');
      }
    };

    initRealSupabase();
  }, [addLogEntry]);

  // Auth execution hooks
  const handleLogin = async (email: string, pass: string) => {
    if (HAS_SUPABASE) {
      const { error } = await supabase!.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
    } else {
      setUserEmail(email);
      addLogEntry(`Logged in as simulated sandbox profile: ${email}`, 'success', 'auth');
    }
  };

  const handleSignup = async (email: string, pass: string) => {
    if (HAS_SUPABASE) {
      const { error } = await supabase!.auth.signUp({ email, password: pass });
      if (error) throw error;
      addLogEntry("Sign up requested. Check verified email link if enabled in Supabase Console.", "success", "auth");
    } else {
      setUserEmail(email);
      addLogEntry(`Registered & logged in as sandbox profile: ${email}`, 'success', 'auth');
    }
  };

  const handleLogout = async () => {
    if (HAS_SUPABASE) {
      const { error } = await supabase!.auth.signOut();
      if (error) {
        addLogEntry(`Signout error: ${error.message}`, 'error', 'auth');
      }
    } else {
      setUserEmail(null);
      addLogEntry("Logged out of simulated sandbox profile session.", "warn", "auth");
    }
  };

  const handleResetPasswordRequest = async (email: string) => {
    if (HAS_SUPABASE) {
      const { error } = await supabase!.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}`,
      });
      if (error) throw error;
      addLogEntry(`Dispatched recovery password link to ${email}`, 'success', 'auth');
    } else {
      addLogEntry(`Simulated password recovery dispatch to ${email}`, 'success', 'auth');
    }
  };

  const handleUpdatePassword = async (newPass: string) => {
    if (HAS_SUPABASE) {
      const { error } = await supabase!.auth.updateUser({ password: newPass });
      if (error) throw error;
      addLogEntry("Password updated and saved successfully via live endpoint", "success", "auth");
    } else {
      addLogEntry("Simulated localized update of user credentials password.", "success", "auth");
    }
  };

  // Chat posting hooks
  const handleSendMessage = async (room: string, content: string) => {
    if (!userEmail) return;

    if (HAS_SUPABASE) {
      // Postgres insertion triggers live websocket broadcast
      const { error } = await supabase!
        .from('messages')
        .insert({
          sender_email: userEmail,
          content,
          room
        });
      
      if (error) {
        addLogEntry(`Failed to insert message: ${error.message}`, 'error', 'database');
        throw error;
      }
    } else {
      // Sandbox local insertion
      const mockMsg: Message = {
        id: "msg-" + Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString(),
        sender_email: userEmail,
        content,
        room
      };
      
      setMessages((prev) => [...prev, mockMsg]);
      addLogEntry(`Local memory write: public.messages [INSERT]`, 'success', 'database', { table: 'messages', record: mockMsg });
    }
  };

  // Kanban task management hooks
  const handleAddTask = async (title: string, desc: string) => {
    if (!userEmail) return;

    if (HAS_SUPABASE) {
      const { error } = await supabase!
        .from('tasks')
        .insert({
          title,
          description: desc,
          assignee: userEmail,
          status: 'todo'
        });

      if (error) {
        addLogEntry(`Failed to create task card: ${error.message}`, 'error', 'database');
        throw error;
      }
    } else {
      const mockTask: Task = {
        id: "task-" + Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString(),
        title,
        description: desc,
        status: 'todo',
        assignee: userEmail
      };

      setTasks((prev) => [...prev, mockTask]);
      addLogEntry(`Local memory write: public.tasks [INSERT]`, 'success', 'database', { table: 'tasks', record: mockTask });
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, currentStatus: Task['status'], direction: 'forward' | 'backward') => {
    if (!userEmail) return;

    // Resolve next status lane
    let nextStatus: Task['status'] = currentStatus;
    if (currentStatus === 'todo' && direction === 'forward') nextStatus = 'in_progress';
    else if (currentStatus === 'in_progress' && direction === 'forward') nextStatus = 'done';
    else if (currentStatus === 'in_progress' && direction === 'backward') nextStatus = 'todo';
    else if (currentStatus === 'done' && direction === 'backward') nextStatus = 'in_progress';

    if (nextStatus === currentStatus) return;

    if (HAS_SUPABASE) {
      const { error } = await supabase!
        .from('tasks')
        .update({ status: nextStatus })
        .eq('id', taskId);

      if (error) {
        addLogEntry(`Failed to update task lane: ${error.message}`, 'error', 'database');
        throw error;
      }
    } else {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)));
      addLogEntry(`Local memory update: public.tasks [UPDATE] status ➔ ${nextStatus.toUpperCase()}`, 'success', 'database', { taskId, table: 'tasks', update: { status: nextStatus } });
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/35 select-none antialiased">
      {/* Top Banner / Navigation */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40 px-4 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500 text-slate-950 rounded-xl shadow-lg ring-4 ring-emerald-500/20">
              <Database className="w-5.5 h-5.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-lg tracking-tight text-white">Supabase Arena</h1>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700/60">
                  v1.2.0
                </span>
              </div>
              <p className="text-xs text-slate-400">Auth state & real-time Postgres synchronization dashboard</p>
            </div>
          </div>

          {/* Connection status pills & Metrics */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            
            {/* Supabase Link status */}
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-mono ${
              HAS_SUPABASE 
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400' 
                : 'bg-amber-500/10 border-amber-500/25 text-amber-400'
            }`}>
              {HAS_SUPABASE ? <Wifi className="w-3.5 h-3.5 shrink-0" /> : <WifiOff className="w-3.5 h-3.5 shrink-0" />}
              <span className="font-bold uppercase tracking-wider text-[10px]">
                {HAS_SUPABASE ? 'REAL SUPABASE ENABLED' : 'SANDBOX MODE'}
              </span>
            </div>

            {/* Websocket subscription status */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-slate-900/80 border-slate-800 ${
              channelStatus === 'SUBSCRIBED' 
                ? 'text-indigo-400' 
                : channelStatus === 'CONNECTING' 
                  ? 'text-amber-500 animate-pulse' 
                  : 'text-slate-500'
            }`}>
              <Cable className="w-3.5 h-3.5" />
              <span className="font-mono text-[10px] font-bold tracking-wider uppercase">
                WS: {channelStatus}
              </span>
            </div>

            {/* Live latency / Packets counts */}
            <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl border bg-slate-900/40 border-slate-800 text-slate-400 font-mono text-[10px]">
              <div className="flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-slate-500" />
                <span>{syncMetric.ping}ms</span>
              </div>
              <div className="h-3.5 w-[1px] bg-slate-800" />
              <div>
                <span>{syncMetric.packets} packets</span>
              </div>
            </div>

            {/* Helper Button */}
            <button
              onClick={() => setShowGuide(!showGuide)}
              className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                showGuide 
                  ? 'bg-indigo-600 border-indigo-500 text-white' 
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400'
              }`}
              title="Toggle database configuration setup guide"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side Column: Documentation & Instructions and Auth Controls */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          {/* Setup Guide Panel (toggled or shown initially if not loaded) */}
          {showGuide && (
            <div className="h-[360px] lg:h-auto min-h-[300px] flex-1">
              <InstructionPanel />
            </div>
          )}

          {/* User Sign In and control terminal state */}
          <div className={showGuide ? '' : 'flex-1'}>
            <AuthDesk
              userEmail={userEmail}
              isRealSupabase={HAS_SUPABASE}
              onLogin={handleLogin}
              onSignup={handleSignup}
              onLogout={handleLogout}
              onResetPasswordRequest={handleResetPasswordRequest}
              onUpdatePassword={handleUpdatePassword}
              addLog={addLogEntry}
            />
          </div>

        </div>

        {/* Right Side Columns: Chat Room, Kanban rows & Replication debugger */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Active Work grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-h-0">
            {/* Live Chat component */}
            <ChatChannel
              messages={messages}
              currentUserEmail={userEmail}
              onSendMessage={handleSendMessage}
              isRealSupabase={HAS_SUPABASE}
            />

            {/* Kanban dashboard component */}
            <TaskBoard
              tasks={tasks}
              currentUserEmail={userEmail}
              onAddTask={handleAddTask}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              isRealSupabase={HAS_SUPABASE}
            />
          </div>

          {/* Lower level System Console Logger */}
          <SystemLog
            logs={logs}
            onClearLogs={clearLogs}
          />

        </div>

      </main>
    </div>
  );
}
