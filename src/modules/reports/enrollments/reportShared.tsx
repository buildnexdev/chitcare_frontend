import type { ReactNode } from 'react';

export const money = (value: number | null | undefined) =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

export const todayIso = () => new Date().toISOString().slice(0, 10);

type ReportActionsProps = {
  onGenerate: () => void;
  onBack: () => void;
  onMainMenu: () => void;
  generating?: boolean;
};

export function ReportActions({
  onGenerate,
  onBack,
  onMainMenu,
  generating,
}: ReportActionsProps) {
  return (
    <div className="d-flex flex-wrap gap-2 justify-content-center my-3">
      <button type="button" className="btn btn-primary px-4" onClick={onGenerate} disabled={generating}>
        {generating ? (
          <>
            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
            Generating…
          </>
        ) : (
          'Generate'
        )}
      </button>
      <button type="button" className="btn btn-outline-secondary px-4" onClick={onBack}>
        Go To Back
      </button>
      <button type="button" className="btn btn-success px-4" onClick={onMainMenu}>
        Go To Main Menu
      </button>
      <button type="button" className="btn btn-outline-dark px-4" onClick={() => window.print()}>
        Print
      </button>
    </div>
  );
}

export function ReportSignatures() {
  return (
    <div className="row text-center mt-4 pt-3 border-top small">
      <div className="col-4">
        <div className="pt-4">________________</div>
        <div>Accountant</div>
      </div>
      <div className="col-4">
        <div className="pt-4">________________</div>
        <div>Br. Manager</div>
      </div>
      <div className="col-4">
        <div className="pt-4">________________</div>
        <div>Managing Director</div>
      </div>
    </div>
  );
}

export function ReportCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="role-table-wrap p-3 mb-3">
      <h3 className="h6 mb-3 text-uppercase fw-bold text-center">{title}</h3>
      {children}
    </div>
  );
}
