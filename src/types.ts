export interface Message {
  id: string;
  created_at: string;
  sender_email: string;
  content: string;
  room: string;
}

export interface Task {
  id: string;
  created_at: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  assignee: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'info' | 'success' | 'warn' | 'error' | 'realtime';
  source: 'auth' | 'database' | 'presence' | 'system';
  message: string;
  payload?: any;
}

export interface PresenceUser {
  presenceRef: string;
  email: string;
  joinedAt: string;
  color: string;
  cursor?: { x: number; y: number };
}
