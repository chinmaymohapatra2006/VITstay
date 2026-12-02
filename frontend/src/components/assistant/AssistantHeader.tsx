import { Bot, MessageSquarePlus, Trash2 } from 'lucide-react';
import { Button } from '../ui';

interface AssistantHeaderProps {
  onNewConversation: () => void;
  onRequestClear: () => void;
  hasUserMessages: boolean;
  isLoading: boolean;
}

export function AssistantHeader({
  onNewConversation,
  onRequestClear,
  hasUserMessages,
  isLoading,
}: AssistantHeaderProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 rounded-t-2xl">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-sm">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-slate-900 tracking-tight">
              VITStay Assistant
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>Intent Agent Ready</span>
            </span>
          </div>
          <p className="text-xs text-slate-500">Your smart hostel companion</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
          onClick={onNewConversation}
          disabled={isLoading}
        >
          New Chat
        </Button>
        {hasUserMessages && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
            onClick={onRequestClear}
            disabled={isLoading}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
