/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the footer for the layouts admin layout.
 */
import { FileText, Gem, Tag } from 'lucide-react';
import '../../styles/footer.css';

/*
 * This function is used to define the FooterProps type.
*/
type FooterProps = {
  pageLabel?: string;
  version?: string;
};

const APP_VERSION = '0.0.1';

/*
 * This function is used to define the Footer type.
*/
export default function Footer({ pageLabel, version = APP_VERSION }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer" role="contentinfo">
      <div className="app-footer-inner">
        <div className="app-footer-left">
          <span className="app-footer-brand">
            <span className="app-footer-brand-icon" aria-hidden="true">
              <Gem size={12} />
            </span>
            Chit Solution
          </span>
          <span className="app-footer-copy">
            © {year}
            <a
              href="https://buildnexdev.in"
              target="_blank"
              rel="noreferrer"
              className="app-footer-link"
            >
              buildnexdev.in
            </a>
          </span>
        </div>

        <div className="app-footer-center">
          <span className="app-footer-live" title="System live">
            <span className="app-footer-live-dot" aria-hidden="true" />
            Live
          </span>
        </div>

        <div className="app-footer-right">
          {pageLabel ? (
            <span className="app-footer-chip">
              <FileText size={12} aria-hidden="true" />
              {pageLabel}
            </span>
          ) : null}
          <span className="app-footer-chip is-version">
            <Tag size={12} aria-hidden="true" />v{version}
          </span>
        </div>
      </div>
    </footer>
  );
}
