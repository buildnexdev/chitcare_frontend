import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  noticeReportApi,
  type NoticeLetter,
  type NoticeReportLookups,
} from '../../../services/noticeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { ReportCard, todayIso } from '../enrollments/reportShared';

const PAGE_PATH = '/reports/notices/first-auction-letter';

export default function FirstAuctionLetterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [ticketFrom, setTicketFrom] = useState('');
  const [ticketTo, setTicketTo] = useState('');
  const [noticeDate, setNoticeDate] = useState(todayIso());
  const [noticeType, setNoticeType] = useState('Certificate Of Posting');
  const [letters, setLetters] = useState<NoticeLetter[]>([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await noticeReportApi.lookups();
        setLookups(data);
        if (data.branches[0]) setBranchId(String(data.branches[0].branchId));
        if (data.noticeTypes[0]) setNoticeType(data.noticeTypes[0]);
      } catch {
        setLookups(null);
      }
    })();
  }, []);

  useEffect(() => {
    if (!branchId) return;
    void noticeReportApi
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

  const loadLetters = async () => {
    setError(null);
    if (!branchId || !groupId) {
      setError('Branch and Group are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await noticeReportApi.firstAuctionLetter({
        branchId: Number(branchId),
        groupId: Number(groupId),
        ticketFrom: ticketFrom ? Number(ticketFrom) : undefined,
        ticketTo: ticketTo ? Number(ticketTo) : undefined,
        noticeDate,
        noticeType,
      });
      setLetters(result.letters ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate first auction letter.'));
      setLetters([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="First Auction Letter"
        description="Reports → Notices → First Auction Letter"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />
      <ReportCard title="First Auction Letter">
        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        <div className="row g-3 align-items-end">
          <div className="col-md-2">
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
          <div className="col-md-2">
            <label className="form-label small mb-1">
              <span className="text-danger">*</span> Group
            </label>
            <select
              className="form-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
            >
              <option value="">Select Group</option>
              {branchGroups.map((g) => (
                <option key={g.groupId} value={g.groupId}>
                  {g.groupCode}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Ticket Nos</label>
            <div className="d-flex gap-1">
              <input
                className="form-control"
                placeholder="From"
                value={ticketFrom}
                onChange={(e) => setTicketFrom(e.target.value)}
              />
              <input
                className="form-control"
                placeholder="To"
                value={ticketTo}
                onChange={(e) => setTicketTo(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Notice Date</label>
            <input
              type="date"
              className="form-control"
              value={noticeDate}
              onChange={(e) => setNoticeDate(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small mb-1">Notice Type</label>
            <select
              className="form-select"
              value={noticeType}
              onChange={(e) => setNoticeType(e.target.value)}
            >
              {(lookups?.noticeTypes ?? ['Certificate Of Posting']).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2 d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              onClick={() => window.print()}
              disabled={!letters.length}
            >
              Print
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void loadLetters()}
              disabled={loading}
            >
              {loading ? 'Loading…' : 'View'}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => navigate(nav?.backTo || '/')}
            >
              Go To Back
            </button>
            <button type="button" className="btn btn-success btn-sm" onClick={() => navigate('/')}>
              Go To Main Menu
            </button>
          </div>
        </div>
      </ReportCard>

      {generated ? (
        <ReportCard title="Letter Preview">
          {letters.length === 0 ? (
            <div className="text-center text-muted py-3">No letters found.</div>
          ) : (
            <div className="d-flex flex-column gap-4">
              {letters.map((letter) => (
                <pre
                  key={`${letter.chitReference}-${letter.ticketNumber}`}
                  className="p-3 mb-0 border rounded"
                  style={{
                    background: '#0b3d91',
                    color: '#fff',
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'Consolas, monospace',
                    fontSize: 13,
                  }}
                >
                  {letter.letterText}
                </pre>
              ))}
            </div>
          )}
        </ReportCard>
      ) : null}
    </div>
  );
}
