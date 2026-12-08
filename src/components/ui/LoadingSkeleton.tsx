type LoadingSkeletonProps = {
  rows?: number;
  variant?: 'lines' | 'cards';
  cardCount?: number;
  className?: string;
};

export default function LoadingSkeleton({
  rows = 4,
  variant = 'lines',
  cardCount = 4,
  className = '',
}: LoadingSkeletonProps) {
  if (variant === 'cards') {
    return (
      <div className={`row g-3 ${className}`.trim()}>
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
    <div className={`ui-skeleton ${className}`.trim()} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className={`ui-skeleton-line${index === 0 ? ' md' : ''}`}
          style={{ width: `${index % 2 === 0 ? 88 : 64}%` }}
        />
      ))}
    </div>
  );
}
