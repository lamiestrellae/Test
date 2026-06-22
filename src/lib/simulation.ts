import { Message, Task, LogEntry } from '../types';

// A collection of realistic mock messages
const SIMULATED_CHATS = [
  "Hey team! Checking out the new Supabase real-time sync.",
  "Just enabled replication for the tasks table. Try moving some cards!",
  "Are we ready for the sprint review? I've updated the database task states.",
  "Wow, the latency is incredibly low. Updates are streaming instantly.",
  "Authentication state changed: dev_coder@example.com logged in.",
  "Added a new high-priority bug ticket to the boards.",
  "Database trigger fired successfully for notification events."
];

const SIMULATED_USERS = [
  "alex_designer@example.com",
  "sarah_dev@example.com",
  "marcus_lead@example.com",
  "elena_ops@example.com"
];

const SIMULATED_TASK_TITLES = [
  "Optimize Postgres indexes for auth speed",
  "Design responsive landing layout",
  "Integrate Supabase presence cursor sync",
  "Write user profile trigger functions",
  "Build real-time charts with D3"
];

const SIMULATED_TASK_DESCS = [
  "Check queries on tables and create appropriate foreign key indices.",
  "Create smooth motion layout transitions between view lanes.",
  "Stream current cursor coordinates over realtime broadcast channels.",
  "Trigger database notifications whenever a new user tables row is inserted.",
  "Re-render animated stats as updates stream live from columns."
];

// Seed initial messages
export const getInitialMockMessages = (): Message[] => {
  const now = new Date();
  return [
    {
      id: "msg-1",
      created_at: new Date(now.getTime() - 1000 * 60 * 5).toISOString(),
      sender_email: "marcus_lead@example.com",
      content: "Welcome to the Supabase Real-time Workspace! Feel free to explore auth, chat, and task states.",
      room: "general"
    },
    {
      id: "msg-2",
      created_at: new Date(now.getTime() - 1000 * 60 * 3).toISOString(),
      sender_email: "sarah_dev@example.com",
      content: "This is super polished. I'm checking real-time database replication events.",
      room: "general"
    }
  ];
};

// Seed initial tasks
export const getInitialMockTasks = (): Task[] => {
  const now = new Date();
  return [
    {
      id: "task-1",
      created_at: new Date(now.getTime() - 1000 * 60 * 10).toISOString(),
      title: "Integrate Supabase Auth flow",
      description: "Implement sign-in, signup, password management and handle active sessions.",
      status: "done",
      assignee: "sarah_dev@example.com"
    },
    {
      id: "task-2",
      created_at: new Date(now.getTime() - 1000 * 60 * 8).toISOString(),
      title: "Real-time Postgres Subscription",
      description: "Subscribe to public.messages and public.tasks tables with filters.",
      status: "in_progress",
      assignee: "alex_designer@example.com"
    },
    {
      id: "task-3",
      created_at: new Date(now.getTime() - 1000 * 60 * 2).toISOString(),
      title: "Secure tables with Supabase RLS",
      description: "Configure custom policy checks allowing reads and specific updates.",
      status: "todo",
      assignee: ""
    }
  ];
};

// Seed initial debug logs
export const getInitialMockLogs = (): LogEntry[] => {
  return [
    {
      id: "log-1",
      timestamp: new Date(Date.now() - 3000).toISOString(),
      type: "info",
      source: "system",
      message: "Supabase Realtime SDK loader initialized in browser sandbox."
    },
    {
      id: "log-2",
      timestamp: new Date().toISOString(),
      type: "warn",
      source: "database",
      message: "Keys not found inside environment. Running in sandbox safe preview mode."
    }
  ];
};

// Helper to trigger random simulated events
export class RealtimeSimulator {
  private intervalId: NodeJS.Timeout | null = null;
  private onMessage: (msg: Message, log: LogEntry) => void;
  private onTaskUpdate: (task: Task, operation: 'INSERT' | 'UPDATE' | 'DELETE', log: LogEntry) => void;

  constructor(
    onMessage: (msg: Message, log: LogEntry) => void,
    onTaskUpdate: (task: Task, operation: 'INSERT' | 'UPDATE' | 'DELETE', log: LogEntry) => void
  ) {
    this.onMessage = onMessage;
    this.onTaskUpdate = onTaskUpdate;
  }

  public start() {
    this.intervalId = setInterval(() => {
      // 50-50 chances to trigger a Chat message or a Task event
      if (Math.random() > 0.5) {
        this.simulateIncomingChat();
      } else {
        this.simulateTaskMutation();
      }
    }, 15000); // trigger every 15 seconds to keep workspace lively without clutter
  }

  public stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private simulateIncomingChat() {
    const sender = SIMULATED_USERS[Math.floor(Math.random() * SIMULATED_USERS.length)];
    const text = SIMULATED_CHATS[Math.floor(Math.random() * SIMULATED_CHATS.length)];
    const id = "sim-msg-" + Math.random().toString(36).substr(2, 9);
    const now = new Date();

    const newMessage: Message = {
      id,
      created_at: now.toISOString(),
      sender_email: sender,
      content: text,
      room: "general"
    };

    const newLog: LogEntry = {
      id: "log-" + id,
      timestamp: now.toISOString(),
      type: "realtime",
      source: "database",
      message: `Postgres replication payload: public.messages [INSERT]`,
      payload: { schema: "public", table: "messages", event: "INSERT", record: newMessage }
    };

    this.onMessage(newMessage, newLog);
  }

  private simulateTaskMutation() {
    const id = "sim-task-" + Math.random().toString(36).substr(2, 9);
    const now = new Date();
    const actionRandom = Math.random();

    if (actionRandom < 0.4) {
      // Simulate task creation
      const newTask: Task = {
        id,
        created_at: now.toISOString(),
        title: SIMULATED_TASK_TITLES[Math.floor(Math.random() * SIMULATED_TASK_TITLES.length)],
        description: SIMULATED_TASK_DESCS[Math.floor(Math.random() * SIMULATED_TASK_DESCS.length)],
        status: "todo",
        assignee: SIMULATED_USERS[Math.floor(Math.random() * SIMULATED_USERS.length)]
      };

      const log: LogEntry = {
        id: "log-task-" + id,
        timestamp: now.toISOString(),
        type: "realtime",
        source: "database",
        message: `Postgres replication payload: public.tasks [INSERT]`,
        payload: { schema: "public", table: "tasks", event: "INSERT", record: newTask }
      };

      this.onTaskUpdate(newTask, 'INSERT', log);
    } else {
      // Simulate task movement (requires handling outside, so we'll just send random task update spec)
      const statuses: Array<'todo' | 'in_progress' | 'done'> = ['todo', 'in_progress', 'done'];
      const updatedTask: Task = {
        id: "task-2", // Update existing mock task
        created_at: now.toISOString(),
        title: "Real-time Postgres Subscription",
        description: "Subscribe to public.messages and public.tasks tables with filters.",
        status: statuses[Math.floor(Math.random() * statuses.length)],
        assignee: "alex_designer@example.com"
      };

      const log: LogEntry = {
        id: "log-task-update-" + id,
        timestamp: now.toISOString(),
        type: "realtime",
        source: "database",
        message: `Postgres replication payload: public.tasks [UPDATE]`,
        payload: { schema: "public", table: "tasks", event: "UPDATE", record: updatedTask, old_record: { id: "task-2" } }
      };

      this.onTaskUpdate(updatedTask, 'UPDATE', log);
    }
  }
}
