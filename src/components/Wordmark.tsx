interface WordmarkProps {
  className?: string;
}

export function Wordmark({ className = '' }: WordmarkProps) {
  return (
    <span className={`wordmark ${className}`}>
      <span className="wordmark-dot" aria-hidden="true" />
      <span>nupura</span>
    </span>
  );
}
