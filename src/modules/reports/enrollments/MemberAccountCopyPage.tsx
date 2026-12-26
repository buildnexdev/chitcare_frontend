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
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from './reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportDetails,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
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
  const totalDividend = receipts.reduce((sum, row) => sum + Number(row.dividend || 0), 0);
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
        <ReportCard
          title={installmentWise ? 'Account Copy — Installment Wise' : 'Account Copy — Receipt Wise'}
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Upto{' '}
              <strong>{allReceipts ? 'All receipts' : formatDate(uptoDate)}</strong>
            </>
          }
          icon={installmentWise ? ListOrdered : FileText}
        >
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
              <div className="rpt-stats">
                <ReportStat label="Chit Value" value={money(header.groupValue)} />
                <ReportStat label="Paid Up To" value={header.paidUpTo} tone="primary" />
                <ReportStat label="Total Received" value={money(totalReceived)} tone="success" />
                <ReportStat label="Total Dividend" value={money(totalDividend)} />
                <ReportStat
                  label={`Balance (${header.balanceSide || '—'})`}
                  value={money(Math.abs(header.balance))}
                  tone="warning"
                />
              </div>

              <h4 className="rpt-section-title">Subscriber</h4>
              <ReportDetails
                items={[
                  ['Subscriber Name', header.subscriberName],
                  ['S/o / W/o', header.fatherSpouseName || '—'],
                  ['Address', header.address || '—'],
                  ...(header.guarantor
                    ? ([
                        [
                          'Guarantor',
                          `${header.guarantor.name || '—'}${
                            header.guarantor.contact ? ` (${header.guarantor.contact})` : ''
                          }`,
                        ],
                      ] as [string, string][])
                    : []),
                ]}
              />

              <h4 className="rpt-section-title">Chit Details</h4>
              <ReportDetails
                items={[
                  ['Chit Reference', header.chitReference],
                  ['No. of Installments', header.noOfInstallments],
                  ['Bye-Law No & Date', `${header.byeLawNo || '—'}, ${formatDate(header.byeLawDate)}`],
                  ['Commencement', formatDate(header.commencement)],
                  ['Closing Date', formatDate(header.closingDate)],
                  ['Enrol Date', formatDate(header.enrolDate)],
                  ['L.P. Date', formatDate(header.lpDate)],
                  ['Position', header.position],
                ]}
              />

              <h4 className="rpt-section-title">
                {installmentWise ? 'Installments' : 'Receipts'}
              </h4>
              <div className="rpt-table-wrap">
                <table className="table rpt-table align-middle">
                  <thead>
                    <tr>
                      <th className="is-center">S.No</th>
                  {(installmentWise ? installmentColumns : receiptColumns).map((col) => (
                        <th
                          key={col.header}
                          className={col.align === 'right' ? 'text-end' : undefined}
                        >
                          {col.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <ReportTableState
                      colSpan={(installmentWise ? 13 : 14) + 1}
                      loading={false}
                      empty={receipts.length === 0}
                      emptyText="No receipts found."
                    />
                    {installmentWise
                      ? receipts.map((row, idx) => (
                          <tr key={`${row.receiptNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td>{formatDate(row.date)}</td>
                            <td>{row.trNo || '—'}</td>
                            <td className="fw-semibold">{row.receiptNo}</td>
                            <td>{row.chequeNo || row.mode || '—'}</td>
                            <td>{row.monthYear || '—'}</td>
                            <td className="text-end">{money(row.dividend)}</td>
                            <td className="text-end">{money(row.instAmt)}</td>
                            <td className="text-end">{money(row.subAmt)}</td>
                            <td className="text-end">{money(row.charges)}</td>
                            <td className="text-end fw-semibold">{money(row.rectTotal)}</td>
                            <td className="text-end">{money(row.dividendCut ?? 0)}</td>
                            <td>{row.dSlipNo || '—'}</td>
                            <td>{formatDate(row.dsDate)}</td>
                          </tr>
                        ))
                      : receipts.map((row, idx) => (
                          <tr key={`${row.receiptNo}-${idx}`}>
                            <td>{formatDate(row.date)}</td>
                            <td className="fw-semibold">{row.receiptNo}</td>
                            <td>{row.mode}</td>
                            <td>{row.chequeNo || '—'}</td>
                            <td>{row.monthYear || '—'}</td>
                            <td className="text-end">{money(row.dividend)}</td>
                            <td className="text-end">{money(row.netPayable)}</td>
                            <td className="text-end">{money(row.instAmt)}</td>
                            <td className="text-end">{money(row.subAmt)}</td>
                            <td className="text-end">{money(row.disc)}</td>
                            <td className="text-end">{money(row.charges)}</td>
                            <td className="text-end fw-semibold">{money(row.rectTotal)}</td>
                            <td className="text-end">{money(row.creditOrDue)}</td>
                            <td>{row.remarks || '—'}</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>

              {result?.dueInformation || result?.auctionParticulars ? (
                <div className="row g-3">
                  {result?.dueInformation ? (
                    <div className="col-md-6">
                      <h4 className="rpt-section-title">Due Information</h4>
                      <div className="rpt-table-wrap">
                        <table className="rpt-kv-table">
                          <tbody>
                            <tr>
                              <th>Installment No</th>
                              <td>{result.dueInformation.installmentNo}</td>
                            </tr>
                            <tr>
                              <th>Month</th>
                              <td>{result.dueInformation.month || '—'}</td>
                            </tr>
                            <tr>
                              <th>Dividend</th>
                              <td className="text-end">{money(result.dueInformation.dividend)}</td>
                            </tr>
                            <tr>
                              <th>Net Due</th>
                              <td className="text-end">{money(result.dueInformation.netDue)}</td>
                            </tr>
                            <tr>
                              <th>Total Due</th>
                              <td className="text-end fw-bold">
                                {money(result.dueInformation.totalDue)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}

                  {result?.auctionParticulars ? (
                    <div className="col-md-6">
                      <h4 className="rpt-section-title">Auction Particulars</h4>
                      <div className="rpt-table-wrap">
                        <table className="rpt-kv-table">
                          <tbody>
                            <tr>
                              <th>Date Of Auction</th>
                              <td>{formatDate(result.auctionParticulars.dateOfAuction)}</td>
                            </tr>
                            <tr>
                              <th>Chit Amount</th>
                              <td className="text-end">
                                {money(result.auctionParticulars.chitAmount)}
                              </td>
                            </tr>
                            <tr>
                              <th>Less Company Commission</th>
                              <td className="text-end">
                                {money(result.auctionParticulars.companyCommission)}
                              </td>
                            </tr>
                            <tr>
                              <th>Less Dividend to Members</th>
                              <td className="text-end">
                                {money(result.auctionParticulars.dividendToMembers)}
                              </td>
                            </tr>
                            <tr>
                              <th>Bid Payable</th>
                              <td className="text-end fw-bold">
                                {money(result.auctionParticulars.bidPayable)}
                              </td>
                            </tr>
                            <tr>
                              <th>Paid Amount</th>
                              <td className="text-end">
                                {money(result.auctionParticulars.paidAmount)}
                              </td>
                            </tr>
                            <tr>
                              <th>Payment Date</th>
                              <td>{formatDate(result.auctionParticulars.paymentDate)}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {(result?.paymentPosition ?? []).length > 0 ? (
                <>
                  <h4 className="rpt-section-title">Bid Payment Details</h4>
                  <div className="rpt-table-wrap">
                    <table className="table rpt-table align-middle">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                  <th>Payment Date</th>
                          <th>Pymt Series</th>
                          <th>Pymt No</th>
                          <th className="text-end">Pymt Amt</th>
                          <th>Cheque No</th>
                          <th>Issued Date</th>
                          <th>Bank Name</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result?.paymentPosition.map((row, idx) => (
                          <tr key={`${row.pymtNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td>{formatDate(row.paymentDate)}</td>
                            <td>{row.pymtSeries}</td>
                            <td>{row.pymtNo}</td>
                            <td className="text-end fw-semibold">{money(row.pymtAmt)}</td>
                            <td>{row.chequeNo || '—'}</td>
                            <td>{formatDate(row.issuedDate)}</td>
                            <td>{row.bankName || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}

              <ReportSignatures />
            </>
          )}
        </ReportCard>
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
