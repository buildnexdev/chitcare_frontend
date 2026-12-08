type LoadingSpinnerProps = {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  fullPage?: boolean;
  className?: string;
};

export default function LoadingSpinner({
  label = 'Loading…',
  size = 'md',
  fullPage = false,
  className = '',
}: LoadingSpinnerProps) {
  return (
    <div
      className={`ui-loading-spinner ui-loading-spinner--${size}${
        fullPage ? ' is-fullpage' : ''
      } ${className}`.trim()}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="ui-loading-spinner-orbit" aria-hidden="true">
        <span className="ui-loading-spinner-ring" />
        <span className="ui-loading-spinner-dot" />
      </div>
      {label ? <span className="ui-loading-spinner-label">{label}</span> : null}
    </div>
  );
}
