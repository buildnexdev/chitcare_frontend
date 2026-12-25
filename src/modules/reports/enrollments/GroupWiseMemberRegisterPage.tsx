/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise member register page for the reports enrollments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, SlidersHorizontal, UsersRound } from 'lucide-react';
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
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from './reportExport';
import {
  formatDate,
  money,
  ReportActions,
  ReportCard,
  ReportDetails,
  ReportPlaceholder,
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  ReportToggle,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/group-wise-member-register';
const AGENT_TYPES = ['Business', 'Collection'] as const;

/*
 * This function is used to define the GroupWiseMemberRegisterPage type.
*/
export default function GroupWiseMemberRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [agentType, setAgentType] = useState<(typeof AGENT_TYPES)[number]>('Business');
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
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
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

  const colSpan = addressPrint ? 7 : 6;
  const groupNameById = useMemo(
    () => new Map(groups.map((g) => [g.groupId, g.groupName])),
    [groups]
  );

  const exportInput = (): ReportExportInput => ({
    title: 'Group Wise Members Register',
    fileName: `group-wise-member-register-${branchName || branchId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Report Date', formatDate(reportDate)],
      ['Agent Type', agentType],
      ['Date Range', dateRange],
    ],
    columns: [
      { header: 'Group' },
      { header: 'S.No', align: 'right' },
      { header: 'Chit No' },
      { header: 'Subscriber Name' },
      { header: 'Enrol Date' },
      { header: 'Agent' },
      { header: 'Position' },
      ...(addressPrint ? [{ header: 'Address' }] : []),
    ],
    rows: members.map((row) => [
      groupNameById.get(row.groupId) ?? '',
      row.sno,
      row.chitNo,
      row.subscriberName,
      formatDate(row.enrolDate),
      row.agentName || '',
      row.position,
      ...(addressPrint ? [row.address || ''] : []),
    ]),
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Group Wise Member Register"
        description="Members of each chit group with group details, agent and position."
        icon={UsersRound}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and agent options, then generate the register."
        icon={SlidersHorizontal}
        className="d-print-none"
      >
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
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
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Agent Type</label>
            <ReportSegment
              ariaLabel="Agent type"
              options={AGENT_TYPES}
              value={agentType}
              onChange={setAgentType}
            />
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Agent</label>
            <select
              className="form-select"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
            >
              <option value="">All agents</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Options</label>
            <ReportToggle
              id="addressPrint"
              label="Print member address"
              checked={addressPrint}
              onChange={setAddressPrint}
            />
          </div>
        </div>

        <ReportActions
          generating={loading}
          canPrint={generated && !loading && members.length > 0}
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
          title="Group Wise Members Register"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Report Date{' '}
              <strong>{formatDate(reportDate)}</strong> · {agentType} agents · {dateRange}
            </>
          }
          icon={BookOpen}
        >
          {loading ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState colSpan={1} loading empty={false} emptyText="" />
                </tbody>
              </table>
            </div>
          ) : groups.length === 0 ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={1}
                    loading={false}
                    empty
                    emptyText="No groups found for the selected filters."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Groups" value={groups.length} />
                <ReportStat label="Members" value={members.length} tone="primary" />
              </div>

              {groups.map((group) => {
                const groupMembers = members.filter((m) => m.groupId === group.groupId);
                return (
                  <div key={group.groupId} className="rpt-group-block">
                    <h4 className="rpt-section-title">
                      {group.groupName}
                      <span className="rpt-pill rpt-pill--success">
                        {groupMembers.length} members
                      </span>
                    </h4>
                    <ReportDetails
                      items={[
                        ['Chit Amount', money(group.chitAmt)],
                        ['Installments', group.installments],
                        ['Commencement', formatDate(group.commencementDate)],
                        ['Termination', formatDate(group.terminationDate)],
                        ['Auction Day', group.auctionDay || '—'],
                        ['Auction Time', group.auctionTime || '—'],
                        [
                          'Bye-Law',
                          `${group.byeLawNo || '—'} / ${formatDate(group.byeLawDate)}`,
                        ],
                      ]}
                    />
                    <div className="rpt-table-wrap">
                      <table className="table rpt-table align-middle">
                        <thead>
                          <tr>
                            <th className="text-end">S.No</th>
                            <th>Chit No</th>
                            <th>Subscriber Name</th>
                            <th>Enrol Date</th>
                            <th>Agent</th>
                            <th>Position</th>
                            {addressPrint ? <th>Address</th> : null}
                          </tr>
                        </thead>
                        <tbody>
                          <ReportTableState
                            colSpan={colSpan}
                            loading={false}
                            empty={groupMembers.length === 0}
                            emptyText="No members in this group."
                          />
                          {groupMembers.map((row) => (
                            <tr key={`${row.groupId}-${row.chitNo}-${row.sno}`}>
                              <td className="text-end">{row.sno}</td>
                              <td className="fw-semibold">{row.chitNo}</td>
                              <td>{row.subscriberName}</td>
                              <td>{formatDate(row.enrolDate)}</td>
                              <td>{row.agentName || '—'}</td>
                              <td>{row.position}</td>
                              {addressPrint ? <td>{row.address || '—'}</td> : null}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and options above, then click Generate to view the group wise member register." />
      )}
    </div>
  );
}
