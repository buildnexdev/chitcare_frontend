/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the dcr summary page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Database, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type DcrSummaryLine,
} from '../../../services/collectionReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  exportReportExcel, sendReportWhatsApp,
  exportReportPdf,
  type ReportExportInput,
} from '../enrollments/reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSignatures,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/dcr-summary';

const amountKeys = [
  ['cash', 'Cash'],
  ['cheque', 'Cheque'],
  ['bpAdj', 'B.P. Adj & Adv'],
  ['sfCash', 'S.F. Cash'],
  ['sfCheque', 'S.F. Cheque'],
  ['sfAdj', 'S.F. Adj'],
  ['total', 'Total'],
] as const;

/*
 * This function is used to define the DcrSummaryPage type.
*/
export default function DcrSummaryPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [lines, setLines] = useState<DcrSummaryLine[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await collectionReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !date) {
      setError('Branch and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await collectionReportApi.dcrSummary({
        branchId: Number(branchId),
        date,
      });
      setLines(result.lines ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate DCR summary.'));
      setLines([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `D.C.R Summary — ${formatDate(date)}`,
    fileName: `dcr-summary-${branchName || branchId}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date', formatDate(date)],
    ],
    columns: [
      { header: 'Description' },
      ...amountKeys.map(([, label]) => ({ header: label, align: 'right' as const })),
    ],
    rows: lines.map((line) => [line.description, ...amountKeys.map(([key]) => money(line[key]))]),
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="D.C.R Summary"
        description="Summary of the day's collections by type and payment mode."
        icon={Database}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and date, then generate the summary."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Select branch</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && lines.length > 0}
          onExportPdf={() => exportReportPdf(exportInput())}
          onExportExcel={() => exportReportExcel(exportInput())}
          onSendWhatsApp={() => sendReportWhatsApp(exportInput())}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard
          title={`D.C.R Summary — ${formatDate(date)}`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Date <strong>{formatDate(date)}</strong>
            </>
          }
          icon={ClipboardList}
        >
          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Description</th>
                  {amountKeys.map(([key, label]) => (
                    <th key={key} className="text-end">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={9}
                  loading={loading}
                  empty={lines.length === 0}
                  emptyText="No collections found for the selected date."
                />
                {!loading &&
                  lines.map((line, index) => (
                    <tr key={line.description} className={line.bold ? 'rpt-row-total' : undefined}>
                      <td className="is-center">{index + 1}</td>
                      <td>{line.description}</td>
                      {amountKeys.map(([key]) => (
                        <td key={key} className={`text-end${key === 'total' ? ' fw-semibold' : ''}`}>
                          {money(line[key])}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the D.C.R summary." />
      )}
    </div>
  );
}
