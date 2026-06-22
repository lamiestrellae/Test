import React, { useState } from 'react';
import { Database, ShieldCheck, Key, FileText, Check, Copy, Cloud } from 'lucide-react';

export default function InstructionPanel() {
  const [activeTab, setActiveTab] = useState<'sql' | 'env' | 'rls' | 'cloudflare'>('sql');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sqlSchema = `-- 1. Create the messages table
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  sender_email text not null,
  content text not null,
  room text not null default 'general'
);

-- 2. Create the tasks table
create table public.tasks (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  description text,
  status text not null default 'todo',
  assignee text
);

-- 3. Enable Real-time Publication for tables
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.tasks;`;

  const sqlRls = `-- Enable Row Level Security (RLS)
alter table public.messages enable row level security;
alter table public.tasks enable row level security;

-- Create policies for public access (or tie to auth.role)
create policy "Allow general access to chat messages" 
  on public.messages for all using (true);

create policy "Allow general access to board tasks" 
  on public.tasks for all using (true);`;

  const envSample = `# Set up your local environment file: .env
VITE_SUPABASE_URL=https://your-supabase-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`;

  const cloudflareSample = `# Cloudflare Pages Deploy Instructions
Build command:      npm run build
Build directory:    dist
Framework preset:   Vite / None

# Environment Variables (set in Cloudflare dashboard):
VITE_SUPABASE_URL       = [your-real-supabase-url]
VITE_SUPABASE_ANON_KEY  = [your-real-supabase-anon-key]

# SPA Fallback Routing:
A static \`_redirects\` rule has been bundled in your \`public/\` folder.
This guarantees all deep URL route updates map back cleanly without 404s.`;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div id="instruction-panel" className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-800 p-5 shadow-xl h-full flex flex-col">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
          <Database className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display font-medium text-lg text-slate-100">Setup Assistant</h2>
          <p className="text-xs text-slate-400">Configure your clean production database</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-950 p-1 rounded-lg mb-4 text-[10px] overflow-x-auto whitespace-nowrap scrollbar-none">
        <button
          onClick={() => setActiveTab('sql')}
          className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-all duration-200 flex items-center justify-center gap-1 ${
            activeTab === 'sql'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <FileText className="w-3 h-3 text-current" />
          SQL Schema
        </button>
        <button
          onClick={() => setActiveTab('rls')}
          className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-all duration-200 flex items-center justify-center gap-1 ${
            activeTab === 'rls'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <ShieldCheck className="w-3 h-3 text-current" />
          RLS Rules
        </button>
        <button
          onClick={() => setActiveTab('env')}
          className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-all duration-200 flex items-center justify-center gap-1 ${
            activeTab === 'env'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Key className="w-3 h-3 text-current" />
          Vite Config
        </button>
        <button
          onClick={() => setActiveTab('cloudflare')}
          className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-all duration-200 flex items-center justify-center gap-1 ${
            activeTab === 'cloudflare'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Cloud className="w-3 h-3 text-current" />
          Cloudflare
        </button>
      </div>

      {/* Codes Panel */}
      <div className="flex-1 min-h-0 flex flex-col relative bg-slate-950 rounded-lg p-3 border border-slate-800">
        <div className="absolute top-2 right-2 z-10">
          {activeTab === 'sql' && (
            <button
              onClick={() => handleCopy(sqlSchema, 'sql')}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded border border-slate-700/50 transition-colors cursor-pointer"
              title="Copy Database Setup SQL"
            >
              {copiedId === 'sql' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          )}
          {activeTab === 'rls' && (
            <button
              onClick={() => handleCopy(sqlRls, 'rls')}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded border border-slate-700/50 transition-colors cursor-pointer"
              title="Copy Security Policy SQL"
            >
              {copiedId === 'rls' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          )}
          {activeTab === 'env' && (
            <button
              onClick={() => handleCopy(envSample, 'env')}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded border border-slate-700/50 transition-colors cursor-pointer"
              title="Copy Setup Environment Variables"
            >
              {copiedId === 'env' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          )}
          {activeTab === 'cloudflare' && (
            <button
              onClick={() => handleCopy(cloudflareSample, 'cloudflare')}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded border border-slate-700/50 transition-colors cursor-pointer"
              title="Copy Cloudflare Setup"
            >
              {copiedId === 'cloudflare' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-auto font-mono text-[11px] leading-relaxed text-emerald-400/90 whitespace-pre scrollbar-thin scrollbar-thumb-slate-800 pr-4">
          {activeTab === 'sql' && sqlSchema}
          {activeTab === 'rls' && sqlRls}
          {activeTab === 'env' && envSample}
          {activeTab === 'cloudflare' && cloudflareSample}
        </div>
      </div>

      <div className="mt-3 text-[11px] leading-normal text-slate-400 space-y-1">
        <div className="flex items-start gap-1">
          <span className="text-emerald-400 font-semibold font-mono">⚡ SQL Command:</span>
          <span>Paste these schemas in your Supabase SQL Editor and press Run.</span>
        </div>
        <div className="flex items-start gap-1">
          <span className="text-emerald-400 font-semibold font-mono">📢 Real-time Sync:</span>
          <span>Ensure you run the <code>alter publication</code> commands to stream INSERTs and UPDATEs.</span>
        </div>
      </div>
    </div>
  );
}
