type BrandLogoProps = {
  variant?: 'full' | 'mark' | 'wide' | 'lockup';
  className?: string;
  alt?: string;
};

const SRC = '/brand/chit-solution-logo.png';

export default function BrandLogo({
  variant = 'full',
  className = '',
  alt = 'Chit Solution — Chit Fund ERP',
}: BrandLogoProps) {
  if (variant === 'lockup') {
    return (
      <span className={`brand-lockup${className ? ` ${className}` : ''}`}>
        <img
          src={SRC}
          alt=""
          aria-hidden="true"
          className="brand-lockup-emblem"
          decoding="async"
        />
        <span className="brand-lockup-copy">
          <span className="brand-lockup-name">
            <span className="brand-lockup-chit">Chit</span>{' '}
            <span className="brand-lockup-solution">Solution</span>
          </span>
          <span className="brand-lockup-tag">Chit Fund ERP</span>
        </span>
      </span>
    );
  }

  return (
    <img
      src={SRC}
      alt={alt}
      className={`brand-logo brand-logo--${variant}${className ? ` ${className}` : ''}`}
      decoding="async"
    />
  );
}
