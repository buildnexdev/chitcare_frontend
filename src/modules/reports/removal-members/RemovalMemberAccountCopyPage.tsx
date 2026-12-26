/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the removal member account copy page for the reports removal members.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, SlidersHorizontal, UserX } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  removalReportApi,
  type RemovalAccountCopyResult,
  type RemovalReportLookups,
} from '../../../services/removalReportService';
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
  ReportDetails,
  ReportPlaceholder,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  ReportToggle,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/removal-members/removal-member-account-copy';

const receiptColumns: ReportExportInput['columns'] = [
  { header: 'Date' },
  { header: 'Receipt No' },
  { header: 'Mode' },
  { header: 'Cheque No' },
  { header: 'Month & Year' },
  { header: 'Dividend', align: 'right' },
  { header: 'Net Payable', align: 'right' },
  { header: 'Sub Amt', align: 'right' },
  { header: 'Pen / Inc', align: 'right' },
  { header: 'Others', align: 'right' },
  { header: 'Discount', align: 'right' },
  { header: 'Rect. Total', align: 'right' },
  { header: 'Credit / Due', align: 'right' },
  { header: 'Remarks' },
];

/*
 * This function is used to define the creditOrDue type.
*/
const creditOrDue = (value: number) => `${money(Math.abs(value))}${value < 0 ? ' Dr' : ''}`;

/*
 * This function is used to define the RemovalMemberAccountCopyPage type.
*/
export default function RemovalMemberAccountCopyPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<RemovalReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');
  const [subscriber, setSubscriber] = useState('');
  const [date, setDate] = useState(todayIso());
  const [allReceipts, setAllReceipts] = useState(true);
  const [auctionParticulars, setAuctionParticulars] = useState(true);
  const [dueInformation, setDueInformation] = useState(true);
  const [result, setResult] = useState<RemovalAccountCopyResult | null>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await removalReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void removalReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setGroupId('');
        setTicketNumber('');
        setSubscriber('');
      })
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

  const removedForGroup = useMemo(
    () =>
      (lookups?.removedMembers ?? []).filter(
        (m) => String(m.branchId) === branchId && String(m.groupId) === groupId
      ),
    [lookups, branchId, groupId]
  );

  useEffect(() => {
    const match = removedForGroup.find((m) => m.ticketNumber === ticketNumber);
    setSubscriber(match?.subscriberName ?? '');
  }, [ticketNumber, removedForGroup]);

  const generate = async () => {
    setError(null);
    if (!branchId || !groupId || !ticketNumber || !date) {
      setError('Branch, Group, Ticket and Date are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const data = await removalReportApi.memberAccountCopy({
        branchId: Number(branchId),
        groupId: Number(groupId),
        ticketNumber,
        date,
        allReceipts: allReceipts ? 1 : 0,
        auctionParticulars: auctionParticulars ? 1 : 0,
        dueInformation: dueInformation ? 1 : 0,
      });
      setResult(data);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate removal member account copy.'));
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const header = result?.header;
  const receipts = result?.receipts ?? [];
  const totals = result?.receiptTotals;
  const dueSchedule = result?.dueSchedule ?? [];

  const exportInput = (): ReportExportInput => ({
    title: 'Removal Member Account Copy',
    fileName: `removal-member-account-copy-${header?.chitReference || ticketNumber}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Chit Reference', header?.chitReference || '—'],
      ['Subscriber', header?.subscriberName || '—'],
      ['Cancel Date', formatDate(header?.cancelDate)],
      ['As on', formatDate(date)],
    ],
    columns: receiptColumns,
    rows: receipts.map((row) => [
      formatDate(row.date),
      row.receiptNo,
      row.mode,
      row.chequeNo || '',
      row.monthYear || '',
      money(row.dividend),
      money(row.netPayable),
      money(row.subAmt),
      money(row.penInc),
      money(row.others),
      money(row.discount),
      money(row.rectTotal),
      creditOrDue(row.creditOrDue),
      row.remarks || '',
    ]),
    footer: totals
      ? [
          'Total',
          '',
          '',
          '',
          '',
          money(totals.dividend),
          money(totals.netPayable),
          money(totals.subAmt),
          money(totals.penInc),
          money(totals.others),
          money(totals.discount),
          money(totals.rectTotal),
          '',
          '',
        ]
      : undefined,
    orientation: 'landscape',
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Removal Member Account Copy"
        description="Complete account statement of a removed member ticket with receipts and dues."
        icon={UserX}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and removed ticket, pick the sections to include, then generate."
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
              <span className="text-danger">*</span> Group &amp; Ticket
            </label>
            <div className="d-flex gap-2">
              <select
                className="form-select"
                value={groupId}
                onChange={(e) => {
                  setGroupId(e.target.value);
                  setTicketNumber('');
                }}
              >
                <option value="">Select group</option>
                {branchGroups.map((g) => (
                  <option key={g.groupId} value={g.groupId}>
                    {g.groupCode}
                  </option>
                ))}
              </select>
              <input
                className="form-control"
                style={{ maxWidth: 90 }}
                placeholder="Tkt"
                value={ticketNumber}
                onChange={(e) => setTicketNumber(e.target.value)}
                list="removed-tickets"
              />
              <datalist id="removed-tickets">
                {removedForGroup.map((m) => (
                  <option key={m.removalId} value={m.ticketNumber}>
                    {m.subscriberName}
                  </option>
                ))}
              </datalist>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Subscriber</label>
            <input className="form-control" value={subscriber} placeholder="Auto-filled from ticket" readOnly />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="col-12">
            <label className="form-label small mb-1">Include in report</label>
            <div className="rpt-toggles">
              <ReportToggle
                id="rmacAllReceipts"
                label="All receipts"
                checked={allReceipts}
                onChange={setAllReceipts}
              />
              <ReportToggle
                id="rmacAuction"
                label="Auction particulars"
                checked={auctionParticulars}
                onChange={setAuctionParticulars}
              />
              <ReportToggle
                id="rmacDue"
                label="Due information"
                checked={dueInformation}
                onChange={setDueInformation}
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
          title="Cancel Member Account Copy"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · As on <strong>{formatDate(date)}</strong>
            </>
          }
          icon={FileText}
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
                <ReportStat label="Group Value" value={money(header.groupValue)} />
                <ReportStat label="Paid Up To" value={header.paidUpTo} tone="primary" />
                <ReportStat label="Receipts" value={receipts.length} />
                <ReportStat label="Total Received" value={money(totals?.rectTotal)} tone="success" />
                {dueInformation && dueSchedule.length > 0 ? (
                  <ReportStat label="Net Due" value={money(result?.dueTotal)} tone="warning" />
                ) : null}
              </div>

              <h4 className="rpt-section-title">Member Particulars</h4>
              <ReportDetails
                items={[
                  ['Subscriber Name', header.subscriberName],
                  ['Address', header.address || '—'],
                  ['Agent Name', header.agentName || '—'],
                  ['Agent Code', header.agentCode || '—'],
                ]}
              />

              <h4 className="rpt-section-title">Chit Details</h4>
              <ReportDetails
                items={[
                  ['Chit Reference', header.chitReference],
                  ['Group Value', money(header.groupValue)],
                  ['No. of Installments', header.noOfInstallments],
                  ['Bye-Law No', header.byeLawNo || '—'],
                  ['Bye-Law Date', formatDate(header.byeLawDate)],
                  ['Commencement', formatDate(header.commencement)],
                  ['Closing Date', formatDate(header.closingDate)],
                  ['Enrol Date', formatDate(header.enrolDate)],
                  ['L.P. Date', formatDate(header.lpDate)],
                  ['Paid Up To', header.paidUpTo],
                  ['Position', header.position || '—'],
                  ['Cancel Date', formatDate(header.cancelDate)],
                ]}
              />

              <h4 className="rpt-section-title">Receipt Details</h4>
              <div className="rpt-table-wrap">
                <table className="table rpt-table align-middle">
                  <thead>
                    <tr>
                      <th className="is-center">S.No</th>
                  {receiptColumns.map((col) => (
                        <th key={col.header} className={col.align === 'right' ? 'text-end' : undefined}>
                          {col.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <ReportTableState
                      colSpan={15}
                      loading={false}
                      empty={receipts.length === 0}
                      emptyText="No receipts found for this ticket."
                    />
                    {receipts.map((row, idx) => (
                      <tr key={`${row.receiptNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                        <td>{formatDate(row.date)}</td>
                        <td className="fw-semibold">{row.receiptNo}</td>
                        <td>{row.mode || '—'}</td>
                        <td>{row.chequeNo || '—'}</td>
                        <td>{row.monthYear || '—'}</td>
                        <td className="text-end">{money(row.dividend)}</td>
                        <td className="text-end">{money(row.netPayable)}</td>
                        <td className="text-end">{money(row.subAmt)}</td>
                        <td className="text-end">{money(row.penInc)}</td>
                        <td className="text-end">{money(row.others)}</td>
                        <td className="text-end">{money(row.discount)}</td>
                        <td className="text-end fw-semibold">{money(row.rectTotal)}</td>
                        <td className="text-end">{creditOrDue(row.creditOrDue)}</td>
                        <td>{row.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                  {receipts.length > 0 && totals ? (
                    <tfoot>
                      <tr>
                        <td></td>
                    <td colSpan={6}>Total</td>
                        <td className="text-end">{money(totals.dividend)}</td>
                        <td className="text-end">{money(totals.netPayable)}</td>
                        <td className="text-end">{money(totals.subAmt)}</td>
                        <td className="text-end">{money(totals.penInc)}</td>
                        <td className="text-end">{money(totals.others)}</td>
                        <td className="text-end">{money(totals.discount)}</td>
                        <td className="text-end">{money(totals.rectTotal)}</td>
                        <td colSpan={3} />
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>

              {dueInformation && dueSchedule.length > 0 ? (
                <div className="row g-3">
                  <div className="col-md-6">
                    <h4 className="rpt-section-title">Due Information</h4>
                    <div className="rpt-table-wrap">
                      <table className="table rpt-table align-middle">
                        <thead>
                          <tr>
                            <th className="is-center">S.No</th>
                  <th>Installment No</th>
                            <th>Month</th>
                            <th className="text-end">Dividend</th>
                            <th className="text-end">Net Due</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dueSchedule.map((row, index) => (
                            <tr key={row.installmentNo}>
                      <td className="is-center">{index + 1}</td>
                              <td className="fw-semibold">{row.installmentNo}</td>
                              <td>{row.month || '—'}</td>
                              <td className="text-end">{money(row.dividend)}</td>
                              <td className="text-end">{money(row.netDue)}</td>
                            </tr>
                          ))}
                          <tr className="rpt-row-total">
                            <td colSpan={4}>Net Due Amount</td>
                            <td className="text-end">{money(result?.dueTotal)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : null}

              <ReportSignatures />
            </>
          )}
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch, group and removed ticket above, then click Generate to view the account copy." />
      )}
    </div>
  );
}
