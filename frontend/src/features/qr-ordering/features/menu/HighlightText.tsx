import { Fragment } from 'react';

export interface HighlightTextProps {
  text: string;
  query?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function HighlightText({ text, query }: HighlightTextProps) {
  const trimmed = query?.trim();
  if (!trimmed) return <>{text}</>;

  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, 'gi');
  const parts = text.split(regex);
  if (parts.length <= 1) return <>{text}</>;

  const lowerTarget = trimmed.toLowerCase();

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === lowerTarget ? (
          <mark
            key={index}
            className="rounded-[4px] bg-qr-accent-100 px-0.5 font-medium text-qr-ink-primary dark:bg-qr-accent-900/70 dark:text-qr-ink-primary"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}
