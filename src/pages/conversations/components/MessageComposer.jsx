import { forwardRef, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import clsx from 'clsx';

const MAX = 500;

const MessageComposer = forwardRef(({ onSend, disabled }, ref) => {
  const [value, setValue] = useState('');
  const taRef = useRef(null);

  const submit = (e) => {
    e?.preventDefault?.();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend?.(trimmed);
    setValue('');
    if (taRef.current) taRef.current.style.height = 'auto';
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const onInput = (e) => {
    setValue(e.target.value);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  };

  return (
    <form
      ref={ref}
      onSubmit={submit}
      className="flex items-end gap-2 p-3 border-t border-cream-100 bg-white/80 backdrop-blur-soft"
    >
      <textarea
        ref={taRef}
        rows={1}
        value={value}
        onChange={onInput}
        onKeyDown={onKeyDown}
        placeholder="Say something kind"
        maxLength={MAX}
        className="input-soft resize-none min-h-[44px] max-h-40 leading-snug"
        aria-label="Message"
      />
      <button
        type="submit"
        disabled={!value.trim() || disabled}
        className={clsx(
          'shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-pill',
          value.trim()
            ? 'bg-periwinkle-400 text-white hover:bg-periwinkle-500'
            : 'bg-cream-100 text-slate-400 cursor-not-allowed',
          'transition-colors duration-200',
        )}
        aria-label="Send"
      >
        <Send className="w-4 h-4" />
      </button>
      <span className="absolute bottom-1 right-16 text-[10px] text-slate-400 pointer-events-none">
        {value.length}/{MAX}
      </span>
    </form>
  );
});

MessageComposer.displayName = 'MessageComposer';
export default MessageComposer;
