export default function Input({
  id,
  label,
  error = '',
  hint = '',
  rightSlot = null,
  className = '',
  ...props
}) {
  return (
    <div className={`form-group ${className}`.trim()}>
      {label && <label htmlFor={id}>{label}</label>}
      <div className="input-wrapper">
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`ui-input ${rightSlot ? 'ui-input-with-slot' : ''} ${
            error ? 'ui-input-error' : ''
          }`.trim()}
          {...props}
        />
        {rightSlot && <div className="input-slot">{rightSlot}</div>}
      </div>
      {error && (
        <span id={`${id}-error`} className="field-hint field-hint-error" role="alert">
          {error}
        </span>
      )}
      {!error && hint && (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      )}
    </div>
  );
}
