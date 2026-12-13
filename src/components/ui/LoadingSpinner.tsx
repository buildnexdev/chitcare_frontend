type LoadingSpinnerProps = {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  fullPage?: boolean;
  overlay?: boolean;
  className?: string;
};

export default function LoadingSpinner({
  label = 'Loading…',
  size = 'md',
  fullPage = false,
  overlay = false,
  className = '',
}: LoadingSpinnerProps) {
  const spinner = (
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
        <span className="ui-loading-spinner-ring ui-loading-spinner-ring--outer" />
        <span className="ui-loading-spinner-dot" />
      </div>
      {label ? <span className="ui-loading-spinner-label">{label}</span> : null}
    </div>
  );

  if (overlay) {
    return <div className="ui-page-loading-overlay">{spinner}</div>;
  }

  return spinner;
}
