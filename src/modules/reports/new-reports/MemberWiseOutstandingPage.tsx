import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { newReportApi, type NewReportLookups } from '../../../services/newReportService';
import type { CompanyInfo } from '../../../services/accountReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { CompanyReportHeader } from '../accounts/accountsReportShared';
import { formatDate, money, ReportActions, ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/new-reports/member-wise-outstanding';

export default function MemberWiseOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NewReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [memberName, setMemberName] = useState('');
  const [groupStatus, setGroupStatus] = useState('Both');
  const [asOnDate, setAsOnDate] = useState(todayIso());
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [branchName, setBranchName] = useState('');
  const [resolvedMember, setResolvedMember] = useState('');
  const [memberAddress, setMemberAddress] = useState('');
  const [rows, setRows] = useState<
    Array<{
      sno: number;
      ticketNumber: string;
      type: string;
      ca: string;
      groupCode: string;
      prized: string;
      dueInst: number;
      prevDue: number;
      currentDue: number;
      netDue: number;
      dcBal: number;
      totDue: number;
    }>
  >([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void newReportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, []);

  const generate = async () => {
    setError(null);
    if (!branchId || !memberName.trim()) {
      setError('Branch and member name are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await newReportApi.memberWiseOutstanding({
        branchId: Number(branchId),
        memberName: memberName.trim(),
        groupStatus,
        asOnDate,
      });
      setCompany(result.company);
      setBranchName(result.branchName);
      setResolvedMember(result.memberName);
      setMemberAddress(result.memberAddress);
      setRows(result.data ?? []);
      setTotals(result.totals ?? {});
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate report.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Member Wise Outstanding"
        description="Reports → New Reports → Member Wise Outstanding"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Member Wise Outstanding">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select className="form-select" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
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
              <span className="text-danger">*</span> Member Name
            </label>
            <input
              className="form-control"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Search member name"
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Group Status</label>
            <select className="form-select" value={groupStatus} onChange={(e) => setGroupStatus(e.target.value)}>
              {(lookups?.groupStatuses ?? ['Running', 'Closed', 'Both']).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">As On Date</label>
            <input type="date" className="form-control" value={asOnDate} onChange={(e) => setAsOnDate(e.target.value)} />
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
        <ReportCard title="Member Wise Outstanding">
          <CompanyReportHeader
            company={company}
            title="Member Wise Outstanding"
            meta={`${resolvedMember} | ${memberAddress} | Branch: ${branchName} | ${formatDate(asOnDate)}`}
          />
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>Tkt.No.</th>
                    <th>Type</th>
                    <th>C.A.</th>
                    <th>Group</th>
                    <th>Prized</th>
                    <th className="text-end">Due Inst</th>
                    <th className="text-end">Prev Due</th>
                    <th className="text-end">Current Due</th>
                    <th className="text-end">Net Due</th>
                    <th className="text-end">DCBal</th>
                    <th className="text-end">Tot Due</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => (
                      <tr key={`${row.groupCode}-${row.ticketNumber}-${row.sno}`}>
                        <td>{row.ticketNumber}</td>
                        <td>{row.type}</td>
                        <td>{row.ca}</td>
                        <td>{row.groupCode}</td>
                        <td>{row.prized}</td>
                        <td className="text-end">{row.dueInst}</td>
                        <td className="text-end">{money(row.prevDue)}</td>
                        <td className="text-end">{money(row.currentDue)}</td>
                        <td className="text-end">{money(row.netDue)}</td>
                        <td className="text-end">{money(row.dcBal)}</td>
                        <td className="text-end">{money(row.totDue)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} className="text-center text-muted">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
                {rows.length ? (
                  <tfoot>
                    <tr className="fw-semibold">
                      <td colSpan={6} className="text-end">
                        TOTAL
                      </td>
                      <td className="text-end">{money(totals.prevDue ?? 0)}</td>
                      <td className="text-end">{money(totals.currentDue ?? 0)}</td>
                      <td className="text-end">{money(totals.netDue ?? 0)}</td>
                      <td className="text-end">{money(totals.dcBal ?? 0)}</td>
                      <td className="text-end">{money(totals.totDue ?? 0)}</td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}