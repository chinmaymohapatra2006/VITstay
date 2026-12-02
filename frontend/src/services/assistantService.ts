import { AssistantChatResponseData, AssistantConversation } from '../types/assistant';
import { apiRequest } from './apiClient';

export const assistantService = {
  createConversation(): Promise<{ conversation: AssistantConversation }> {
    return apiRequest<{ conversation: AssistantConversation }>('/assistant/conversations', {
      method: 'POST',
    });
  },

  getConversation(id: string): Promise<{ conversation: AssistantConversation }> {
    return apiRequest<{ conversation: AssistantConversation }>(
      `/assistant/conversations/${encodeURIComponent(id)}`
    );
  },

  deleteConversation(id: string): Promise<{ deleted: boolean }> {
    return apiRequest<{ deleted: boolean }>(
      `/assistant/conversations/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
      }
    );
  },

  sendMessage(
    message: string,
    conversationId?: string
  ): Promise<AssistantChatResponseData> {
    return apiRequest<AssistantChatResponseData>('/assistant/chat', {
      method: 'POST',
      body: {
        message,
        ...(conversationId ? { conversationId } : {}),
      },
    });
  },
};
