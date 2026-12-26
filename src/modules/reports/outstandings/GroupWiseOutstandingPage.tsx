/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the group wise outstanding page for the reports outstandings.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, SlidersHorizontal, UsersRound } from 'lucide-react';
import { PageHeader, StatusBadge } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  outstandingReportApi,
  type GroupWiseOutstandingMember,
  type OutstandingReportLookups,
} from '../../../services/outstandingReportService';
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
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  todayIso,
} from '../enrollments/reportShared';

const PAGE_PATH = '/reports/outstandings/group-wise-outstanding';

/*
 * This function is used to define the GroupBlock type.
*/
type GroupBlock = {
  groupId: number;
  groupCode: string;
  commencementDate: string | null;
  terminationDate: string | null;
  members: GroupWiseOutstandingMember[];
};

/*
 * This function is used to define the AmountKey type.
*/
type AmountKey = 'prevDue' | 'currentDue' | 'netDue' | 'dcBalance';

/*
 * This function is used to define the sum type.
*/
const sum = (rows: GroupWiseOutstandingMember[], key: AmountKey) =>
  rows.reduce((total, row) => total + Number(row[key] || 0), 0);

/*
 * This function is used to define the GroupWiseOutstandingPage type.
*/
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
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const allMembers = useMemo(() => groups.flatMap((g) => g.members), [groups]);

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

  const exportInput = (): ReportExportInput => ({
    title: 'Group Wise Outstanding',
    fileName: `group-wise-outstanding-${branchName || branchId}-${date}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Groups', groupChoice],
      ['As on', formatDate(reportDate || date)],
    ],
    columns: [
      { header: 'Group' },
      { header: 'Chit No' },
      { header: 'Subscriber' },
      { header: 'Status' },
      { header: 'Dues Ins' },
      { header: 'Prev Due', align: 'right' },
      { header: 'Current Due', align: 'right' },
      { header: 'Net Due', align: 'right' },
      { header: 'DC Balance', align: 'right' },
      { header: 'Agent / City' },
    ],
    rows: groups.flatMap((group) => [
      ...group.members.map((row) => [
        group.groupCode,
        row.chitNo,
        row.subName,
        row.status,
        row.duesIns,
        money(row.prevDue),
        money(row.currentDue),
        money(row.netDue),
        money(row.dcBalance),
        row.agentCity,
      ]),
      [
        `${group.groupCode} Total`,
        '',
        '',
        '',
        '',
        money(sum(group.members, 'prevDue')),
        money(sum(group.members, 'currentDue')),
        money(sum(group.members, 'netDue')),
        money(sum(group.members, 'dcBalance')),
        '',
      ],
    ]),
    footer: [
      'Grand Total',
      '',
      '',
      '',
      '',
      money(sum(allMembers, 'prevDue')),
      money(sum(allMembers, 'currentDue')),
      money(sum(allMembers, 'netDue')),
      money(sum(allMembers, 'dcBalance')),
      '',
    ],
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Group Wise Outstanding"
        description="Member-wise dues for each chit group as on a selected date."
        icon={ClipboardList}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, group and date, then generate the outstanding report."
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
            <label className="form-label small mb-1">Group</label>
            <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">All groups</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Group Status</label>
            <ReportSegment
              options={lookups?.groupChoices ?? ['Running', 'Closed', 'Both']}
              value={groupChoice}
              onChange={setGroupChoice}
              ariaLabel="Group status"
            />
          </div>
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> As on Date
            </label>
            <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <ReportActions
          generating={loading}
          canPrint={generated && !loading && allMembers.length > 0}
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
          title="Group Wise Outstanding"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · {groupChoice} groups · As on{' '}
              {formatDate(reportDate || date)}
            </>
          }
          icon={UsersRound}
        >
          {loading || groups.length === 0 ? (
            <div className="rpt-table-wrap">
              <table className="table rpt-table">
                <tbody>
                  <ReportTableState
                    colSpan={2}
                    loading={loading}
                    empty={groups.length === 0}
                    emptyText="No outstanding found for the selected filters."
                  />
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="rpt-stats">
                <ReportStat label="Groups" value={groups.length} />
                <ReportStat label="Members" value={allMembers.length} />
                <ReportStat label="Previous Due" value={money(sum(allMembers, 'prevDue'))} tone="warning" />
                <ReportStat label="Current Due" value={money(sum(allMembers, 'currentDue'))} />
                <ReportStat label="Net Due" value={money(sum(allMembers, 'netDue'))} tone="primary" />
              </div>

              {groups.map((group) => (
                <div key={group.groupId} className="rpt-group-block">
                  <h4 className="rpt-section-title">
                    {group.groupCode}
                    <span className="rpt-pill">
                      {formatDate(group.commencementDate)} – {formatDate(group.terminationDate)}
                    </span>
                    <span className="rpt-pill rpt-pill--success">{group.members.length} members</span>
                  </h4>
                  <div className="rpt-table-wrap">
                    <table className="table rpt-table align-middle">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                  <th>Chit No</th>
                          <th>Subscriber</th>
                          <th>Status</th>
                          <th>Dues Ins</th>
                          <th className="text-end">Prev Due</th>
                          <th className="text-end">Current Due</th>
                          <th className="text-end">Net Due</th>
                          <th className="text-end">DC Balance</th>
                          <th>Agent / City</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.members.map((row, idx) => (
                          <tr key={`${group.groupId}-${row.chitNo}-${idx}`}>
                      <td className="is-center">{idx + 1}</td>
                            <td className="fw-semibold">{row.chitNo}</td>
                            <td>{row.subName}</td>
                            <td>
                              <StatusBadge>{row.status}</StatusBadge>
                            </td>
                            <td>{row.duesIns}</td>
                            <td className="text-end">{money(row.prevDue)}</td>
                            <td className="text-end">{money(row.currentDue)}</td>
                            <td className="text-end fw-semibold">{money(row.netDue)}</td>
                            <td className="text-end">{money(row.dcBalance)}</td>
                            <td>{row.agentCity || '—'}</td>
                          </tr>
                        ))}
                        <tr className="rpt-row-total">
                          <td colSpan={5}>Group Total</td>
                          <td className="text-end">{money(sum(group.members, 'prevDue'))}</td>
                          <td className="text-end">{money(sum(group.members, 'currentDue'))}</td>
                          <td className="text-end">{money(sum(group.members, 'netDue'))}</td>
                          <td className="text-end">{money(sum(group.members, 'dcBalance'))}</td>
                          <td />
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </>
          )}
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and date above, then click Generate to view the group wise outstanding." />
      )}
    </div>
  );
}
