import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type GroupWiseOutstandingMember,
  type OutstandingReportLookups,
} from '../../../services/outstandingReportService';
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

const PAGE_PATH = '/reports/outstandings/group-wise-outstanding';

type GroupBlock = {
  groupId: number;
  groupCode: string;
  commencementDate: string | null;
  terminationDate: string | null;
  members: GroupWiseOutstandingMember[];
};

export default function GroupWiseOutstandingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<OutstandingReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [groupChoice, setGroupChoice] = useState('Both');
  const [date, setDate] = useState(todayIso());
  const [groups, setGroups] = useState<GroupBlock[]>([]);
  const [reportDate, setReportDate] = useState('');
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await outstandingReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void outstandingReportApi
      .lookups(Number(branchId))
      .then((data) => {
        setLookups(data);
        setGroupId('');
      })
      .catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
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
      const result = await outstandingReportApi.groupWise({
        branchId: Number(branchId),
        groupId: groupId ? Number(groupId) : undefined,
        date,
        groupChoice,
      });
      setGroups(result.groups ?? []);
      setReportDate(result.reportDate);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate group wise outstanding.'));
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Group Wise Outstanding"
        description="Reports → Out Standings → Group Wise out Standings"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Group Wise Outstanding Report">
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
            <label className="form-label small mb-1">Group</label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">All Groups</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Groups (Status)</label>
            <div className="d-flex flex-wrap gap-3 pt-2">
              {(lookups?.groupChoices ?? ['Running', 'Closed', 'Both']).map((choice) => (
                <label key={choice} className="form-check-label small">
                  <input
                    type="radio"
                    className="form-check-input me-1"
                    checked={groupChoice === choice}
                    onChange={() => setGroupChoice(choice)}
                  />
                  {choice}
                </label>
              ))}
            </div>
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
        </div>
        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        loading ? (
          <ReportCard title="Loading">
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          </ReportCard>
        ) : groups.length === 0 ? (
          <ReportCard title="Group Wise Outstanding Report">
            <div className="text-center text-muted py-3">No records found.</div>
          </ReportCard>
        ) : (
          groups.map((group) => (
            <ReportCard key={group.groupId} title={`Group: ${group.groupCode}`}>
              <div className="d-flex flex-wrap gap-4 small mb-3 border-bottom pb-2">
                <div>
                  <strong>Commence Dt:</strong> {formatDate(group.commencementDate)}
                </div>
                <div>
                  <strong>Termination Date:</strong> {formatDate(group.terminationDate)}
                </div>
                <div>
                  <strong>Report Date:</strong> {formatDate(reportDate)}
                </div>
              </div>
              <div className="table-responsive">
                <table className="table table-bordered table-sm align-middle mb-0">
                  <thead className="table-primary">
                    <tr>
                      <th>ChitNo</th>
                      <th>SubName</th>
                      <th>Status</th>
                      <th>DuesIns</th>
                      <th className="text-end">PrevDue</th>
                      <th className="text-end">Current Due</th>
                      <th className="text-end">Net Due</th>
                      <th className="text-end">DCBalance</th>
                      <th>Agent/City</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.members.map((row, idx) => (
                      <tr key={`${group.groupId}-${row.chitNo}-${idx}`}>
                        <td>{row.chitNo}</td>
                        <td>{row.subName}</td>
                        <td>{row.status}</td>
                        <td>{row.duesIns}</td>
                        <td className="text-end">{money(row.prevDue)}</td>
                        <td className="text-end">{money(row.currentDue)}</td>
                        <td className="text-end">{money(row.netDue)}</td>
                        <td className="text-end">{money(row.dcBalance)}</td>
                        <td>{row.agentCity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ReportSignatures />
            </ReportCard>
          ))
        )
      ) : null}
    </div>
  );
}
