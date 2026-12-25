export function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error">
      <p role="alert">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
