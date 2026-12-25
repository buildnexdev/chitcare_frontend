/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the notice shared for the reports notices.
 */
import type { ComponentType, ReactNode } from 'react';
import { jsPDF } from 'jspdf';
import { FileText, Mails, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import type { NoticeLetter } from '../../../services/noticeReportService';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportStat,
} from '../enrollments/reportShared';
import '../../../styles/notice-letters.css';

/*
 * This function is used to define the IconType type.
*/
type IconType = ComponentType<{ size?: number; strokeWidth?: number }>;

/*
 * This function is used to define the exportLettersPdf type.
*/
export function exportLettersPdf(title: string, letters: NoticeLetter[]) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const margin = 48;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const height = doc.internal.pageSize.getHeight();
  const lineHeight = 13;

  letters.forEach((letter, index) => {
    if (index > 0) doc.addPage();
    doc.setFont('courier', 'normal');
    doc.setFontSize(10);
    let y = margin;
    const lines = doc.splitTextToSize(String(letter.letterText ?? ''), width) as string[];
    lines.forEach((line) => {
      if (y > height - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += lineHeight;
    });
  });

  const fileName = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  doc.save(`${fileName || 'notice-letters'}.pdf`);
}

/*
 * This function is used to define the NoticeActions type.
*/
export function NoticeActions({
  onView,
  onBack,
  onMainMenu,
  loading,
  canPrint,
  onExportPdf,
  letters,
  whatsAppTitle = 'Notice Letters',
}: {
  onView: () => void;
  onBack: () => void;
  onMainMenu: () => void;
  loading?: boolean;
  canPrint?: boolean;
  onExportPdf?: () => void;
  letters?: NoticeLetter[];
  whatsAppTitle?: string;
}) {
  const sendWhatsApp = () => {
    const text = [
      `*${whatsAppTitle}*`,
      ...(letters ?? []).map((letter) => String(letter.letterText ?? '').trim()).filter(Boolean),
    ].join('\n\n');
    const clipped = text.length > 3500 ? `${text.slice(0, 3400)}\n…` : text;
    window.open(`https://wa.me/?text=${encodeURIComponent(clipped)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <ReportActions
      generating={loading}
      canPrint={Boolean(canPrint)}
      onExportPdf={onExportPdf}
      onSendWhatsApp={letters ? sendWhatsApp : undefined}
      onGenerate={onView}
      onBack={onBack}
      onMainMenu={onMainMenu}
    />
  );
}

/*
 * This function is used to define the LetterPreview type.
*/
export function LetterPreview({
  letters,
  loading,
  emptyMessage = 'No letters found for the selected filters.',
}: {
  letters: NoticeLetter[];
  loading?: boolean;
  emptyMessage?: string;
}) {
  if (loading) {
    return (
      <div className="rpt-empty">
        <div className="ui-inline-loader" role="status" aria-label="Loading">
          <span className="ui-loading-spinner-ring" aria-hidden="true" />
          <span>Preparing letters…</span>
        </div>
      </div>
    );
  }
  if (!letters.length) {
    return <div className="rpt-empty">{emptyMessage}</div>;
  }
  return (
    <div className="notice-letters">
      {letters.map((letter, idx) => (
        <article key={`${letter.chitReference}-${letter.ticketNumber}-${idx}`} className="notice-letter">
          <header className="notice-letter-head d-print-none">
            <span className="notice-letter-index">{idx + 1}</span>
            <span className="notice-letter-ref">
              <strong>{letter.chitReference || '—'}</strong>
              {letter.ticketNumber ? <span>Ticket {letter.ticketNumber}</span> : null}
            </span>
            <span className="notice-letter-name">{letter.subscriberName}</span>
            {letter.noticeDate ? (
              <span className="rpt-pill">{formatDate(letter.noticeDate)}</span>
            ) : null}
          </header>
          <pre className="notice-letter-body">{letter.letterText}</pre>
        </article>
      ))}
    </div>
  );
}

/*
 * This function is used to define the NoticePageFrame type.
*/
export function NoticePageFrame({
  title,
  description,
  icon,
  backTo,
  backLabel,
  formTitle,
  error,
  children,
  letters,
  generated,
  loading,
  subtitle,
}: {
  title: string;
  description: string;
  icon?: IconType;
  backTo?: string;
  backLabel?: string;
  formTitle: string;
  error: string | null;
  children: ReactNode;
  letters: NoticeLetter[];
  generated: boolean;
  loading?: boolean;
  subtitle?: ReactNode;
}) {
  const subscribers = new Set(letters.map((l) => l.chitReference).filter(Boolean)).size;

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title={title}
        description={description}
        icon={icon ?? Mails}
        backTo={backTo}
        backLabel={backLabel || 'Back'}
      />
      <ReportCard
        title="Letter Filters"
        subtitle={`Choose the options for the ${formTitle}, then click Generate to prepare the letters.`}
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {children}
      </ReportCard>
      {generated ? (
        <ReportCard title={`${formTitle} — Preview`} subtitle={subtitle} icon={FileText}>
          {!loading && letters.length > 0 ? (
            <div className="rpt-stats d-print-none">
              <ReportStat label="Letters" value={letters.length} tone="primary" />
              <ReportStat label="Chits" value={subscribers} />
            </div>
          ) : null}
          <LetterPreview letters={letters} loading={loading} />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and group above, then click Generate to preview the letters." />
      )}
    </div>
  );
}
