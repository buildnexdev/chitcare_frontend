/**
 * Shared transaction-entry chrome for Suite File pages.
 */
import { UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../components/ui';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';

export type SuitFileInfoSection = {
  title: string;
  lines: Array<[string, string]>;
};

export function SuitFileEntryState({
  loading,
  error,
  label,
}: {
  loading: boolean;
  error: string | null;
  label: string;
}) {
  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      {loading ? (
        <div className="legal-entry-state">
          <LoadingSpinner label={label} size="sm" />
        </div>
      ) : (
        <div className="cg-entry-alert">{error}</div>
      )}
    </div>
  );
}

export function SuitFileEntryTitle({
  icon,
  title,
  entity,
  codeLabel,
  recordId,
}: {
  icon: ReactNode;
  title: string;
  entity?: string;
  codeLabel?: string;
  recordId?: number | null;
}) {
  return (
    <div className="entry-titlebar">
      <h2 className="cg-entry-title">
        <span className="cg-entry-title-line" aria-hidden="true" />
        {icon}
        <span>{title}</span>
        <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
      </h2>
      {entity && codeLabel ? (
        <EntryUniqueCode entity={entity} label={codeLabel} recordId={recordId} />
      ) : null}
    </div>
  );
}

export function SuitFileEntrySide({
  sections,
  children,
}: {
  sections: SuitFileInfoSection[];
  children?: ReactNode;
}) {
  return (
    <aside className="rc-entry-side">
      {sections.map((section) => (
        <section key={section.title}>
          <h3 className="cg-entry-section-head">
            <UserRound size={15} aria-hidden="true" />
            {section.title}
          </h3>
          <div className="rc-side-card rc-refund-info">
            {section.lines.map(([label, value]) => (
              <div className="rc-refund-line" key={`${section.title}-${label}`}>
                <span>{label}</span>
                <strong style={{ whiteSpace: 'pre-wrap' }}>{value || '—'}</strong>
              </div>
            ))}
          </div>
        </section>
      ))}
      {children}
    </aside>
  );
}

export function SuitFileInfoPanel({
  title = 'Member Information',
  lines,
}: {
  title?: string;
  lines: Array<[string, string]>;
}) {
  return <SuitFileEntrySide sections={[{ title, lines }]} />;
}
