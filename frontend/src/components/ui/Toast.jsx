export default function Toast({ message, variant = 'success', onDismiss }) {
  if (!message) return null;

  return (
    <div className={`toast toast-${variant}`} role="status" aria-live="polite">
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="toast-close"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          ×
        </button>
      )}
    </div>
  );
}
