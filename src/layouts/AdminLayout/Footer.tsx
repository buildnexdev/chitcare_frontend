import { Heart } from 'lucide-react';

type FooterProps = {
  pageLabel?: string;
  version?: string;
};

const APP_VERSION = '0.0.1';

export default function Footer({ pageLabel, version = APP_VERSION }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer" role="contentinfo">
      <div className="app-footer-inner">
        <div className="app-footer-left">
          <span className="app-footer-brand">Chit Solution</span>

          <span className="app-footer-meta">
            <span className="app-footer-copy">© {year} Developed by</span>
            <a
              href="https://buildnexdev.in"
              target="_blank"
              rel="noreferrer"
              className="app-footer-link"
            >
              buildnexdev.in
            </a>
          </span>

          <span className="app-footer-version">v{version}</span>

          <span className="app-footer-live" title="System live">
            <Heart size={12} className="app-footer-heart" fill="currentColor" aria-hidden="true" />
            <span>Live</span>
          </span>
        </div>

        {pageLabel ? (
          <div className="app-footer-right">
            <span className="app-footer-page">{pageLabel}</span>
          </div>
        ) : null}
      </div>
    </footer>
  );
}
