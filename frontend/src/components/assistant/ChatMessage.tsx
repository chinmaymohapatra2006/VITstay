import React from 'react';
import { ArrowRight, Bot, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AssistantMessage } from '../../types/assistant';
import { Avatar } from '../ui';
import { AssistantResponseCard } from './AssistantResponseCard';

interface ChatMessageProps {
  message: AssistantMessage;
  studentInitials: string;
  onFollowUpClick: (prompt: string) => void;
  disabled?: boolean;
}

function renderFormattedLine(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ChatMessage({
  message,
  studentInitials,
  onFollowUpClick,
  disabled = false,
}: ChatMessageProps) {
  const navigate = useNavigate();
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex items-end justify-end gap-2.5">
        <div className="max-w-[85%] sm:max-w-[75%] space-y-1">
          <div className="rounded-2xl rounded-br-sm bg-indigo-700 px-4 py-2.5 text-sm text-white shadow-sm whitespace-pre-wrap">
            {message.content}
          </div>
          <p className="text-right text-[11px] text-slate-400">
            {formatMessageTime(message.timestamp)}
          </p>
        </div>
        <Avatar initials={studentInitials} size="sm" tone="indigo" />
      </div>
    );
  }

  const lines = message.content.split('\n');

  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 mt-0.5">
        <Bot className="h-4 w-4" />
      </div>

      <div className="min-w-0 max-w-[90%] sm:max-w-[80%] space-y-1">
        <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-card">
          <div className="space-y-1.5 leading-relaxed">
            {lines.map((line, i) =>
              line.trim() === '' ? (
                <div key={i} className="h-1" />
              ) : (
                <p key={i}>{renderFormattedLine(line)}</p>
              )
            )}
          </div>

          {message.card && <AssistantResponseCard card={message.card} />}

          {message.actions && message.actions.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-2.5">
              {message.actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (action.type === 'navigate' && action.targetRoute) {
                      navigate(action.targetRoute);
                    } else if (action.type === 'query' && action.promptText) {
                      onFollowUpClick(action.promptText);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors disabled:opacity-50"
                >
                  <span>{action.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}

          {message.suggestedFollowUps && message.suggestedFollowUps.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {message.suggestedFollowUps.map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  disabled={disabled}
                  onClick={() => onFollowUpClick(followUp)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors disabled:opacity-50"
                >
                  <Sparkles className="h-3 w-3 text-indigo-500" />
                  <span>{followUp}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-400 pl-1">
          VITStay Assistant • {formatMessageTime(message.timestamp)}
        </p>
      </div>
    </div>
  );
}
