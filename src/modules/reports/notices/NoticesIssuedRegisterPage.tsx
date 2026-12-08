import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { noticeReportApi, type NoticeReportLookups } from '../../../services/noticeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { formatDate, money, ReportActions, ReportCard } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/notices/notices-issued-register';

type Row = {
  sno: number;
  chargeName: string;
  noticeDate: string | null;
  chitReference: string;
  subscriberName: string;
  chargeValue: number;
};

export default function NoticesIssuedRegisterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [penalty, setPenalty] = useState('All');
  const [dateRange, setDateRange] = useState('Current Year');
  const [penalties, setPenalties] = useState(['All', 'Bank Charge', 'Inc Charge', 'PRL', 'UCPL', 'MRCL']);
  const [rows, setRows] = useState<Row[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void noticeReportApi
      .lookups()
      .then((data) => {
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
      })
      .catch(() => setLookups(null));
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
      const result = await noticeReportApi.noticesIssuedRegister({
        branchId: Number(branchId),
        penalty,
        dateRange,
      });
      setRows(result.data ?? []);
      if (result.penalties?.length) setPenalties(result.penalties);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate notices issued register.'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Notices Issued Register"
        description="Reports → Notices → Notices Issued Register"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="Notice Issued Register">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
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
            <label className="form-label small mb-1">Penalty</label>
            <select className="form-select" value={penalty} onChange={(e) => setPenalty(e.target.value)}>
              {penalties.map((item) => (
                <option key={item} value={item}>
                  {item === 'All' ? '--All--' : item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small mb-1">Date Range</label>
            <select className="form-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
              {['All', 'Current Month', 'Current Year'].map((item) => (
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
        <ReportCard title="Register">
          {loading ? (
            <div className="ui-inline-loader" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-sm mb-0">
                <thead>
                  <tr style={{ background: '#c5b3d9' }}>
                    <th>SNO</th>
                    <th>Charge Name</th>
                    <th>NoticeDate</th>
                    <th>ChitReference</th>
                    <th>Subscriber Name</th>
                    <th className="text-end">Charge Valu</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length ? (
                    rows.map((row) => (
                      <tr key={`${row.sno}-${row.chitReference}`}>
                        <td>{row.sno}</td>
                        <td>{row.chargeName}</td>
                        <td>{formatDate(row.noticeDate)}</td>
                        <td>{row.chitReference}</td>
                        <td>{row.subscriberName}</td>
                        <td className="text-end">{money(row.chargeValue)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center text-muted">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
