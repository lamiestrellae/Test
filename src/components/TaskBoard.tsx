import React, { useState } from 'react';
import { Kanban, Plus, ArrowLeft, ArrowRight, UserCheck, Calendar, X } from 'lucide-react';
import { Task } from '../types';

interface TaskBoardProps {
  tasks: Task[];
  currentUserEmail: string | null;
  onAddTask: (title: string, desc: string) => Promise<void>;
  onUpdateTaskStatus: (taskId: string, currentStatus: Task['status'], direction: 'forward' | 'backward') => Promise<void>;
  isRealSupabase: boolean;
}

export default function TaskBoard({
  tasks,
  currentUserEmail,
  onAddTask,
  onUpdateTaskStatus,
  isRealSupabase
}: TaskBoardProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const columns: Array<{ id: Task['status']; title: string; color: string; bg: string }> = [
    { id: 'todo', title: 'To Do', color: 'text-amber-400 border-amber-500/20', bg: 'bg-amber-500/5' },
    { id: 'in_progress', title: 'In Progress', color: 'text-indigo-400 border-indigo-500/20', bg: 'bg-indigo-500/5' },
    { id: 'done', title: 'Completed', color: 'text-emerald-400 border-emerald-500/20', bg: 'bg-emerald-500/5' }
  ];

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setSubmitting(true);
    try {
      await onAddTask(newTitle, newDesc);
      setNewTitle('');
      setNewDesc('');
      setShowAddForm(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="task-board" className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-800 p-5 shadow-xl flex flex-col h-[520px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
            <Kanban className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-medium text-base text-slate-100">Sync Kanban</h2>
            <p className="text-xs text-slate-400">Cooperative real-time task manager</p>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          disabled={!currentUserEmail}
          className="flex items-center gap-1.5 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-950 disabled:border-slate-800 disabled:text-slate-600 border border-transparent disabled:border-slate-800/60 text-slate-100 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer"
        >
          {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showAddForm ? 'Close' : 'Add Task'}
        </button>
      </div>

      {showAddForm ? (
        /* Create Task View */
        <div className="flex-1 bg-slate-950 rounded-xl p-4 border border-slate-800/80 flex flex-col justify-start">
          <h3 className="text-sm font-semibold text-slate-200 mb-3 block">Create New Broadcast Task</h3>
          <form onSubmit={handleCreateTask} className="space-y-3.5">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">Task Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Setup Row Level Security policies"
                required
                className="w-full px-3.5 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500/80 placeholder:text-slate-600 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">Task Description</label>
              <textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Details about task scopes and test cases..."
                rows={3}
                className="w-full px-3.5 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-indigo-500/80 placeholder:text-slate-600 transition-colors resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !newTitle.trim()}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-slate-100 rounded-xl font-medium text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Broadcasting Card...' : 'Add & Broadcast Card'}
            </button>
          </form>
        </div>
      ) : (
        /* Tasks Column Lane layout */
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 min-h-0 overflow-y-auto md:overflow-y-visible pr-1 scrollbar-thin scrollbar-thumb-slate-800">
          {columns.map((col) => {
            const laneTasks = tasks.filter((t) => t.status === col.id);
            return (
              <div 
                key={col.id} 
                className={`rounded-xl border border-slate-800/80 ${col.bg} p-2.5 flex flex-col h-[400px] md:h-full min-h-0`}
              >
                {/* Lane Header */}
                <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-800/50">
                  <span className={`text-[11px] font-mono font-bold tracking-wider uppercase ${col.color}`}>
                    ● {col.title}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-950 px-2 py-0.5 rounded-full border border-slate-900">
                    {laneTasks.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 scrollbar-thin scrollbar-thumb-slate-800">
                  {laneTasks.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 border border-dashed border-slate-800/40 rounded-lg">
                      <span className="text-[10px] text-slate-600">No active work items</span>
                    </div>
                  ) : (
                    laneTasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-3 bg-slate-950/80 border border-slate-800 hover:border-slate-700/80 rounded-xl transition-all shadow-md group space-y-2"
                      >
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-slate-200 leading-snug break-words">
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          )}
                        </div>

                        {/* Assignee Badge or Time */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-905/60 text-[9px] text-slate-500 font-mono">
                          <div className="flex items-center gap-1 min-w-0">
                            <UserCheck className="w-3 h-3 text-slate-500 shrink-0" />
                            <span className="truncate max-w-[80px]" title={task.assignee || 'Unassigned'}>
                              {task.assignee ? task.assignee.split('@')[0] : 'Open item'}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-0.5 shrink-0">
                            <Calendar className="w-3 h-3" />
                            <span>
                              {new Date(task.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                        </div>

                        {/* Quick state shift buttons */}
                        {currentUserEmail && (
                          <div className="flex gap-1 pt-1.5 justify-end">
                            {col.id !== 'todo' && (
                              <button
                                onClick={() => onUpdateTaskStatus(task.id, task.status, 'backward')}
                                className="p-1 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
                                title="Shift left"
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                            )}
                            {col.id !== 'done' && (
                              <button
                                onClick={() => onUpdateTaskStatus(task.id, task.status, 'forward')}
                                className="p-1 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
                                title="Shift right"
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
