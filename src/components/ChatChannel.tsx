import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, Hash } from 'lucide-react';
import { Message } from '../types';

interface ChatChannelProps {
  messages: Message[];
  currentUserEmail: string | null;
  onSendMessage: (room: string, content: string) => Promise<void>;
  isRealSupabase: boolean;
}

export default function ChatChannel({
  messages,
  currentUserEmail,
  onSendMessage,
  isRealSupabase
}: ChatChannelProps) {
  const [inputText, setInputText] = useState('');
  const [activeRoom, setActiveRoom] = useState('general');
  const [sending, setSending] = useState(false);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeRoom]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    
    setSending(true);
    const contentToSend = inputText;
    setInputText('');

    try {
      await onSendMessage(activeRoom, contentToSend);
    } catch (err) {
      console.error("Failed to send message: ", err);
    } finally {
      setSending(false);
    }
  };

  // Helper to resolve profile colors based on string hash
  const getAvatarColor = (email: string) => {
    const colors = [
      'bg-red-500/20 text-red-400 border-red-500/30',
      'bg-orange-500/20 text-orange-400 border-orange-500/30',
      'bg-amber-500/20 text-amber-400 border-amber-500/30',
      'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      'bg-teal-500/20 text-teal-400 border-teal-500/30',
      'bg-blue-500/20 text-blue-400 border-blue-500/30',
      'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
      'bg-violet-500/20 text-violet-400 border-violet-500/30',
      'bg-pink-500/20 text-pink-400 border-pink-500/30',
    ];
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = email.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  // Filter messages based on active room
  const filteredMessages = messages.filter(m => m.room === activeRoom);

  return (
    <div id="chat-channel" className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-800 p-5 shadow-xl flex flex-col h-[520px]">
      {/* Tab/Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-medium text-base text-slate-100">Live Chatrooms</h2>
            <p className="text-xs text-slate-400">Postbound database broadcast channel</p>
          </div>
        </div>

        {/* Room Switcher */}
        <div className="flex gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800/40">
          {['general', 'dev'].map((room) => (
            <button
              key={room}
              onClick={() => setActiveRoom(room)}
              className={`px-2.5 py-1 rounded text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer ${
                activeRoom === room
                  ? 'bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              #{room}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Window */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1 mb-4 scrollbar-thin scrollbar-thumb-slate-800">
        {filteredMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
            <Hash className="w-8 h-8 text-slate-700 mb-2 stroke-1" />
            <p className="text-xs text-slate-500">No signals or messages recorded in #{activeRoom}.</p>
            <p className="text-[10px] text-slate-600 mt-1">Be the first to broadcast on this channel!</p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isMe = currentUserEmail && msg.sender_email === currentUserEmail;
            const initial = msg.sender_email ? msg.sender_email[0].toUpperCase() : '?';
            return (
              <div 
                key={msg.id} 
                className={`flex gap-3 items-start ${isMe ? 'flex-row-reverse' : ''}`}
              >
                {/* Avatar Initial */}
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold border shrink-0 ${getAvatarColor(msg.sender_email)}`}>
                  {initial}
                </div>

                {/* Message Bubble */}
                <div className="flex flex-col max-w-[75%] min-w-0">
                  <div className={`flex items-baseline gap-2 mb-1 ${isMe ? 'justify-end' : ''}`}>
                    <span className="text-[11px] font-mono text-slate-400 truncate max-w-[120px]" title={msg.sender_email}>
                      {msg.sender_email.split('@')[0]}
                    </span>
                    <span className="text-[9px] font-mono text-slate-600">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                  
                  <div className={`py-2 px-3 rounded-2xl text-xs break-words leading-relaxed border ${
                    isMe 
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-slate-100 rounded-tr-none' 
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-200 rounded-tl-none'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input controls form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={currentUserEmail ? `Type response in #${activeRoom}...` : "Log in to join the conversation"}
          disabled={!currentUserEmail || sending}
          className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-emerald-500/50 rounded-xl text-slate-200 text-xs focus:outline-none placeholder:text-slate-600 transition-colors disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={!currentUserEmail || !inputText.trim() || sending}
          className="p-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-950 disabled:border-slate-800 border disabled:border-slate-800/60 border-emerald-500 text-slate-950 disabled:text-slate-600 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0"
        >
          <Send className="w-4.5 h-4.5" />
        </button>
      </form>
    </div>
  );
}
