export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export interface QuickAction {
  label: string;
  prompt: string;
}

export interface AgentConfig {
  quickActions: QuickAction[];
  [key: string]: unknown;
}
