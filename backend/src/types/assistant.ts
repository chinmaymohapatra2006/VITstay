export type AssistantIntent =
  | 'greeting'
  | 'thanks'
  | 'farewell'
  | 'profile_info'
  | 'room_info'
  | 'roommates_info'
  | 'room_change_status'
  | 'room_change_guidance'
  | 'mess_menu'
  | 'mess_timings'
  | 'mess_search'
  | 'mess_feedback_guidance'
  | 'complaints_list'
  | 'complaint_detail'
  | 'complaint_issue_guidance'
  | 'leave_status'
  | 'leave_guidance'
  | 'visitor_status'
  | 'visitor_guidance'
  | 'announcements'
  | 'notifications_info'
  | 'hostel_services'
  | 'hostel_rules'
  | 'unknown';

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
  intent?: AssistantIntent;
  card?: AssistantCardPayload;
  actions?: AssistantAction[];
  suggestedFollowUps?: string[];
}

export interface AssistantContextState {
  lastIntent?: AssistantIntent;
  lastEntity?: {
    day?: string;
    mealType?: 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';
    ticketCode?: string;
    statusFilter?: string;
    importantOnly?: boolean;
    category?: string;
    issueCategory?: string;
  };
  pendingConfirmation?: {
    actionType: string;
    summary: string;
    payload: Record<string, unknown>;
  } | null;
}

export interface AssistantConversation {
  id: string;
  userId: string;
  studentId: string;
  title: string;
  messages: AssistantMessage[];
  context: AssistantContextState;
  createdAt: string;
  updatedAt: string;
}
