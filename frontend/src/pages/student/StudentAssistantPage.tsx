import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw, Sparkles } from 'lucide-react';
import { AssistantHeader } from '../../components/assistant/AssistantHeader';
import { ChatInput } from '../../components/assistant/ChatInput';
import { ChatMessage } from '../../components/assistant/ChatMessage';
import { SuggestedPrompts } from '../../components/assistant/SuggestedPrompts';
import { TypingIndicator } from '../../components/assistant/TypingIndicator';
import { Button, ConfirmDialog, DashboardSkeleton, ErrorState } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { assistantService } from '../../services/assistantService';
import { AssistantMessage } from '../../types/assistant';

export function StudentAssistantPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [initializing, setInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<{ message: string; lastFailedPrompt: string } | null>(
    null
  );
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const startFreshConversation = useCallback(async (showStartedToast = false) => {
    setInitializing(true);
    setInitError(null);
    setChatError(null);
    try {
      const res = await assistantService.createConversation();
      setConversationId(res.conversation.id);
      setMessages(res.conversation.messages);
      if (showStartedToast) {
        showToast({
          variant: 'info',
          title: 'New conversation started',
          description: 'Assistant context has been reset.',
        });
      }
    } catch (err) {
      setInitError(err instanceof Error ? err.message : 'Unable to start VITStay Assistant.');
    } finally {
      setInitializing(false);
    }
  }, [showToast]);

  useEffect(() => {
    void startFreshConversation(false);
  }, [startFreshConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSendText = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || sending) return;

      setChatError(null);
      setInputValue('');
      const optimisticUserMsg: AssistantMessage = {
        id: `temp-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);
      setSending(true);

      try {
        const res = await assistantService.sendMessage(trimmed, conversationId);
        setConversationId(res.conversationId);
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== optimisticUserMsg.id),
          res.userMessage,
          res.message,
        ]);
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : 'Unable to reach VITStay Assistant right now.';
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
        setInputValue(trimmed);
        setChatError({ message: errMsg, lastFailedPrompt: trimmed });
      } finally {
        setSending(false);
      }
    },
    [conversationId, sending]
  );

  const handleNewConversation = async () => {
    if (sending) return;
    await startFreshConversation(true);
  };

  const handleConfirmClear = async () => {
    setClearConfirmOpen(false);
    if (conversationId) {
      try {
        await assistantService.deleteConversation(conversationId);
      } catch {
        // Proceed with fresh conversation regardless
      }
    }
    await startFreshConversation(true);
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  if (initializing) {
    return <DashboardSkeleton />;
  }

  if (initError) {
    return (
      <ErrorState
        title="Unable to initialize VITStay Assistant"
        message={initError}
        onRetry={() => void startFreshConversation(false)}
      />
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[540px] max-h-[840px] rounded-2xl border border-slate-200 bg-slate-50 shadow-card overflow-hidden">
      <AssistantHeader
        onNewConversation={() => void handleNewConversation()}
        onRequestClear={() => setClearConfirmOpen(true)}
        hasUserMessages={hasUserMessages}
        isLoading={sending}
      />

      {/* Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-5">
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            studentInitials={user?.avatarInitials || 'ST'}
            onFollowUpClick={(prompt) => void handleSendText(prompt)}
            disabled={sending}
          />
        ))}

        {/* Suggested Prompt Cards on fresh conversation */}
        {!hasUserMessages && !sending && (
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Try asking VITStay Assistant</span>
            </div>
            <SuggestedPrompts
              onSelectPrompt={(q) => void handleSendText(q)}
              disabled={sending}
            />
          </div>
        )}

        {sending && <TypingIndicator />}

        {chatError && (
          <div
            role="alert"
            className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{chatError.message}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void handleSendText(chatError.lastFailedPrompt)}
            >
              Retry
            </Button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSend={() => void handleSendText(inputValue)}
        isLoading={sending}
      />

      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => void handleConfirmClear()}
        title="Clear current conversation?"
        message="This will clear the current chat history and reset the assistant's follow-up context. Your hostel records remain unchanged."
        confirmLabel="Clear Chat"
        variant="danger"
      />
    </div>
  );
}
