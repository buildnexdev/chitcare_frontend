import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type GroupWiseHeader,
  type GroupWiseMemberRow,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/group-wise-member-register';

export default function GroupWiseMemberRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [agentType, setAgentType] = useState<'Business' | 'Collection'>('Business');
  const [dateRange, setDateRange] = useState('All');
  const [agentId, setAgentId] = useState('');
  const [addressPrint, setAddressPrint] = useState(false);
  const [groups, setGroups] = useState<GroupWiseHeader[]>([]);
  const [members, setMembers] = useState<GroupWiseMemberRow[]>([]);
  const [reportDate, setReportDate] = useState('');
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLookups = async (selectedBranch?: string) => {
    const data = await enrollmentReportApi.lookups(
      selectedBranch ? Number(selectedBranch) : undefined
    );
    setLookups(data);
    if (!selectedBranch && data.branches[0]) {
      setBranchId(String(data.branches[0].branchId));
    }
  };

  useEffect(() => {
    void loadLookups().catch(() => setLookups(null));
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void loadLookups(branchId).catch(() => undefined);
  }, [branchId]);

  const branchGroups = useMemo(
    () => (lookups?.groups ?? []).filter((g) => String(g.branchId) === branchId),
    [lookups, branchId]
  );
  const branchAgents = useMemo(
    () => (lookups?.agents ?? []).filter((a) => !a.branchId || String(a.branchId) === branchId),
    [lookups, branchId]
  );

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.groupWiseMembers({
        branchId: Number(branchId),
        groupId: groupId ? Number(groupId) : undefined,
        agentType,
        dateRange,
        agentId: agentId ? Number(agentId) : undefined,
        addressPrint: addressPrint ? 1 : 0,
      });
      setGroups(result.groups ?? []);
      setMembers(result.members ?? []);
      setReportDate(result.reportDate ?? '');
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate group wise member register.'));
      setGroups([]);
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Group Wise Member Register"
        description="Reports → Enrolments → Group Wise Member Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Group Wise Members Register">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Branch
            </label>
            <select
              className="form-select"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setGroupId('');
                setAgentId('');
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
          <div className="col-md-4">
            <label className="form-label small mb-1">Chit Group</label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">All Groups</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode} — {g.groupName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              {['All', 'This Month', 'This Year'].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">Agent Type</label>
            <div className="d-flex gap-3 mt-1">
              {(['Business', 'Collection'] as const).map((type) => (
                <label key={type} className="form-check">
                  <input
                    type="radio"
                    className="form-check-input"
                    checked={agentType === type}
                    onChange={() => setAgentType(type)}
                  />
                  <span className="form-check-label ms-1">{type}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="col-md-4">
            <label className="form-label small mb-1">Buzz. Agent</label>
            <select
              className="form-select"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
            >
              <option value="">All</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4 d-flex align-items-end">
            <div className="form-check">
              <input
                id="addressPrint"
                type="checkbox"
                className="form-check-input"
                checked={addressPrint}
                onChange={(e) => setAddressPrint(e.target.checked)}
              />
              <label className="form-check-label" htmlFor="addressPrint">
                Address Print
              </label>
            </div>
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
        <ReportCard title="Report Result">
          <div className="small text-muted mb-2">
            Report Date: <strong>{formatDate(reportDate)}</strong>
          </div>

          {groups.map((group) => {
            const groupMembers = members.filter((m) => m.groupId === group.groupId);
            return (
              <div key={group.groupId} className="mb-4">
                <div className="row g-2 small mb-2">
                  <div className="col-md-3">
                    <strong>Group:</strong> {group.groupName}
                  </div>
                  <div className="col-md-3">
                    <strong>Chit Amt:</strong> {money(group.chitAmt)}
                  </div>
                  <div className="col-md-3">
                    <strong>Inst.:</strong> {group.installments}
                  </div>
                  <div className="col-md-3">
                    <strong>Comm. Date:</strong> {formatDate(group.commencementDate)}
                  </div>
                  <div className="col-md-3">
                    <strong>Auction Day:</strong> {group.auctionDay || '—'}
                  </div>
                  <div className="col-md-3">
                    <strong>Term. Date:</strong> {formatDate(group.terminationDate)}
                  </div>
                  <div className="col-md-3">
                    <strong>Auction Time:</strong> {group.auctionTime || '—'}
                  </div>
                  <div className="col-md-3">
                    <strong>ByeLaw:</strong> {group.byeLawNo || '—'} /{' '}
                    {formatDate(group.byeLawDate)}
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="table table-bordered table-sm align-middle mb-0">
                    <thead className="table-primary">
                      <tr>
                        <th>SNO</th>
                        <th>ChitNo</th>
                        <th>Subscriber Name</th>
                        <th>EnrolDate</th>
                        <th>AgntName</th>
                        <th>Position</th>
                        {addressPrint ? <th>Address</th> : null}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={addressPrint ? 7 : 6} className="text-center py-3">
                            <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                          </td>
                        </tr>
                      ) : groupMembers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={addressPrint ? 7 : 6}
                            className="text-center py-3 text-muted"
                          >
                            No members in this group.
                          </td>
                        </tr>
                      ) : (
                        groupMembers.map((row) => (
                          <tr key={`${row.groupId}-${row.chitNo}-${row.sno}`}>
                            <td>{row.sno}</td>
                            <td>{row.chitNo}</td>
                            <td>{row.subscriberName}</td>
                            <td>{formatDate(row.enrolDate)}</td>
                            <td>{row.agentName || '—'}</td>
                            <td>{row.position}</td>
                            {addressPrint ? <td>{row.address || '—'}</td> : null}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}

          {!loading && groups.length === 0 ? (
            <div className="text-center text-muted py-3">No groups found.</div>
          ) : null}

          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
