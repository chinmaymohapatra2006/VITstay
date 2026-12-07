import React, { useEffect, useRef } from 'react';
import { Send } from 'lucide-react';
import { Button } from '../ui';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;
}

export function ChatInput({ value, onChange, onSend, isLoading }: ChatInputProps) {
  const canSend = value.trim().length > 0 && !isLoading;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  return (
    <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6 rounded-b-2xl">
      <div className="flex items-end gap-2.5">
        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            maxLength={1000}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Ask about your room, mess menu, complaints, visitors, or outpass..."
            aria-label="Message VITStay Assistant"
            className="w-full resize-none overflow-y-auto rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 max-h-32"
          />
        </div>
        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={!canSend}
          isLoading={isLoading}
          onClick={onSend}
          aria-label="Send message"
          leftIcon={<Send className="h-4 w-4" />}
        >
          <span className="hidden sm:inline">Send</span>
        </Button>
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
        <span>Press Enter to send • Shift+Enter for new line</span>
        <span>{value.length}/1000</span>
      </div>
    </div>
  );
}
