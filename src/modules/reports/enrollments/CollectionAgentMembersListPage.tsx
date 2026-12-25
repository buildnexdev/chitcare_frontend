/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the collection agent members list page for the reports enrollments.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListChecks, SlidersHorizontal, UserRoundCog } from 'lucide-react';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type CollectionAgentMemberRow,
  type EnrollmentReportLookups,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { exportReportExcel, sendReportWhatsApp, exportReportPdf, type ReportExportInput } from './reportExport';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportPlaceholder,
  ReportSegment,
  ReportSignatures,
  ReportStat,
  ReportTableState,
  ReportToggle,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/collection-agent-member-list';

/*
 * This function is used to define the CollectionAgentMembersListPage type.
*/
export default function CollectionAgentMembersListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [agentId, setAgentId] = useState('');
  const [dateRange, setDateRange] = useState('All');
  const [groupChoice, setGroupChoice] = useState('Running');
  const [addressPrint, setAddressPrint] = useState(false);
  const [rows, setRows] = useState<CollectionAgentMemberRow[]>([]);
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

  const branchAgents = useMemo(
    () => (lookups?.agents ?? []).filter((a) => !a.branchId || String(a.branchId) === branchId),
    [lookups, branchId]
  );
  const branchName = useMemo(
    () => lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '',
    [lookups, branchId]
  );
  const agentName = useMemo(
    () => branchAgents.find((a) => String(a.agentId) === agentId)?.agentName ?? '',
    [branchAgents, agentId]
  );
  const groupCount = useMemo(() => new Set(rows.map((r) => r.group)).size, [rows]);

  const generate = async () => {
    setError(null);
    if (!branchId || !agentId) {
      setError('Branch and Agent are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.collectionAgentMembers({
        branchId: Number(branchId),
        agentId: Number(agentId),
        groupChoice,
        dateRange,
        addressPrint: addressPrint ? 1 : 0,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate collection agent members list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const colSpan = addressPrint ? 8 : 7;

  const exportInput = (): ReportExportInput => ({
    title: 'Collection Agent Wise Members List',
    fileName: `collection-agent-members-${agentName || agentId}`,
    meta: [
      ['Branch', branchName || '—'],
      ['Agent', agentName || '—'],
      ['Date Range', dateRange],
      ['Groups', groupChoice],
    ],
    columns: [
      { header: 'S.No', align: 'right' },
      { header: 'Group' },
      { header: 'Chit No' },
      { header: 'Subscriber Name' },
      { header: 'Enrol Date' },
      { header: 'Position' },
      { header: 'City' },
      ...(addressPrint ? [{ header: 'Address' }] : []),
    ],
    rows: rows.map((row) => [
      row.sno,
      row.group,
      row.chitNumber,
      row.subscriberName,
      formatDate(row.enrolDate),
      row.position || '',
      row.city || '',
      ...(addressPrint ? [row.address || ''] : []),
    ]),
  });

  return (
    <div className="emp-list-page rpt-page">
      <PageHeader
        title="Collection Agent Member List"
        description="Members assigned to a collection agent, with their chit position."
        icon={UserRoundCog}
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard
        title="Report Filters"
        subtitle="Choose branch, agent and options, then generate the list."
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
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Agent
            </label>
            <select
              className="form-select"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
            >
              <option value="">Select agent</option>
              {branchAgents.map((a) => (
                <option key={a.agentId} value={a.agentId}>
                  {a.agentName}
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
              {(lookups?.dateRanges ?? ['All', 'Current Month', 'Current Year']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Groups</label>
            <ReportSegment
              ariaLabel="Groups"
              options={lookups?.groupChoices ?? ['Running', 'Closed', 'Both']}
              value={groupChoice}
              onChange={setGroupChoice}
            />
          </div>
          <div className="col-lg-4 col-md-6">
            <label className="form-label small mb-1">Options</label>
            <ReportToggle
              id="caAddressPrint"
              label="Print member address"
              checked={addressPrint}
              onChange={setAddressPrint}
            />
          </div>
        </div>

        <ReportActions
          generating={loading}
          canPrint={generated && !loading && rows.length > 0}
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
          title="Collection Agent Wise Members List"
          subtitle={
            <>
              Branch <strong>{branchName || '—'}</strong> · Agent{' '}
              <strong>{agentName || '—'}</strong> · {dateRange} · {groupChoice} groups
            </>
          }
          icon={ListChecks}
        >
          {!loading && rows.length > 0 ? (
            <div className="rpt-stats">
              <ReportStat label="Members" value={rows.length} tone="primary" />
              <ReportStat label="Groups" value={groupCount} />
            </div>
          ) : null}

          <div className="rpt-table-wrap">
            <table className="table rpt-table align-middle">
              <thead>
                <tr>
                  <th className="text-end">S.No</th>
                  <th>Group</th>
                  <th>Chit No</th>
                  <th>Subscriber Name</th>
                  <th>Enrol Date</th>
                  <th>Position</th>
                  <th>City</th>
                  {addressPrint ? <th>Address</th> : null}
                </tr>
              </thead>
              <tbody>
                <ReportTableState
                  colSpan={colSpan}
                  loading={loading}
                  empty={rows.length === 0}
                  emptyText="No members found for this agent."
                />
                {!loading &&
                  rows.map((row) => (
                    <tr key={`${row.group}-${row.chitNumber}-${row.sno}`}>
                      <td className="text-end">{row.sno}</td>
                      <td className="fw-semibold">{row.group}</td>
                      <td>{row.chitNumber}</td>
                      <td>{row.subscriberName}</td>
                      <td>{formatDate(row.enrolDate)}</td>
                      <td>{row.position || '—'}</td>
                      <td>{row.city || '—'}</td>
                      {addressPrint ? <td>{row.address || '—'}</td> : null}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : (
        <ReportPlaceholder message="Select the branch and collection agent above, then click Generate to view the members list." />
      )}
    </div>
  );
}
