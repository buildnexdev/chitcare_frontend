/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the honored cheque register page for the reports cheques.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, SlidersHorizontal, Wallet } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  chequeReportApi,
  type ChequeReportLookups,
  type HonoredChequeRow,
} from '../../../services/chequeReportService';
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
  ReportStat,
  ReportTableState,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/cheques/honored-cheque-register';

/*
 * This function is used to define the HonoredChequeRegisterPage type.
*/
export default function HonoredChequeRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<ChequeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<HonoredChequeRow[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await chequeReportApi.lookups();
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
  const total = useMemo(() => rows.reduce((n, r) => n + Number(r.amount || 0), 0), [rows]);
  const bankCount = useMemo(() => new Set(rows.map((r) => r.bank).filter(Boolean)).size, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await chequeReportApi.honoredRegister({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate honored cheque register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Honored Cheque Register',
    fileName: `honored-cheque-register-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Receipt No' },
      { header: 'Receipt Date' },
      { header: 'Chit Ref' },
      { header: 'Amount', align: 'right' },
      { header: 'Deposit Date' },
      { header: 'Honored Date' },
      { header: 'Cheque No' },
      { header: 'Bank' },
      { header: 'Bank Branch' },
    ],
    rows: rows.map((row) => [
      row.receiptNo,
      formatDate(row.receiptDate),
      row.chitRef,
      money(row.amount),
      formatDate(row.depDate),
      formatDate(row.hrDate),
      row.chequeNo,
      row.bank,
      row.branch,
    ]),
    footer: ['Total', '', '', money(total), '', '', '', '', ''],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Honored Cheque Register"
        description="Cheques that were deposited and cleared successfully."
        icon={BadgeCheck}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and period, then generate the register."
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
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && rows.length > 0}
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
          title="Cheque Clearance Statement"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange}
            </>
          }
          icon={Wallet}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Cheques" value={rows.length} />
              <ReportStat label="Banks" value={bankCount} />
              <ReportStat label="Cleared Amount" value={money(total)} tone="success" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Receipt No</th>
                  <th>Receipt Date</th>
                  <th>Chit Ref</th>
                  <th className="text-end">Amount</th>
                  <th>Deposit Date</th>
                  <th>Honored Date</th>
                  <th>Cheque No</th>
                  <th>Bank</th>
                  <th>Bank Branch</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No honored cheques for the selected period."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.receiptNo}-${row.chequeNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td className="fw-semibold">{row.receiptNo}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td>{row.chitRef}</td>
                      <td className="text-end fw-semibold">{money(row.amount)}</td>
                      <td>{formatDate(row.depDate)}</td>
                      <td>
                        <span className="rpt-pill rpt-pill--success">{formatDate(row.hrDate)}</span>
                      </td>
                      <td>{row.chequeNo}</td>
                      <td>{row.bank || '—'}</td>
                      <td>{row.branch || '—'}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={4}>Total</td>
                    <td className="text-end">{money(total)}</td>
                    <td colSpan={6} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the honored cheque register." />
      )}
    </div>
  );
}
