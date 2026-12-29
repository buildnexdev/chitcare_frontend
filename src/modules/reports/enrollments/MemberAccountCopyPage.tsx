/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the member account copy page for the reports enrollments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, ListOrdered, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type MemberAccountCopyResult,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import '../../../styles/member-account-copy.css';
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from './reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportToggle,
  todayIso,
} from './reportShared';

/*
 * This function is used to define the Props type.
*/
type Props = {
  mode?: 'receipt' | 'installment';
};

const paths = {
  receipt: '/reports/enrolments/member-account-copy',
  installment: '/reports/enrolments/member-account-copy-inst-no-wise',
} as const;

const receiptColumns: ReportExportInput['columns'] = [
  { header: 'Date' },
  { header: 'Receipt No' },
  { header: 'Mode' },
  { header: 'Cheque No' },
  { header: 'Month & Year' },
  { header: 'Dividend', align: 'right' },
  { header: 'Net Payable', align: 'right' },
  { header: 'Inst Amt', align: 'right' },
  { header: 'Sub Amt', align: 'right' },
  { header: 'Disc', align: 'right' },
  { header: 'Charges', align: 'right' },
  { header: 'Rect. Total', align: 'right' },
  { header: 'Credit / Due', align: 'right' },
  { header: 'Remarks' },
];

const installmentColumns: ReportExportInput['columns'] = [
  { header: 'Date' },
  { header: 'Tr No' },
  { header: 'No' },
  { header: 'Cash / Cheque' },
  { header: 'Month & Year' },
  { header: 'Dividend', align: 'right' },
  { header: 'Inst Amt', align: 'right' },
  { header: 'Sub Amt', align: 'right' },
  { header: 'Charges', align: 'right' },
  { header: 'Rec. Total', align: 'right' },
  { header: 'Divnd Cut', align: 'right' },
  { header: 'D.Slip #' },
  { header: 'D.S. Date' },
];

/*
 * This function is used to define the MemberAccountCopyPage type.
*/
export default function MemberAccountCopyPage({ mode = 'receipt' }: Props) {
  const pagePath = paths[mode];
  const navigate = useNavigate();
  const nav = resolveBackNavigation(pagePath);
  const installmentWise = mode === 'installment';

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [uptoDate, setUptoDate] = useState(todayIso());
  const [allReceipts, setAllReceipts] = useState(false);
  const [guarantor, setGuarantor] = useState(true);
  const [auctionParticulars, setAuctionParticulars] = useState(true);
  const [dueInformation, setDueInformation] = useState(true);
  const [paymentPosition, setPaymentPosition] = useState(true);
  const [copyFormat, setCopyFormat] = useState('Format-1');
  const [result, setResult] = useState<MemberAccountCopyResult | null>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await enrollmentReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void enrollmentReportApi
      .lookups(Number(branchId))
      .then(setLookups)
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
    [lookups, branchId]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId || !ticketNumber) {
      setError('Branch, Group and Ticket number are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const data = await enrollmentReportApi.memberAccountCopy({
        branchId: Number(branchId),
        groupId: Number(groupId),
        ticketNumber,
        uptoDate,
        allReceipts: allReceipts ? 1 : 0,
        guarantor: guarantor ? 1 : 0,
        auctionParticulars: auctionParticulars ? 1 : 0,
        dueInformation: dueInformation ? 1 : 0,
        paymentPosition: paymentPosition ? 1 : 0,
        view: installmentWise ? 'installment' : 'receipt',
      });
      setResult(data);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate member account copy.'));
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const header = result?.header;
  const receipts = result?.receipts ?? [];
  const totalReceived = receipts.reduce((sum, row) => sum + Number(row.rectTotal || 0), 0);
  const title = installmentWise ? 'Member Account Copy (Inst No Wise)' : 'Member Account Copy';

  const exportInput = (): ReportExportInput => ({
    title,
    fileName: `member-account-copy${installmentWise ? '-inst' : ''}-${header?.chitReference || ticketNumber}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Chit Reference', header?.chitReference || '—'],
      ['Subscriber', header?.subscriberName || '—'],
      ['Upto', allReceipts ? 'All receipts' : formatDate(uptoDate)],
      ['Balance', header ? `${money(Math.abs(header.balance))} ${header.balanceSide}` : '—'],
    ],
    columns: installmentWise ? installmentColumns : receiptColumns,
    rows: receipts.map((row) =>
      installmentWise
        ? [
            formatDate(row.date),
            row.trNo || '',
            row.receiptNo,
            row.chequeNo || row.mode || '',
            row.monthYear || '',
            money(row.dividend),
            money(row.instAmt),
            money(row.subAmt),
            money(row.charges),
            money(row.rectTotal),
            money(row.dividendCut ?? 0),
            row.dSlipNo || '',
            formatDate(row.dsDate),
          ]
        : [
            formatDate(row.date),
            row.receiptNo,
            row.mode,
            row.chequeNo || '',
            row.monthYear || '',
            money(row.dividend),
            money(row.netPayable),
            money(row.instAmt),
            money(row.subAmt),
            money(row.disc),
            money(row.charges),
            money(row.rectTotal),
            money(row.creditOrDue),
            row.remarks || '',
          ]
    ),
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title={title}
        description={
          installmentWise
            ? 'Complete account statement of a member ticket, arranged by installment number.'
            : 'Complete account statement of a member ticket, arranged by receipt date.'
        }
        icon={installmentWise ? ListOrdered : FileText}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and ticket, pick the sections to include, then generate."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setGroupId('');
              }}
            >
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
              <span className="text-danger">*</span> Group
            </label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">Select group</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Ticket Number
            </label>
            <input
              className="form-control"
              value={ticketNumber}
              onChange={(e) => setTicketNumber(e.target.value)}
              placeholder="e.g. 2"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Format</label>
            <select className="form-select" value={copyFormat} onChange={(e) => setCopyFormat(e.target.value)}>
              <option value="Format-1">Format-1</option>
              <option value="Payment Position">Payment Position</option>
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Upto Date</label>
            <input
              type="date"
              className="form-control"
              value={uptoDate}
              onChange={(e) => setUptoDate(e.target.value)}
              disabled={allReceipts}
            />
          </div>
          <div className="col-12">
            <label className="form-label small mb-1">Include in report</label>
            <div className="rpt-toggles">
              <ReportToggle
                id="macAllReceipts"
                label="All receipts"
                checked={allReceipts}
                onChange={setAllReceipts}
              />
              <ReportToggle
                id="macGuarantor"
                label="Guarantor"
                checked={guarantor}
                onChange={setGuarantor}
              />
              <ReportToggle
                id="macAuction"
                label="Auction particulars"
                checked={auctionParticulars}
                onChange={setAuctionParticulars}
              />
              <ReportToggle
                id="macDue"
                label="Due information"
                checked={dueInformation}
                onChange={setDueInformation}
              />
              <ReportToggle
                id="macPayment"
                label="Payment position"
                checked={paymentPosition}
                onChange={setPaymentPosition}
              />
            </div>
          </div>
        </div>

        <ReportActions
          generating={loading}
          canPrint={generated && !loading && Boolean(header)}
          onExportPdf={() => exportReportPdf(exportInput())}
          onExportExcel={() => exportReportExcel(exportInput())}
          onSendWhatsApp={() => sendReportWhatsApp(exportInput())}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <div className="mac-sheet">
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading">
              <span className="ui-loading-spinner-ring" aria-hidden="true" />
              <span>Loading…</span>
            </div>
          ) : !header ? (
            <div className="rpt-placeholder">
              <strong>No account found</strong>
              <p>Check the group and ticket number, then generate again.</p>
            </div>
          ) : (
            <>
              <div className="mac-title">ACCOUNT COPY</div>
              <div className="mac-head">
                <div className="mac-id">
                  <p>
                    <span>Name</span> : <b>{header.subscriberName}</b>
                  </p>
                  <p>
                    <span>S/O</span> : {header.fatherSpouseName || '—'}
                  </p>
                  <p>
                    <span>Code</span> : {header.memberCode || '—'}
                  </p>
                  <p className="mac-addr">{header.address || '—'}</p>
                  <p>
                    <span>Cell</span> : {header.mobile || '—'}
                  </p>
                  <p>
                    <span>Agent Name</span> : {header.agentName || '—'}
                    {header.agentCode ? ` (${header.agentCode})` : ''}
                  </p>
                </div>
                <div className="mac-photo">No Image Available</div>
                <div className="mac-meta">
                  <p>
                    <span>Chit Reference</span> : {header.chitReference}
                  </p>
                  <p>
                    <span>Group Value</span> : {money(header.groupValue)}
                  </p>
                  <p>
                    <span>No Of Installments</span> : {header.noOfInstallments}
                  </p>
                  <p>
                    <span>Bye Law No</span> : {header.byeLawNo || '—'}
                  </p>
                  <p>
                    <span>Bye Law Date</span> : {formatDate(header.byeLawDate)}
                  </p>
                  <p>
                    <span>Commencement</span> : {formatDate(header.commencement)}
                  </p>
                  <p>
                    <span>Closing Date</span> : {formatDate(header.closingDate)}
                  </p>
                  <p>
                    <span>Balance</span> : {money(Math.abs(header.balance))} {header.balanceSide}
                  </p>
                </div>
                <div className="mac-meta">
                  <p>
                    <span>Enrol Date</span> : {formatDate(header.enrolDate)}
                  </p>
                  <p>
                    <span>L.P.Date</span> : {formatDate(header.lpDate)}
                  </p>
                  <p>
                    <span>Paid Up To</span> : {header.paidUpTo}
                  </p>
                  <p>
                    <span>Position</span> : {header.position}
                  </p>
                  <p>
                    <span>Amt To be Paid</span> : {money(header.amtToBePaid ?? totalReceived + Math.max(header.balance, 0))}
                  </p>
                  <p>
                    <span>Paid Amount</span> : {money(header.paidAmount ?? totalReceived)}
                  </p>
                  <p>
                    <span>Balance Amt</span> : {money(Math.abs(header.balance))}
                  </p>
                </div>
              </div>

              {guarantor && header.guarantor?.name ? (
                <table className="mac-table mac-guarantor">
                  <thead>
                    <tr>
                      <th>Guarantor Name</th>
                      <th>Address</th>
                      <th>City / Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{header.guarantor.name}</td>
                      <td>{header.address || '—'}</td>
                      <td>{header.guarantor.contact || '—'}</td>
                    </tr>
                  </tbody>
                </table>
              ) : null}

              <table className="mac-table mac-receipts">
                <thead>
                  <tr>
                    <th rowSpan={2}>Receipt Date</th>
                    <th rowSpan={2}>No</th>
                    <th rowSpan={2}>Mode</th>
                    <th rowSpan={2}>Cheque No</th>
                    <th rowSpan={2}>Month &amp; Year</th>
                    <th rowSpan={2} className="is-end">Dividend</th>
                    <th rowSpan={2} className="is-end">Net Payable</th>
                    <th rowSpan={2} className="is-end">Inst Amt</th>
                    <th colSpan={4}>Receipt Information</th>
                    <th rowSpan={2} className="is-end">Credit or Due</th>
                    <th rowSpan={2}>Remarks</th>
                  </tr>
                  <tr>
                    <th className="is-end">Sub.Amt</th>
                    <th className="is-end">Charges</th>
                    <th className="is-end">Discount</th>
                    <th className="is-end">Rect.Total</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.length === 0 ? (
                    <tr>
                      <td colSpan={14}>No receipts found.</td>
                    </tr>
                  ) : (
                    receipts.map((row, idx) => (
                      <tr key={`${row.receiptNo}-${idx}`}>
                        <td>{formatDate(row.date)}</td>
                        <td>{row.receiptNo}</td>
                        <td>{row.mode || '—'}</td>
                        <td>{row.chequeNo || '—'}</td>
                        <td>{row.monthYear || '—'}</td>
                        <td className="is-end">{money(row.dividend)}</td>
                        <td className="is-end">{money(row.netPayable)}</td>
                        <td className="is-end">{money(row.instAmt)}</td>
                        <td className="is-end">{money(row.subAmt)}</td>
                        <td className="is-end">{money(row.charges)}</td>
                        <td className="is-end">{money(row.disc)}</td>
                        <td className="is-end">{money(row.rectTotal)}</td>
                        <td className="is-end">{money(row.creditOrDue)}</td>
                        <td>{row.remarks || ''}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={8} className="is-end">
                      Totals
                    </td>
                    <td className="is-end">{money(receipts.reduce((s, r) => s + r.subAmt, 0))}</td>
                    <td className="is-end">{money(receipts.reduce((s, r) => s + r.charges, 0))}</td>
                    <td className="is-end">{money(receipts.reduce((s, r) => s + r.disc, 0))}</td>
                    <td className="is-end">{money(totalReceived)}</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>

              {dueInformation && result?.dueInformation ? (
                <table className="mac-table mac-due">
                  <tbody>
                    <tr>
                      <th>Due</th>
                      <td className="is-end">{money(result.dueInformation.netDue)}</td>
                    </tr>
                    <tr>
                      <th>LessAtCr</th>
                      <td className="is-end">{money(result.dueInformation.lessAtCr)}</td>
                    </tr>
                    <tr>
                      <th>Net Due</th>
                      <td className="is-end">{money(result.dueInformation.netDue)}</td>
                    </tr>
                    <tr>
                      <th>Interest</th>
                      <td className="is-end">{money(result.dueInformation.penalty)}</td>
                    </tr>
                    <tr>
                      <th>Total Due</th>
                      <td className="is-end">
                        <b>{money(result.dueInformation.totalDue)}</b>
                      </td>
                    </tr>
                  </tbody>
                </table>
              ) : null}

              {result?.dueInformation ? (
                <table className="mac-table mac-charges">
                  <thead>
                    <tr>
                      <th>Charges Need to Collect</th>
                      <th className="is-end">Charge Amt</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Inc Charge</td>
                      <td className="is-end">{money(receipts.reduce((s, r) => s + r.charges, 0))}</td>
                    </tr>
                    <tr>
                      <th>Total</th>
                      <td className="is-end">
                        <b>{money(receipts.reduce((s, r) => s + r.charges, 0))}</b>
                      </td>
                    </tr>
                  </tbody>
                </table>
              ) : null}

              {auctionParticulars && result?.auctionParticulars ? (
                <table className="mac-table mac-due">
                  <thead>
                    <tr>
                      <th colSpan={2}>Auction Particulars</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th>Date Of Auction</th>
                      <td>{formatDate(result.auctionParticulars.dateOfAuction)}</td>
                    </tr>
                    <tr>
                      <th>Chit Amount</th>
                      <td className="is-end">{money(result.auctionParticulars.chitAmount)}</td>
                    </tr>
                    <tr>
                      <th>Company Commission</th>
                      <td className="is-end">{money(result.auctionParticulars.companyCommission)}</td>
                    </tr>
                    <tr>
                      <th>Bid Payable</th>
                      <td className="is-end">{money(result.auctionParticulars.bidPayable)}</td>
                    </tr>
                  </tbody>
                </table>
              ) : null}

              {paymentPosition && (result?.paymentPosition ?? []).length > 0 ? (
                <table className="mac-table">
                  <thead>
                    <tr>
                      <th>Payment Date</th>
                      <th>Pymt Series</th>
                      <th>Pymt No</th>
                      <th className="is-end">Pymt Amt</th>
                      <th>Cheque No</th>
                      <th>Issued Date</th>
                      <th>Bank Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result?.paymentPosition.map((row, idx) => (
                      <tr key={`${row.pymtNo}-${idx}`}>
                        <td>{formatDate(row.paymentDate)}</td>
                        <td>{row.pymtSeries}</td>
                        <td>{row.pymtNo}</td>
                        <td className="is-end">{money(row.pymtAmt)}</td>
                        <td>{row.chequeNo || '—'}</td>
                        <td>{formatDate(row.issuedDate)}</td>
                        <td>{row.bankName || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </>
          )}
        </div>
      ) : (
        <ReportPlaceholder message="Select the branch, group and ticket number above, then click Generate to view the member account copy." />
      )}
    </div>
  );
}

/*
 * This function is used to define the MemberAccountCopyInstWisePage type.
*/
export function MemberAccountCopyInstWisePage() {
  return <MemberAccountCopyPage mode="installment" />;
}
