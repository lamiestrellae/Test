import { useState, useRef, useEffect } from 'react';
import { Terminal, ShieldClose, Trash2, ShieldQuestion } from 'lucide-react';
import { LogEntry } from '../types';

interface SystemLogProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

export default function SystemLog({ logs, onClearLogs }: SystemLogProps) {
  const [filter, setFilter] = useState<'all' | 'auth' | 'database' | 'system'>('all');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const filteredLogs = logs.filter((log) => {
    if (filter === 'all') return true;
    return log.source === filter;
  });

  const getLogTypeColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'success': return 'text-emerald-400';
      case 'warn': return 'text-amber-400';
      case 'error': return 'text-red-400';
      case 'realtime': return 'text-indigo-400';
      default: return 'text-blue-400';
    }
  };

  const getSourceLabel = (source: LogEntry['source']) => {
    return `[${source.toUpperCase()}]`;
  };

  return (
    <div id="system-log" className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-800 p-5 shadow-xl flex flex-col h-[320px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <Terminal className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="font-display font-medium text-base text-slate-100">Postgres Broadcast Logs</h2>
            <p className="text-xs text-slate-400">WebSocket subscription stream inspector</p>
          </div>
        </div>

        {/* Purge and Filter Controls */}
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="bg-slate-950 text-[10px] text-slate-400 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-indigo-500 font-mono cursor-pointer"
          >
            <option value="all">ALL SOURCES</option>
            <option value="auth">AUTH EVENTS</option>
            <option value="database">POSTGRES CHG</option>
            <option value="system">SYSTEM CONSOLE</option>
          </select>

          <button
            onClick={onClearLogs}
            className="p-1.5 hover:bg-slate-950 border border-transparent hover:border-slate-800/60 rounded text-slate-500 hover:text-red-400 transition-colors"
            title="Purge logs"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Terminal logs list */}
      <div className="flex-1 min-h-0 bg-slate-950 rounded-xl border border-slate-800 p-3 flex flex-col justify-between font-mono text-[10px] trailing-relaxed">
        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin scrollbar-thumb-slate-800 select-all">
          {filteredLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-1.5 p-6 border border-dashed border-slate-900 rounded-lg">
              <ShieldQuestion className="w-5 h-5 stroke-1" />
              <span>Diagnostic pipelines active. No packets captured.</span>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="border-b border-slate-905/30 pb-1.5 last:border-0 last:pb-0">
                <div 
                  onClick={() => log.payload && setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                  className={`flex items-start gap-1.5 hover:bg-slate-900/50 p-0.5 rounded cursor-pointer transition-colors`}
                >
                  <span className="text-slate-600 select-none">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
                  </span>
                  <span className="text-indigo-400 font-semibold select-none shrink-0" style={{ fontSize: '9px' }}>
                    {getSourceLabel(log.source)}
                  </span>
                  <span className={`font-semibold shrink-0 select-none ${getLogTypeColor(log.type)}`}>
                    ▶
                  </span>
                  <span className="text-slate-300 flex-1 break-words">
                    {log.message}
                    {log.payload && (
                      <span className="text-indigo-400/80 hover:text-indigo-300 ml-1.5 px-1 bg-indigo-500/10 border border-indigo-500/20 rounded select-none text-[8px] cursor-pointer">
                        {expandedLogId === log.id ? 'CLOSE PAYLOAD' : 'SEE PAYLOAD'}
                      </span>
                    )}
                  </span>
                </div>

                {/* Expanded Payload view */}
                {log.payload && expandedLogId === log.id && (
                  <div className="mt-1.5 mx-8 p-2 bg-slate-900 text-emerald-400 select-all rounded border border-slate-800 overflow-x-auto text-[9px] max-h-40 leading-relaxed scrollbar-thin scrollbar-thumb-slate-950">
                    <pre>{JSON.stringify(log.payload, null, 2)}</pre>
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
