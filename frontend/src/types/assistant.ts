export interface AssistantAction {
  id: string;
  label: string;
  type: 'navigate' | 'query';
  targetRoute?: string;
  promptText?: string;
}

export type AssistantCardKind =
  | 'room'
  | 'roommates'
  | 'room_changes'
  | 'room_change_draft'
  | 'mess'
  | 'mess_feedback_draft'
  | 'complaints'
  | 'complaint_draft'
  | 'leaves'
  | 'visitors'
  | 'visitor_draft'
  | 'announcements'
  | 'profile'
  | 'services';

export interface AssistantCardPayload {
  kind: AssistantCardKind;
  title: string;
  subtitle?: string;
  items: Record<string, unknown>[];
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  intent?: string;
  card?: AssistantCardPayload;
  actions?: AssistantAction[];
  suggestedFollowUps?: string[];
}

export interface AssistantConversation {
  id: string;
  userId: string;
  studentId: string;
  title: string;
  messages: AssistantMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AssistantChatResponseData {
  conversationId: string;
  detectedIntent: string;
  userMessage: AssistantMessage;
  message: AssistantMessage;
  suggestedFollowUps: string[];
  actions: AssistantAction[];
}
