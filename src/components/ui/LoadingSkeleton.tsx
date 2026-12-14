/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the loading skeleton for the components ui.
 */
import LoadingSpinner from './LoadingSpinner';

/*
 * This function is used to define the LoadingSkeletonProps type.
*/
type LoadingSkeletonProps = {
  rows?: number;
  variant?: 'lines' | 'cards' | 'spinner';
  cardCount?: number;
  className?: string;
  label?: string;
};

/*
 * This function is used to define the LoadingSkeleton type.
*/
export default function LoadingSkeleton({
  rows = 4,
  variant = 'spinner',
  cardCount = 4,
  className = '',
  label = 'Loading…',
}: LoadingSkeletonProps) {
  if (variant === 'spinner') {
    return <LoadingSpinner label={label} fullPage className={className} />;
  }

  if (variant === 'cards') {
    return (
      <div className={`row g-3 ${className}`.trim()}>
        <div className="col-12">
          <LoadingSpinner label={label} size="sm" />
        </div>
        {Array.from({ length: cardCount }).map((_, index) => (
          <div key={index} className="col-6 col-md-4 col-xl-3">
            <div className="ui-skeleton-card">
              <div className="ui-skeleton">
                <div className="ui-skeleton-line" style={{ width: '45%' }} />
                <div className="ui-skeleton-line lg" style={{ width: '60%' }} />
                <div className="ui-skeleton-line" style={{ width: '35%' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={className.trim()}>
      <LoadingSpinner label={label} size="sm" />
      <div className="ui-skeleton" aria-busy="true" aria-label={label}>
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className={`ui-skeleton-line${index === 0 ? ' md' : ''}`}
            style={{ width: `${index % 2 === 0 ? 88 : 64}%` }}
          />
        ))}
      </div>
    </div>
  );
}
