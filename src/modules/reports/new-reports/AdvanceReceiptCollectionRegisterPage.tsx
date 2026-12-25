/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the advance receipt collection register page for the reports new reports.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReceiptText, SlidersHorizontal, Wallet } from 'lucide-react';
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
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';
import { CompanyReportHeader } from '../accounts/accountsReportShared';

const PAGE_PATH = '/reports/new-reports/advance-receipt-collection-register';

/*
 * This function is used to define the optionalMoney type.
*/
const optionalMoney = (value: number) => (value ? money(value) : '');

/*
 * This function is used to define the AdvanceReceiptCollectionRegisterPage type.
*/
export default function AdvanceReceiptCollectionRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [reportOrder, setReportOrder] = useState('Receipts');
  const [collectionMode, setCollectionMode] = useState('ALL');
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [resultBranch, setResultBranch] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      trNo: string;
      recNo: string;
      mode: string;
      subscriberName: string;
      cash: number;
      cheque: number;
      rtgsNeft: number;
      amount: number;
    }>
  >([]);
  const [totals, setTotals] = useState({ cash: 0, cheque: 0, rtgsNeft: 0, grand: 0 });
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
    if (!branchId || !date) {
      setError('Branch and date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.advanceReceiptRegister({
        branchId: Number(branchId),
        date,
        reportOrder,
        collectionMode,
      });
      setCompany(result.company);
      setResultBranch(result.branchName);
      setRows(result.data ?? []);
      setTotals(result.totals);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: 'Advance Receipt Collection Register',
    fileName: `advance-receipt-register-${branchName || branchId}-${date}`,
    meta: [
      ['Company', company?.companyName || '—'],
      ['Branch', branchName || '—'],
      ['Date', formatDate(date)],
      ['Order By', reportOrder],
      ['Mode', collectionMode],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Tr No' },
      { header: 'Receipt No' },
      { header: 'Mode' },
      { header: 'Subscriber' },
      { header: 'Cash', align: 'right' },
      { header: 'Cheque', align: 'right' },
      { header: 'RTGS / NEFT', align: 'right' },
    ],
    rows: [
      ...rows.map((row) => [
        row.sno,
        row.trNo,
        row.recNo,
        row.mode,
        row.subscriberName,
        optionalMoney(row.cash),
        optionalMoney(row.cheque),
        optionalMoney(row.rtgsNeft),
      ]),
      ['Total', '', '', '', '', money(totals.cash), money(totals.cheque), money(totals.rtgsNeft)],
    ],
    footer: ['Grand Total', '', '', '', '', '', '', money(totals.grand)],
    orientation: 'portrait',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Advance Receipt Collection Register"
        description="Advance receipts collected on a day, split by cash, cheque and RTGS / NEFT."
        icon={ReceiptText}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, date, sort order and collection mode, then generate the register."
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
            <label className="form-label small mb-1">Order By</label>
            <ReportSegment
              options={lookups?.reportOrders ?? ['Receipts', 'Subscriber', 'Tr No']}
              value={reportOrder}
              onChange={setReportOrder}
              ariaLabel="Report order"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Collection Mode</label>
            <select
              className="form-select"
              value={collectionMode}
              onChange={(e) => setCollectionMode(e.target.value)}
            >
              {(lookups?.collectionModes ?? ['ALL', 'Cash', 'Cheque', 'RTGS/NEFT']).map((item) => (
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
          title="Advance Receipt Collection Register"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {formatDate(date)} · {collectionMode} · Ordered by{' '}
              {reportOrder}
            </>
          }
          icon={Wallet}
        >
          {!loading ? <CompanyReportHeader company={company} title="Advance Receipt Collection Register" /> : null}
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Receipts" value={rows.length} />
              <ReportStat label="Cash" value={money(totals.cash)} tone="success" />
              <ReportStat label="Cheque" value={money(totals.cheque)} tone="warning" />
              <ReportStat label="RTGS / NEFT" value={money(totals.rtgsNeft)} />
              <ReportStat label="Grand Total" value={money(totals.grand)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Tr No</th>
                  <th>Receipt No</th>
                  <th>Mode</th>
                  <th>Subscriber</th>
                  <th className="text-end">Cash</th>
                  <th className="text-end">Cheque</th>
                  <th className="text-end">RTGS / NEFT</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={8}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No advance receipts collected on this date."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={row.sno}>
                      <td className="text-end">{row.sno}</td>
                      <td>{row.trNo}</td>
                      <td className="fw-semibold">{row.recNo}</td>
                      <td>{row.mode ? <span className="rpt-pill">{row.mode}</span> : '—'}</td>
                      <td>{row.subscriberName}</td>
                      <td className="text-end">{optionalMoney(row.cash)}</td>
                      <td className="text-end">{optionalMoney(row.cheque)}</td>
                      <td className="text-end">{optionalMoney(row.rtgsNeft)}</td>
                    </tr>
                  ))}
                {!loading && rows.length > 0 ? (
                  <tr className="rpt-row-total">
                    <td colSpan={5}>Total</td>
                    <td className="text-end">{money(totals.cash)}</td>
                    <td className="text-end">{money(totals.cheque)}</td>
                    <td className="text-end">{money(totals.rtgsNeft)}</td>
                  </tr>
                ) : null}
              </tbody>
              {!loading && rows.length > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={5}>Grand Total</td>
                    <td colSpan={3} className="text-end">
                      {money(totals.grand)}
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the advance receipt register." />
      )}
    </div>
  );
}
