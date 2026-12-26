/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the daily collection register page for the reports collections.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, ReceiptIndianRupee, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  collectionReportApi,
  type CollectionReportLookups,
  type DailyCollectionRow,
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
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/collections/daily-collection-register';

const emptyTotals = {
  cash: 0,
  chequeDd: 0,
  adjust: 0,
  discount: 0,
  subscription: 0,
  penalty: 0,
  others: 0,
  grand: 0,
};

/*
 * This function is used to define the DailyCollectionRegisterPage type.
*/
export default function DailyCollectionRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<CollectionReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [reportOrder, setReportOrder] = useState('Receipts');
  const [collectionMode, setCollectionMode] = useState('ALL');
  const [rows, setRows] = useState<DailyCollectionRow[]>([]);
  const [totals, setTotals] = useState(emptyTotals);
  const [count, setCount] = useState(0);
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
      const result = await collectionReportApi.dailyRegister({
        branchId: Number(branchId),
        date,
        reportOrder,
        collectionMode,
      });
      setRows(result.data ?? []);
      setTotals(result.totals ?? emptyTotals);
      setCount(result.count ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate daily collection register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: `Daily Collection Register as on ${formatDate(date)}`,
    fileName: `dcr-${branchName || branchId}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Date', formatDate(date)],
      ['Order', reportOrder],
      ['Mode', collectionMode],
      ['Receipts', String(count)],
    ],
    columns: [
      { header: 'TR No' },
      { header: 'Rect No' },
      { header: 'Chit Ref' },
      { header: 'Subscriber' },
      { header: 'Cash', align: 'right' },
      { header: 'Cheque/DD', align: 'right' },
      { header: 'Adjust', align: 'right' },
      { header: 'Chq No' },
      { header: 'Discount', align: 'right' },
      { header: 'Subscription', align: 'right' },
      { header: 'Penalty', align: 'right' },
      { header: 'Others', align: 'right' },
    ],
    rows: rows.map((row) => [
      row.trNo || '',
      row.rectNo,
      row.chitRef,
      row.subName,
      money(row.cash),
      money(row.chequeDd),
      money(row.adjust),
      row.chqNo || '',
      money(row.discount),
      money(row.subscription),
      money(row.penalty),
      money(row.others),
    ]),
    footer: [
      'Total',
      '',
      '',
      `Grand Total ${money(totals.grand)}`,
      money(totals.cash),
      money(totals.chequeDd),
      money(totals.adjust),
      '',
      money(totals.discount),
      money(totals.subscription),
      money(totals.penalty),
      money(totals.others),
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Daily Collection Register"
        description="All receipts collected by the branch on a selected date (D.C.R)."
        icon={CalendarCheck}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, date and collection mode, then generate the register."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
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
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Report Order</label>
            <select className="form-select" value={reportOrder} onChange={(e) => setReportOrder(e.target.value)}>
              {(lookups?.reportOrders ?? ['Receipts']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Collection Mode</label>
            <select
              className="form-select"
              value={collectionMode}
              onChange={(e) => setCollectionMode(e.target.value)}
            >
              {(lookups?.collectionModes ?? ['ALL']).map((item) => (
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
          title={`D.C.R as on ${formatDate(date)}`}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {reportOrder} order · {collectionMode}{' '}
              mode
            </>
          }
          icon={ReceiptIndianRupee}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Receipts" value={count || rows.length} />
              <ReportStat label="Cash" value={money(totals.cash)} tone="success" />
              <ReportStat label="Cheque / DD" value={money(totals.chequeDd)} tone="primary" />
              <ReportStat label="Adjustment" value={money(totals.adjust)} />
              <ReportStat label="Grand Total" value={money(totals.grand)} tone="warning" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>TR No</th>
                  <th>Rect No</th>
                  <th>Chit Ref</th>
                  <th>Subscriber</th>
                  <th className="text-end">Cash</th>
                  <th className="text-end">Cheque/DD</th>
                  <th className="text-end">Adjust</th>
                  <th>Chq No</th>
                  <th className="text-end">Discount</th>
                  <th className="text-end">Subscription</th>
                  <th className="text-end">Penalty</th>
                  <th className="text-end">Others</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={13}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No receipts found for the selected date."
                />
                {!loading &&
                  rows.map((row, idx) => (
                    <tr key={`${row.rectNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                      <td>{row.trNo || '—'}</td>
                      <td className="fw-semibold">{row.rectNo}</td>
                      <td>{row.chitRef}</td>
                      <td>{row.subName}</td>
                      <td className="text-end">{money(row.cash)}</td>
                      <td className="text-end">{money(row.chequeDd)}</td>
                      <td className="text-end">{money(row.adjust)}</td>
                      <td>{row.chqNo || '—'}</td>
                      <td className="text-end">{money(row.discount)}</td>
                      <td className="text-end">{money(row.subscription)}</td>
                      <td className="text-end">{money(row.penalty)}</td>
                      <td className="text-end">{money(row.others)}</td>
                    </tr>
                  ))}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td></td>
                    <td colSpan={5}>
                      Total · {count || rows.length} receipts
                    </td>
                    <td className="text-end">{money(totals.cash)}</td>
                    <td className="text-end">{money(totals.chequeDd)}</td>
                    <td className="text-end">{money(totals.adjust)}</td>
                    <td />
                    <td className="text-end">{money(totals.discount)}</td>
                    <td className="text-end">{money(totals.subscription)}</td>
                    <td className="text-end">{money(totals.penalty)}</td>
                    <td className="text-end">{money(totals.others)}</td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the daily collection register." />
      )}
    </div>
  );
}
