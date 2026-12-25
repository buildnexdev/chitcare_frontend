/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description Default footer shown on every workspace page.
 */
import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { generalSettingsApi } from '../../services/generalSettingsService';
import '../../styles/footer.css';

const APP_VERSION = '0.0.1';

let companyNameCache = '';

export default function Footer() {
  const [companyName, setCompanyName] = useState(companyNameCache);

  useEffect(() => {
    let cancelled = false;
    void generalSettingsApi
      .get()
      .then((settings) => {
        if (cancelled) return;
        const nextName = settings.company.companyName || '';
        companyNameCache = nextName;
        setCompanyName(nextName);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const year = new Date().getFullYear();
  const label = companyName || '—';

  return (
    <footer className="app-footer" role="contentinfo">
      <div className="app-footer-inner">
        <p className="app-footer-left">
          {label} © {year} {label}. All rights reserved.
        </p>
        <p className="app-footer-right">
          Version {APP_VERSION}
          <span aria-hidden="true"> · </span>
          Developed by
          <Heart className="app-footer-heart" size={13} fill="currentColor" aria-hidden="true" />
          Buildnexdev Software Team
          <span aria-hidden="true"> · </span>
          <a href="https://buildnexdev.in" target="_blank" rel="noreferrer">
            buildnexdev.in
          </a>
        </p>
      </div>
    </footer>
  );
}
