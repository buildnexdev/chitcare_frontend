import type { ReactNode } from 'react';
import { PageHeader } from '../../../components/ui';
import type { NoticeLetter } from '../../../services/noticeReportService';
import { ReportCard } from '../enrollments/reportShared';

export function NoticeActions({
  onView,
  onBack,
  onMainMenu,
  loading,
  canPrint,
}: {
  onView: () => void;
  onBack: () => void;
  onMainMenu: () => void;
  loading?: boolean;
  canPrint?: boolean;
}) {
  return (
    <div className="d-flex flex-wrap gap-2 justify-content-end mt-3">
      <button
        type="button"
        className="btn btn-outline-dark btn-sm"
        onClick={() => window.print()}
        disabled={!canPrint}
      >
        Print
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={onView} disabled={loading}>
        {loading ? 'Loading…' : 'View'}
      </button>
      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onBack}>
        Go To Back
      </button>
      <button type="button" className="btn btn-success btn-sm" onClick={onMainMenu}>
        Go To Main Menu
      </button>
    </div>
  );
}

export function LetterPreview({
  letters,
  loading,
  emptyMessage = 'No letters found.',
}: {
  letters: NoticeLetter[];
  loading?: boolean;
  emptyMessage?: string;
}) {
  if (loading) {
    return <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>;
  }
  if (!letters.length) {
    return <div className="text-center text-muted py-3">{emptyMessage}</div>;
  }
  return (
    <div className="d-flex flex-column gap-4">
      {letters.map((letter, idx) => (
        <pre
          key={`${letter.chitReference}-${letter.ticketNumber}-${idx}`}
          className="p-3 mb-0 border rounded"
          style={{
            background: '#0b3d91',
            color: '#fff',
            whiteSpace: 'pre-wrap',
            fontFamily: 'Consolas, monospace',
            fontSize: 13,
          }}
        >
          {letter.letterText}
        </pre>
      ))}
    </div>
  );
}

export function NoticePageFrame({
  title,
  description,
  backTo,
  backLabel,
  formTitle,
  error,
  children,
  letters,
  generated,
  loading,
}: {
  title: string;
  description: string;
  backTo?: string;
  backLabel?: string;
  formTitle: string;
  error: string | null;
  children: ReactNode;
  letters: NoticeLetter[];
  generated: boolean;
  loading?: boolean;
}) {
  return (
    <div className="emp-list-page">
      <PageHeader
        title={title}
        description={description}
        backTo={backTo}
        backLabel={backLabel || 'Back'}
      />
      <ReportCard title={formTitle}>
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {children}
      </ReportCard>
      {generated ? (
        <ReportCard title="Letter Preview">
          <LetterPreview letters={letters} loading={loading} />
        </ReportCard>
      ) : null}
    </div>
  );
}
