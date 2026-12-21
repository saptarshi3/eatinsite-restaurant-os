import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { cn } from '@/features/qr-ordering/lib/cn';

const CODE_LENGTH = 6;

export interface JoinCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  error?: string | null;
  shakeKey?: number;
}

function sanitizeCode(raw: string): string {
  return raw
    .replace(/[^A-Za-z2-9]/g, '')
    .toUpperCase()
    .slice(0, CODE_LENGTH);
}

export function JoinCodeInput({
  value,
  onChange,
  onComplete,
  disabled = false,
  error,
  shakeKey = 0,
}: JoinCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const controls = useAnimationControls();
  const prefersReducedMotion = useReducedMotion();

  const normalized = sanitizeCode(value);
  const chars = Array.from({ length: CODE_LENGTH }, (_, idx) => normalized[idx] ?? '');

  useEffect(() => {
    if (shakeKey <= 0 || prefersReducedMotion) return;
    void controls.start({
      x: [0, -10, 10, -7, 7, -3, 3, 0],
      transition: { duration: 0.42, ease: 'easeInOut' },
    });
  }, [shakeKey, controls, prefersReducedMotion]);

  const focusBox = (index: number) => {
    const clamped = Math.max(0, Math.min(CODE_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const commitChars = (nextChars: string[], nextFocusIndex?: number) => {
    const joined = nextChars.join('').slice(0, CODE_LENGTH);
    onChange(joined);
    if (typeof nextFocusIndex === 'number') {
      focusBox(nextFocusIndex);
    }
    if (joined.length === CODE_LENGTH && joined !== normalized) {
      onComplete?.(joined);
    }
  };

  const handleBoxChange = (index: number, rawInput: string) => {
    if (disabled) return;
    const cleaned = rawInput.replace(/[^A-Za-z2-9]/g, '').toUpperCase();

    if (!cleaned) {
      const next = [...chars];
      next[index] = '';
      commitChars(next);
      return;
    }

    if (cleaned.length > 1) {
      // Handle autofill or multi-character input
      const next = [...chars];
      const startIndex = cleaned.length >= CODE_LENGTH ? 0 : index;
      for (let offset = 0; offset < cleaned.length && startIndex + offset < CODE_LENGTH; offset++) {
        next[startIndex + offset] = cleaned[offset] ?? '';
      }
      const nextFocus = Math.min(CODE_LENGTH - 1, startIndex + cleaned.length);
      commitChars(next, nextFocus);
      return;
    }

    const next = [...chars];
    next[index] = cleaned;
    const nextFocus = index < CODE_LENGTH - 1 ? index + 1 : index;
    commitChars(next, nextFocus);
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (chars[index]) {
        const next = [...chars];
        next[index] = '';
        commitChars(next, index);
      } else if (index > 0) {
        const next = [...chars];
        next[index - 1] = '';
        commitChars(next, index - 1);
      }
      return;
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
      return;
    }

    if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index: number, e: ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    const pasted = sanitizeCode(e.clipboardData.getData('text'));
    if (!pasted) return;

    e.preventDefault();
    const next = [...chars];
    const startIndex = pasted.length >= CODE_LENGTH ? 0 : index;
    for (let offset = 0; offset < pasted.length && startIndex + offset < CODE_LENGTH; offset++) {
      next[startIndex + offset] = pasted[offset] ?? '';
    }
    const lastFilled = Math.min(CODE_LENGTH - 1, startIndex + pasted.length - 1);
    const nextFocus =
      startIndex + pasted.length < CODE_LENGTH ? startIndex + pasted.length : lastFilled;
    commitChars(next, nextFocus);
  };

  return (
    <motion.div
      animate={controls}
      className="flex items-center justify-center gap-2 sm:gap-2.5"
      role="group"
      aria-label="6-character table join code"
    >
      {chars.map((char, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoCorrect="off"
          spellCheck={false}
          maxLength={CODE_LENGTH}
          disabled={disabled}
          value={char}
          aria-label={`Join code character ${index + 1} of ${CODE_LENGTH}`}
          aria-invalid={Boolean(error)}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => handleBoxChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          className={cn(
            'h-14 w-full max-w-[48px] rounded-qr-control border bg-qr-surface text-center',
            'font-mono text-[20px] font-semibold uppercase tracking-wider text-qr-ink-primary',
            'shadow-sm transition-all duration-150',
            'focus:border-qr-accent focus:outline-none focus:ring-2 focus:ring-qr-accent/25',
            'disabled:cursor-not-allowed disabled:opacity-50',
            error
              ? 'border-qr-semantic-danger bg-qr-semantic-danger-soft/20'
              : char
                ? 'border-qr-accent/60 bg-qr-accent-soft'
                : 'border-qr-hairline-strong',
          )}
        />
      ))}
    </motion.div>
  );
}
