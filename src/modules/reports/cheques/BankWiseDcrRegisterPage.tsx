/**
 * @author: [Nandhakumar@buildnexdev.in]
 * @description: This page displays the bank wise DCR register.
 * @version: 1.0.0
 * @since: 2026-12-11
*/
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Landmark, SlidersHorizontal, Wallet } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  chequeReportApi,
  type BankWiseDcrRow,
  type ChequeReportLookups,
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

const PAGE_PATH = '/reports/cheques/bank-wise-dcr-register';

/*
 * This function is used to define the DateBlock type.
*/
type DateBlock = { date: string; rows: BankWiseDcrRow[]; subtotal: number };

/******************* Handle with Export Input Function *******************/
export default function BankWiseDcrRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<ChequeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [bankId, setBankId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [groups, setGroups] = useState<DateBlock[]>([]);
  const [total, setTotal] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await chequeReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
        if (data.banks[0]) setBankId(String(data.banks[0].bankId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const bank = useMemo(
    () => (lookups?.banks ?? []).find((b) => String(b.bankId) === bankId),
    [lookups, bankId]
  );
  const bankLabel = bank ? (bank.bankShortName ? `${bank.bankShortName} (${bank.bankName})` : bank.bankName) : '';
  const chequeCount = useMemo(() => groups.reduce((n, g) => n + g.rows.length, 0), [groups]);
  const returnedCount = useMemo(
    () => groups.reduce((n, g) => n + g.rows.filter((r) => Boolean(r.returnDate)).length, 0),
    [groups]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !bankId) {
      setError('Branch and Bank Name are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await chequeReportApi.bankWiseDcr({
        branchId: Number(branchId),
        bankId: Number(bankId),
        bankName: bank?.bankName,
        dateRange,
      });
      setGroups(result.groups ?? []);
      setTotal(result.total ?? 0);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate bank wise DCR register.'));
      setGroups([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const exportInput = (): ReportExportInput => ({
    title: "Bankwise Cheques / D.D's Collection Register",
    fileName: `bank-wise-dcr-${bank?.bankShortName || bank?.bankName || bankId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Bank', bankLabel || '—'],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Date' },
      { header: 'Receipt No' },
      { header: 'Chit Reference' },
      { header: 'Subscriber' },
      { header: 'Amount', align: 'right' },
      { header: 'Cheque No' },
      { header: 'Cheque Date' },
      { header: 'Deposit Date' },
      { header: 'Return Date' },
      { header: 'Reasons' },
    ],
    rows: groups.flatMap((group) => [
      ...group.rows.map((row) => [
        formatDate(group.date),
        row.receiptNumber,
        row.chitReference,
        row.subscriberName,
        money(row.receiptAmount),
        row.chequeNo,
        formatDate(row.chequeDate),
        formatDate(row.depDate),
        formatDate(row.returnDate),
        row.reasons || '',
      ]),
      [`${formatDate(group.date)} Total`, '', '', '', money(group.subtotal), '', '', '', '', ''],
    ]),
    footer: ['Grand Total', '', '', '', money(total), '', '', '', '', ''],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Bank Wise DCR Register"
        description="Day-wise cheque and D.D collections deposited into a selected bank."
        icon={Landmark}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, bank and period, then generate the register."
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
              <span className="text-danger">*</span> Bank Name
            </label>
            <select className="form-select" value={bankId} onChange={(e) => setBankId(e.target.value)}>
              <option value="">Select bank</option>
              {(lookups?.banks ?? []).map((b) => (
                <option key={b.bankId} value={b.bankId}>
                  {b.bankShortName ? `${b.bankShortName} (${b.bankName})` : b.bankName}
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
          canPrint={generated && !loading && chequeCount > 0}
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
          title="Bankwise Cheques / D.D's Collection Register"
          subtitle={
            <>
              Bank <strong>{bankLabel || '—'}</strong> · Branch {branchName || '—'} · {dateRange}
            </>
          }
          icon={Wallet}
        >
          {!loading && chequeCount > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Days" value={groups.length} />
              <ReportStat label="Cheques / D.Ds" value={chequeCount} />
              <ReportStat label="Returned" value={returnedCount} tone="warning" />
              <ReportStat label="Total Amount" value={money(total)} tone="primary" />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="is-center">S.No</th>
                  <th>Receipt No</th>
                  <th>Chit Reference</th>
                  <th>Subscriber</th>
                  <th className="text-end">Amount</th>
                  <th>Cheque No</th>
                  <th>Cheque Date</th>
                  <th>Deposit Date</th>
                  <th>Return Date</th>
                  <th>Reasons</th>
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={10}
                  loading={loading}
                  empty={chequeCount === 0}
                  emptyText="No cheques found for the selected bank and period."
                />
                {!loading &&
                  groups.flatMap((group) => [
                    <tr key={`date-${group.date}`}>
                      <td colSpan={10} className="fw-semibold text-primary">
                        {formatDate(group.date)}
                        <span className="rpt-pill ms-2">{group.rows.length} cheques</span>
                      </td>
                    </tr>,
                    ...group.rows.map((row, idx) => (
                      <tr key={`${group.date}-${row.receiptNumber}-${idx}`}>
                        <td className="is-center">{idx + 1}</td>
                        <td className="fw-semibold">{row.receiptNumber}</td>
                        <td>{row.chitReference}</td>
                        <td>{row.subscriberName}</td>
                        <td className="text-end">{money(row.receiptAmount)}</td>
                        <td>{row.chequeNo}</td>
                        <td>{formatDate(row.chequeDate)}</td>
                        <td>{formatDate(row.depDate)}</td>
                        <td>
                          {row.returnDate ? (
                            <span className="rpt-pill rpt-pill--warning">{formatDate(row.returnDate)}</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{row.reasons || '—'}</td>
                      </tr>
                    )),
                    <tr key={`sub-${group.date}`} className="rpt-row-total">
                      <td colSpan={4}>Day Total</td>
                      <td className="text-end">{money(group.subtotal)}</td>
                      <td colSpan={5} />
                    </tr>,
                  ])}
              </tbody>
              {!loading && chequeCount > 0 ? (
                <tfoot>
                  <tr>
                    <td colSpan={4}>Grand Total</td>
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
        <ReportPlaceholder message="Select the branch and bank above, then click Generate to view the DCR register." />
      )}
    </div>
  );
}
