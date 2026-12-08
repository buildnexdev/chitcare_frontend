import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type MemberAccountCopyResult,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
  todayIso,
} from './reportShared';

type Props = {
  mode?: 'receipt' | 'installment';
};

const paths = {
  receipt: '/reports/enrolments/member-account-copy',
  installment: '/reports/enrolments/member-account-copy-inst-no-wise',
} as const;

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

  return (
    <div className="emp-list-page">
      <PageHeader
        title={
          installmentWise
            ? 'Member Account Copy (Inst No Wise)'
            : 'Member Account Copy'
        }
        description={
          installmentWise
            ? 'Reports → Enrolments → Member Account Copy (Installment Number Wise)'
            : 'Reports → Enrolments → Member Account Copy (Receipt Date Wise)'
        }
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Account Copy">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-md-3">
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
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">Select</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Ticket number
            </label>
            <input
              className="form-control"
              value={ticketNumber}
              onChange={(e) => setTicketNumber(e.target.value)}
              placeholder="e.g. 2"
            />
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Upto Date</label>
            <input
              type="date"
              className="form-control"
              value={uptoDate}
              onChange={(e) => setUptoDate(e.target.value)}
              disabled={allReceipts}
            />
          </div>
          <div className="col-12 d-flex flex-wrap gap-3">
            <label className="form-check">
              <input
                type="checkbox"
                className="form-check-input"
                checked={allReceipts}
                onChange={(e) => setAllReceipts(e.target.checked)}
              />
              <span className="form-check-label ms-1">All Receipts</span>
            </label>
            <label className="form-check">
              <input
                type="checkbox"
                className="form-check-input"
                checked={guarantor}
                onChange={(e) => setGuarantor(e.target.checked)}
              />
              <span className="form-check-label ms-1">Guarantor</span>
            </label>
            <label className="form-check">
              <input
                type="checkbox"
                className="form-check-input"
                checked={auctionParticulars}
                onChange={(e) => setAuctionParticulars(e.target.checked)}
              />
              <span className="form-check-label ms-1">Auction Particulars</span>
            </label>
            <label className="form-check">
              <input
                type="checkbox"
                className="form-check-input"
                checked={dueInformation}
                onChange={(e) => setDueInformation(e.target.checked)}
              />
              <span className="form-check-label ms-1">Due Information</span>
            </label>
            <label className="form-check">
              <input
                type="checkbox"
                className="form-check-input"
                checked={paymentPosition}
                onChange={(e) => setPaymentPosition(e.target.checked)}
              />
              <span className="form-check-label ms-1">Payment Position</span>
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

      {generated ? (
        <ReportCard title="Account Copy Result">
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : !header ? (
            <div className="text-center text-muted py-3">No data.</div>
          ) : (
            <>
              <div className="row g-2 small mb-3">
                <div className="col-md-6">
                  <div>
                    <strong>{header.subscriberName}</strong>
                  </div>
                  <div>S/o / W/o: {header.fatherSpouseName || '—'}</div>
                  <div>{header.address || '—'}</div>
                  {header.guarantor ? (
                    <div className="mt-1">
                      Guarantor: {header.guarantor.name || '—'}{' '}
                      {header.guarantor.contact ? `(${header.guarantor.contact})` : ''}
                    </div>
                  ) : null}
                </div>
                <div className="col-md-6">
                  <div>Chit Reference: {header.chitReference}</div>
                  <div>Group Value: {money(header.groupValue)}</div>
                  <div>No of Installments: {header.noOfInstallments}</div>
                  <div>
                    Bye Law No & Date: {header.byeLawNo || '—'}, {formatDate(header.byeLawDate)}
                  </div>
                  <div>Commencement: {formatDate(header.commencement)}</div>
                  <div>Closing Date: {formatDate(header.closingDate)}</div>
                  <div>
                    Balance: {money(Math.abs(header.balance))} {header.balanceSide}
                  </div>
                  <div>Enrol Date: {formatDate(header.enrolDate)}</div>
                  <div>L.P. Date: {formatDate(header.lpDate)}</div>
                  <div>Paid Up To: {header.paidUpTo}</div>
                  <div>Position: {header.position}</div>
                </div>
              </div>

              <div className="table-responsive mb-3">
                <table className="table table-bordered table-sm align-middle mb-0">
                  <thead className="table-primary">
                    {installmentWise ? (
                      <tr>
                        <th>Date</th>
                        <th>Tr No</th>
                        <th>No</th>
                        <th>Cash/Cheque</th>
                        <th>Month & Year</th>
                        <th className="text-end">Dividend</th>
                        <th className="text-end">Inst_Amt</th>
                        <th className="text-end">Sub.Amt</th>
                        <th className="text-end">Charges</th>
                        <th className="text-end">RecTotal</th>
                        <th className="text-end">Divnd Cut</th>
                        <th>DSlip#</th>
                        <th>DSDate</th>
                      </tr>
                    ) : (
                      <tr>
                        <th>Date</th>
                        <th>Receipt No</th>
                        <th>Mode</th>
                        <th>Cheque No</th>
                        <th>Month & Year</th>
                        <th className="text-end">Dividend</th>
                        <th className="text-end">Net Payable</th>
                        <th className="text-end">Inst Amt</th>
                        <th className="text-end">Sub Amt</th>
                        <th className="text-end">Disc</th>
                        <th className="text-end">Charges</th>
                        <th className="text-end">Rect. Total</th>
                        <th className="text-end">Credit or Due</th>
                        <th>Remarks</th>
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {(result?.receipts ?? []).length === 0 ? (
                      <tr>
                        <td
                          colSpan={installmentWise ? 13 : 14}
                          className="text-center text-muted py-3"
                        >
                          No receipts found.
                        </td>
                      </tr>
                    ) : installmentWise ? (
                      result?.receipts.map((row, idx) => (
                        <tr key={`${row.receiptNo}-${idx}`}>
                          <td>{formatDate(row.date)}</td>
                          <td>{row.trNo || '—'}</td>
                          <td>{row.receiptNo}</td>
                          <td>{row.chequeNo || row.mode || '—'}</td>
                          <td>{row.monthYear || '—'}</td>
                          <td className="text-end">{money(row.dividend)}</td>
                          <td className="text-end">{money(row.instAmt)}</td>
                          <td className="text-end">{money(row.subAmt)}</td>
                          <td className="text-end">{money(row.charges)}</td>
                          <td className="text-end">{money(row.rectTotal)}</td>
                          <td className="text-end">{money(row.dividendCut ?? 0)}</td>
                          <td>{row.dSlipNo || '—'}</td>
                          <td>{formatDate(row.dsDate)}</td>
                        </tr>
                      ))
                    ) : (
                      result?.receipts.map((row, idx) => (
                        <tr key={`${row.receiptNo}-${idx}`}>
                          <td>{formatDate(row.date)}</td>
                          <td>{row.receiptNo}</td>
                          <td>{row.mode}</td>
                          <td>{row.chequeNo || '—'}</td>
                          <td>{row.monthYear || '—'}</td>
                          <td className="text-end">{money(row.dividend)}</td>
                          <td className="text-end">{money(row.netPayable)}</td>
                          <td className="text-end">{money(row.instAmt)}</td>
                          <td className="text-end">{money(row.subAmt)}</td>
                          <td className="text-end">{money(row.disc)}</td>
                          <td className="text-end">{money(row.charges)}</td>
                          <td className="text-end">{money(row.rectTotal)}</td>
                          <td className="text-end">{money(row.creditOrDue)}</td>
                          <td>{row.remarks || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="row g-3 mb-3">
                {result?.dueInformation ? (
                  <div className="col-md-6">
                    <h6 className="fw-semibold">Due Information</h6>
                    <table className="table table-bordered table-sm mb-0">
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
                          <td className="text-end">{money(result.dueInformation.totalDue)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : null}

                {result?.auctionParticulars ? (
                  <div className="col-md-6">
                    <h6 className="fw-semibold">Auction Particulars</h6>
                    <table className="table table-bordered table-sm mb-0">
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
                          <td className="text-end">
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
                ) : null}
              </div>

              {(result?.paymentPosition ?? []).length > 0 ? (
                <div className="mb-2">
                  <h6 className="fw-semibold">Bid Payment Details</h6>
                  <div className="table-responsive">
                    <table className="table table-bordered table-sm mb-0">
                      <thead className="table-light">
                        <tr>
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
                            <td>{formatDate(row.paymentDate)}</td>
                            <td>{row.pymtSeries}</td>
                            <td>{row.pymtNo}</td>
                            <td className="text-end">{money(row.pymtAmt)}</td>
                            <td>{row.chequeNo || '—'}</td>
                            <td>{formatDate(row.issuedDate)}</td>
                            <td>{row.bankName || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              <ReportSignatures />
            </>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}

export function MemberAccountCopyInstWisePage() {
  return <MemberAccountCopyPage mode="installment" />;
}
