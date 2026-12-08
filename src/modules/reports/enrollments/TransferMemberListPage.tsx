import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  enrollmentReportApi,
  type EnrollmentReportLookups,
  type TransferMemberRow,
} from '../../../services/enrollmentReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import {
  formatDate,
  ReportActions,
  ReportCard,
  ReportSignatures,
} from './reportShared';

const PAGE_PATH = '/reports/enrolments/transfer-agent-member-list';

export default function TransferMemberListPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [lookups, setLookups] = useState<EnrollmentReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [dateRange, setDateRange] = useState('Current Year');
  const [rows, setRows] = useState<TransferMemberRow[]>([]);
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

  const generate = async () => {
    setError(null);
    if (!branchId) {
      setError('Branch is required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await enrollmentReportApi.transferMembers({
        branchId: Number(branchId),
        dateRange,
      });
      setRows(result.data ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate transfer member list.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Transfer Agent Member List"
        description="Reports → Enrolments → Transfers Members list"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <ReportCard title="Transfer Member's Report">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}

        <div className="row g-3">
          <div className="col-md-4">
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
          <div className="col-md-4">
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
        </div>

        <ReportActions
          generating={loading}
          onGenerate={() => void generate()}
          onBack={() => navigate(nav?.backTo || '/')}
          onMainMenu={() => navigate('/')}
        />
      </ReportCard>

      {generated ? (
        <ReportCard title="Transfer Member List">
          <div className="table-responsive">
            <table className="table table-bordered table-sm table-striped align-middle mb-0">
              <thead className="table-primary">
                <tr>
                  <th>Chit Ref</th>
                  <th>Transferred From</th>
                  <th>Old Agent</th>
                  <th>Transferred To</th>
                  <th>New Agent</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-3">
                      <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-3">
                      No transfers found.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={`${row.chitRef}-${idx}`}>
                      <td>{row.chitRef}</td>
                      <td>{row.transferredFrom}</td>
                      <td>{row.oldAgent || ''}</td>
                      <td>{row.transferredTo}</td>
                      <td>{row.newAgent || ''}</td>
                      <td>{formatDate(row.date)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <ReportSignatures />
        </ReportCard>
      ) : null}
    </div>
  );
}
