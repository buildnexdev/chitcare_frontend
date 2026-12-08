type FooterProps = {
  pageLabel?: string;
  version?: string;
};

export default function Footer({ pageLabel, version }: FooterProps) {
  const year = new Date().getFullYear();
  const pageTitle = version ? `Version ${version}` : pageLabel || 'Chit Solution';

  return (
    <footer className="app-footer" role="contentinfo">
      <div className="app-footer-inner">
        <div className="app-footer-left">
          <span className="app-footer-copy">© {year} BuildNexDev</span>
          <span className="app-footer-sep" aria-hidden="true">
            |
          </span>
          <span className="app-footer-rights">All rights reserved</span>
        </div>
        <div className="app-footer-right">
          <span className="app-footer-page">{pageTitle}</span>
        </div>
      </div>
    </footer>
  );
}
