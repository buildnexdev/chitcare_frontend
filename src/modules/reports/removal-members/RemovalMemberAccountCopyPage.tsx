import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/removal-members/removal-member-account-copy';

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

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Removal Member Account Copy"
        description="Reports → Removal Members → Removal Members Account Copy"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Cancel Member Account Copy">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
            >
              <option value="">Select</option>
              {(lookups?.branches ?? []).map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Group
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
                <option value="">Select</option>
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
          <div className="col-md-3">
            <label className="form-label small mb-1">Subscriber</label>
            <input className="form-control" value={subscriber} readOnly />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Date
            </label>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="col-12 d-flex flex-wrap gap-4">
            <label className="form-check-label small">
              <input
                type="checkbox"
                className="form-check-input me-1"
                checked={allReceipts}
                onChange={(e) => setAllReceipts(e.target.checked)}
              />
              All Receipts
            </label>
            <label className="form-check-label small">
              <input
                type="checkbox"
                className="form-check-input me-1"
                checked={auctionParticulars}
                onChange={(e) => setAuctionParticulars(e.target.checked)}
              />
              Auction Particulars
            </label>
            <label className="form-check-label small">
              <input
                type="checkbox"
                className="form-check-input me-1"
                checked={dueInformation}
                onChange={(e) => setDueInformation(e.target.checked)}
              />
              Due Information
            </label>
          </div>
        </div>
        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated && header ? (
        <>
          <ReportCard title="Member Particulars">
            <div className="row small g-3">
              <div className="col-md-4">
                <div>
                  <strong>Name & Address</strong>
                </div>
                <div>{header.subscriberName}</div>
                <div>{header.address}</div>
                <div className="mt-2">
                  <strong>Agent Name:</strong> {header.agentName}
                </div>
                <div>
                  <strong>Agent Code:</strong> {header.agentCode}
                </div>
              </div>
              <div className="col-md-4">
                <div>
                  <strong>Chit Reference:</strong> {header.chitReference}
                </div>
                <div>
                  <strong>Group Value:</strong> {money(header.groupValue)}
                </div>
                <div>
                  <strong>No. Of Installments:</strong> {header.noOfInstallments}
                </div>
                <div>
                  <strong>Bye-Law No.:</strong> {header.byeLawNo}
                </div>
                <div>
                  <strong>Bye-Law Date:</strong> {formatDate(header.byeLawDate)}
                </div>
                <div>
                  <strong>Commencement:</strong> {formatDate(header.commencement)}
                </div>
                <div>
                  <strong>Closing Date:</strong> {formatDate(header.closingDate)}
                </div>
              </div>
              <div className="col-md-4">
                <div>
                  <strong>Enrol Date:</strong> {formatDate(header.enrolDate)}
                </div>
                <div>
                  <strong>L.P. Date:</strong> {formatDate(header.lpDate)}
                </div>
                <div>
                  <strong>Paid Up To:</strong> {header.paidUpTo}
                </div>
                <div>
                  <strong>Position:</strong> {header.position}
                </div>
                <div>
                  <strong>Cancel Date:</strong> {formatDate(header.cancelDate)}
                </div>
              </div>
            </div>
          </ReportCard>

          <ReportCard title="Receipt Details">
            <div className="table-responsive">
              <table className="table table-bordered table-sm align-middle mb-0">
                <thead className="table-primary">
                  <tr>
                    <th colSpan={2} className="text-center">
                      Receipt Details
                    </th>
                    <th rowSpan={2}>Mode</th>
                    <th rowSpan={2}>Cheque No</th>
                    <th rowSpan={2}>Month & Year</th>
                    <th rowSpan={2} className="text-end">
                      Dividend
                    </th>
                    <th rowSpan={2} className="text-end">
                      Net Payable
                    </th>
                    <th colSpan={5} className="text-center">
                      Receipt Information
                    </th>
                    <th rowSpan={2} className="text-end">
                      Credit or Due
                    </th>
                    <th rowSpan={2}>Remarks</th>
                  </tr>
                  <tr>
                    <th>Date</th>
                    <th>No</th>
                    <th className="text-end">SubAmt</th>
                    <th className="text-end">PenInc</th>
                    <th className="text-end">Others</th>
                    <th className="text-end">Discount</th>
                    <th className="text-end">Rect. Total</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={14} className="text-center py-3">
                        <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                      </td>
                    </tr>
                  ) : (result?.receipts ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={14} className="text-center text-muted py-3">
                        No receipts found.
                      </td>
                    </tr>
                  ) : (
                    result?.receipts.map((row, idx) => (
                      <tr key={`${row.receiptNo}-${idx}`}>
                        <td>{formatDate(row.date)}</td>
                        <td>{row.receiptNo}</td>
                        <td>{row.mode}</td>
                        <td>{row.chequeNo}</td>
                        <td>{row.monthYear}</td>
                        <td className="text-end">{money(row.dividend)}</td>
                        <td className="text-end">{money(row.netPayable)}</td>
                        <td className="text-end">{money(row.subAmt)}</td>
                        <td className="text-end">{money(row.penInc)}</td>
                        <td className="text-end">{money(row.others)}</td>
                        <td className="text-end">{money(row.discount)}</td>
                        <td className="text-end">{money(row.rectTotal)}</td>
                        <td className="text-end">
                          {money(Math.abs(row.creditOrDue))}
                          {row.creditOrDue < 0 ? ' Dr' : ''}
                        </td>
                        <td>{row.remarks}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                {(result?.receipts ?? []).length > 0 ? (
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={5}>Total</td>
                      <td className="text-end">{money(result?.receiptTotals.dividend)}</td>
                      <td className="text-end">{money(result?.receiptTotals.netPayable)}</td>
                      <td className="text-end">{money(result?.receiptTotals.subAmt)}</td>
                      <td className="text-end">{money(result?.receiptTotals.penInc)}</td>
                      <td className="text-end">{money(result?.receiptTotals.others)}</td>
                      <td className="text-end">{money(result?.receiptTotals.discount)}</td>
                      <td className="text-end">{money(result?.receiptTotals.rectTotal)}</td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          </ReportCard>

          {dueInformation && (result?.dueSchedule ?? []).length > 0 ? (
            <ReportCard title="Due Information">
              <div className="table-responsive" style={{ maxWidth: 520 }}>
                <table className="table table-bordered table-sm align-middle mb-0">
                  <thead className="table-primary">
                    <tr>
                      <th>Installment No</th>
                      <th className="text-center">Month</th>
                      <th className="text-end">Dividend</th>
                      <th className="text-end">Net Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result?.dueSchedule.map((row) => (
                      <tr key={row.installmentNo}>
                        <td>{row.installmentNo}</td>
                        <td className="text-center">{row.month}</td>
                        <td className="text-end">{money(row.dividend)}</td>
                        <td className="text-end">{money(row.netDue)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={3} className="text-end">
                        Net Due Amount :
                      </td>
                      <td className="text-end">{money(result?.dueTotal)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </ReportCard>
          ) : null}

          <ReportSignatures />
        </>
      ) : null}
    </div>
  );
}
