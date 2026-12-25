/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the first auction letter page for the reports notices.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gavel } from 'lucide-react';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  noticeReportApi,
  type NoticeLetter,
  type NoticeReportLookups,
} from '../../../services/noticeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { formatDate, todayIso } from '../enrollments/reportShared';
import { exportLettersPdf, NoticeActions, NoticePageFrame } from './noticeShared';

const PAGE_PATH = '/reports/notices/first-auction-letter';

/*
 * This function is used to define the FirstAuctionLetterPage type.
*/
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

  const groupCode = branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode ?? '';

  return (
    <NoticePageFrame
      title="First Auction Letter"
      description="Intimation letters to subscribers about the first auction of a group."
      icon={Gavel}
      backTo={nav?.backTo}
      backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      formTitle="First Auction Letter"
      error={error}
      letters={letters}
      generated={generated}
      loading={loading}
      subtitle={
        <>
          Group <strong>{groupCode || '—'}</strong> · {formatDate(noticeDate)} · {noticeType}
        </>
      }
    >
      <div className="row g-3">
        <div className="col-lg-4 col-md-6">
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
        <div className="col-lg-4 col-md-6">
          <label className="form-label small mb-1">
            <span className="text-danger">*</span> Group
          </label>
          <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">Select group</option>
            {branchGroups.map((g) => (
              <option key={g.groupId} value={g.groupId}>
                {g.groupCode}
              </option>
            ))}
          </select>
        </div>
        <div className="col-lg-4 col-md-6">
          <label className="form-label small mb-1">Ticket Nos</label>
          <div className="d-flex gap-2">
            <input className="form-control" placeholder="From" value={ticketFrom} onChange={(e) => setTicketFrom(e.target.value)} />
            <input className="form-control" placeholder="To" value={ticketTo} onChange={(e) => setTicketTo(e.target.value)} />
          </div>
        </div>
        <div className="col-lg-4 col-md-6">
          <label className="form-label small mb-1">Notice Date</label>
          <input type="date" className="form-control" value={noticeDate} onChange={(e) => setNoticeDate(e.target.value)} />
        </div>
        <div className="col-lg-4 col-md-6">
          <label className="form-label small mb-1">Notice Type</label>
          <select className="form-select" value={noticeType} onChange={(e) => setNoticeType(e.target.value)}>
            {(lookups?.noticeTypes ?? ['Certificate Of Posting']).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>
      <NoticeActions
        letters={letters}
        loading={loading}
        canPrint={letters.length > 0}
        onExportPdf={() => exportLettersPdf('First Auction Letter', letters)}
        onView={() => void loadLetters()}
        onBack={() => navigate(nav?.backTo || '/')}
        onMainMenu={() => navigate('/')}
      />
    </NoticePageFrame>
  );
}
