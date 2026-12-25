/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the advance receipt collection adjustments page for the reports new reports.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, SlidersHorizontal, WalletCards } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import type { CompanyInfo } from '../../../services/accountReportService';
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
  todayIso,
} from '../enrollments/reportShared';
import { CompanyReportHeader } from '../accounts/accountsReportShared';

const PAGE_PATH = '/reports/new-reports/advance-receipt-collection-adjustments';

/*
 * This function is used to define the optionalMoney type.
*/
const optionalMoney = (value: number) => (value ? money(value) : '');

/*
 * This function is used to define the AdvanceReceiptCollectionAdjustmentsPage type.
*/
export default function AdvanceReceiptCollectionAdjustmentsPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [subscriberName, setSubscriberName] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      receiptDate: string | null;
      receiptNo: string;
      amtCollection: number;
      amtAdjustment: number;
      balanceAmount: number;
      adjustDetails: string;
      highlight: boolean;
    }>
  >([]);
  const [totals, setTotals] = useState({ amtCollection: 0, amtAdjustment: 0, balanceAmount: 0 });
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const selectedBranch = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const branchName = resultBranch || selectedBranch;

  const generate = async () => {
    setError(null);
    if (!branchId || !subscriberName.trim()) {
      setError('Branch and subscriber name are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.advanceReceiptAdjustments({
        branchId: Number(branchId),
        subscriberName: subscriberName.trim(),
        uptoDate,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Advance Receipt Collection & Adjustment',
    fileName: `advance-receipt-adjustments-${subscriberName.trim()}-${uptoDate}`,
    meta: [
      ['Company', company?.companyName || '—'],
      ['Branch', branchName || '—'],
      ['Subscriber', subscriberName.trim() || '—'],
      ['Upto', formatDate(uptoDate)],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Receipt Date' },
      { header: 'Receipt No' },
      { header: 'Collection', align: 'right' },
      { header: 'Adjustment', align: 'right' },
      { header: 'Balance', align: 'right' },
      { header: 'Adjustment Details' },
    ],
    rows: rows.map((row) => [
      row.sno,
      formatDate(row.receiptDate),
      row.receiptNo,
      optionalMoney(row.amtCollection),
      optionalMoney(row.amtAdjustment),
      money(row.balanceAmount),
      row.adjustDetails,
    ]),
    footer: [
      'Total',
      '',
      '',
      money(totals.amtCollection),
      money(totals.amtAdjustment),
      money(totals.balanceAmount),
      '',
    ],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Advance Receipt Collection & Adjustment"
        description="Advance amounts collected from a subscriber and how they were adjusted against dues."
        icon={ArrowLeftRight}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch and subscriber, then generate the collection and adjustment statement."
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
              <span className="text-danger">*</span> Subscriber Name
            </label>
            <input
              className="form-control"
              value={subscriberName}
              onChange={(e) => setSubscriberName(e.target.value)}
              placeholder="Enter subscriber name"
            />
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Upto Date</label>
            <input type="date" className="form-control" value={uptoDate} onChange={(e) => setUptoDate(e.target.value)} />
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
          title="Advance Receipt Collection & Adjustment"
          subtitle={
            <>
              Subscriber <strong>{subscriberName.trim() || '—'}</strong> · Branch {branchName || '—'} · Upto{' '}
              {formatDate(uptoDate)}
            </>
          }
          icon={WalletCards}
        >
          {!loading ? <CompanyReportHeader company={company} title="Advance Receipt Collection & Adjustment" /> : null}
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Entries" value={rows.length} />
              <ReportStat label="Total Collection" value={money(totals.amtCollection)} tone="success" />
              <ReportStat label="Total Adjusted" value={money(totals.amtAdjustment)} tone="warning" />
              <ReportStat label="Balance" value={money(totals.balanceAmount)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Receipt Date</th>
                  <th>Receipt No</th>
                  <th className="text-end">Collection</th>
                  <th className="text-end">Adjustment</th>
                  <th className="text-end">Balance</th>
                  <th>Adjustment Details</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={7}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No advance receipts or adjustments found for this subscriber."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={row.sno}>
                      <td className="text-end">{row.sno}</td>
                      <td>{formatDate(row.receiptDate)}</td>
                      <td className="fw-semibold">{row.receiptNo}</td>
                      <td className="text-end">{optionalMoney(row.amtCollection)}</td>
                      <td className="text-end">{optionalMoney(row.amtAdjustment)}</td>
                      <td className="text-end fw-semibold">{money(row.balanceAmount)}</td>
                      <td>
                        {row.adjustDetails ? (
                          row.highlight ? (
                            <span className="rpt-pill rpt-pill--success">{row.adjustDetails}</span>
                          ) : (
                            row.adjustDetails
                          )
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={3}>Total</td>
                    <td className="text-end">{money(totals.amtCollection)}</td>
                    <td className="text-end">{money(totals.amtAdjustment)}</td>
                    <td className="text-end">{money(totals.balanceAmount)}</td>
                    <td />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and enter a subscriber name above, then click Generate to view the advance receipt statement." />
      )}
    </div>
  );
}
