/**
 * @author: [buildnexdev.in]
 * @description: This page displays the cheque return statement.
 * @version: 1.0.0
 * @since: 2026-12-11
*/
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SlidersHorizontal, Undo2, Wallet } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  chequeReportApi,
  type ChequeReportLookups,
  type ReturnedChequeRow,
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

const PAGE_PATH = '/reports/cheques/cheque-return-statement';

/*
 * This function is used to define the ChequeReturnStatementPage type.
*/
export default function ChequeReturnStatementPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<ChequeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [reportOrder, setReportOrder] = useState('Date');
  const [rows, setRows] = useState<ReturnedChequeRow[]>([]);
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
  const subscriberCount = useMemo(
    () => new Set(rows.map((r) => r.chitReference).filter(Boolean)).size,
    [rows]
  );

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await chequeReportApi.returnStatement({
        branchId: Number(branchId),
        dateRange,
        reportOrder,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate cheque return statement.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Cheque Return Statement',
    fileName: `cheque-return-statement-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date Range', dateRange],
      ['Order', reportOrder],
    ],
    columns: [
      { header: 'Return Date' },
      { header: 'Bank' },
      { header: 'Bank Branch' },
      { header: 'Cheque No' },
      { header: 'Amount', align: 'right' },
      { header: 'Chit Reference' },
      { header: 'Subscriber' },
      { header: 'Receipt No' },
      { header: 'Receipt Date' },
    ],
    rows: rows.map((row) => [
      formatDate(row.returnDate),
      row.bank,
      row.branch,
      row.chequeNo,
      money(row.amount),
      row.chitReference,
      row.subName,
      row.receiptNo,
      formatDate(row.receiptDate),
    ]),
    footer: ['Total', '', '', '', money(total), '', '', '', ''],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Cheque Return Statement"
        description="Cheques returned unpaid by the bank, with the receipts they bounced against."
        icon={Undo2}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, period and order, then generate the statement."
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
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Report Order</label>
            <select className="form-select" value={reportOrder} onChange={(e) => setReportOrder(e.target.value)}>
              {(lookups?.reportOrders ?? ['Date', 'Bank', 'Cheque No', 'Amount']).map((item) => (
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
          title="Cheque Return Report"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {dateRange} · Ordered by {reportOrder}
            </>
          }
          icon={Wallet}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Returned Cheques" value={rows.length} tone="warning" />
              <ReportStat label="Chits Affected" value={subscriberCount} />
              <ReportStat label="Returned Amount" value={money(total)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Return Date</th>
                  <th>Bank</th>
                  <th>Bank Branch</th>
                  <th>Cheque No</th>
                  <th className="text-end">Amount</th>
                  <th>Chit Reference</th>
                  <th>Subscriber</th>
                  <th>Receipt No</th>
                  <th>Receipt Date</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No returned cheques for the selected period."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.chequeNo}-${row.receiptNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>
                        <span className="rpt-pill rpt-pill--warning">{formatDate(row.returnDate)}</span>
                      </td>
                      <td>{row.bank || '—'}</td>
                      <td>{row.branch || '—'}</td>
                      <td className="fw-semibold">{row.chequeNo}</td>
                      <td className="text-end fw-semibold">{money(row.amount)}</td>
                      <td>{row.chitReference}</td>
                      <td>{row.subName}</td>
                      <td>{row.receiptNo}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={5}>Total</td>
                    <td className="text-end">{money(total)}</td>
                    <td colSpan={5} />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and period above, then click Generate to view the cheque return statement." />
      )}
    </div>
  );
}
