/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the legal notice page for the reports notices.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  noticeReportApi,
  type NoticeLetter,
  type NoticeReportLookups,
} from '../../../services/noticeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { Scale } from 'lucide-react';
import { formatDate, ReportToggle, todayIso } from '../enrollments/reportShared';
import { exportLettersPdf, NoticeActions, NoticePageFrame } from './noticeShared';

const PAGE_PATH = '/reports/notices/legal-notice';

/*
 * This function is used to define the LegalNoticePage type.
*/
export default function LegalNoticePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [ticketFrom, setTicketFrom] = useState('');
  const [ticketTo, setTicketTo] = useState('');
  const [noticeDate, setNoticeDate] = useState(todayIso());
  const [defaultsGreaterThan, setDefaultsGreaterThan] = useState('3');
  const [incidentalCharges, setIncidentalCharges] = useState('25');
  const [rateOfInterest, setRateOfInterest] = useState('36.00');
  const [dueDays, setDueDays] = useState('20');
  const [noticeType, setNoticeType] = useState('Certificate Of Posting');
  const [postIncCharges, setPostIncCharges] = useState(true);
  const [letters, setLetters] = useState<NoticeLetter[]>([]);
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
      const result = await noticeReportApi.legalNotice({
        branchId: Number(branchId),
        groupId: Number(groupId),
        ticketFrom: ticketFrom || undefined,
        ticketTo: ticketTo || undefined,
        noticeDate,
        defaultsGreaterThan: Number(defaultsGreaterThan) || 3,
        incidentalCharges: Number(incidentalCharges) || 0,
        rateOfInterest: Number(rateOfInterest) || 0,
        dueDays: Number(dueDays) || 20,
        noticeType,
        postIncCharges: postIncCharges ? 1 : 0,
      });
      setLetters(result.letters ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate legal notice.'));
      setLetters([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <NoticePageFrame
      title="Legal Notice"
      description="Legal notices to long-term defaulters, with interest and incidental charges."
      icon={Scale}
      backTo={nav?.backTo}
      backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      formTitle="Legal Notice"
      error={error}
      letters={letters}
      generated={generated}
      loading={loading}
      subtitle={
        <>
          Group <strong>{branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode || '—'}</strong> ·{' '}
          {formatDate(noticeDate)} · Interest {rateOfInterest}% · {dueDays} due days
        </>
      }
    >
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
          <label className="form-label small mb-1">
            <span className="text-danger">*</span> Group
          </label>
          <select className="form-select" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">Select Group</option>
            {branchGroups.map((g) => (
              <option key={g.groupId} value={g.groupId}>
                {g.groupCode}
              </option>
            ))}
          </select>
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Ticket Nos</label>
          <div className="d-flex gap-1">
            <input className="form-control" placeholder="From" value={ticketFrom} onChange={(e) => setTicketFrom(e.target.value)} />
            <input className="form-control" placeholder="To" value={ticketTo} onChange={(e) => setTicketTo(e.target.value)} />
          </div>
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Notice Date</label>
          <input type="date" className="form-control" value={noticeDate} onChange={(e) => setNoticeDate(e.target.value)} />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Defaults Greater than Months</label>
          <input className="form-control" value={defaultsGreaterThan} onChange={(e) => setDefaultsGreaterThan(e.target.value)} />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Incidental Charges</label>
          <input className="form-control" value={incidentalCharges} onChange={(e) => setIncidentalCharges(e.target.value)} />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Rate Of Interest</label>
          <input className="form-control" value={rateOfInterest} onChange={(e) => setRateOfInterest(e.target.value)} />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Due Days</label>
          <input className="form-control" value={dueDays} onChange={(e) => setDueDays(e.target.value)} />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Notice Type</label>
          <select className="form-select" value={noticeType} onChange={(e) => setNoticeType(e.target.value)}>
            {(lookups?.noticeTypes ?? ['Certificate Of Posting']).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="col-12">
          <div className="rpt-toggles">
            <ReportToggle
              id="legalPostIncCharges"
              label="Post incidental charges"
              checked={postIncCharges}
              onChange={setPostIncCharges}
            />
          </div>
        </div>
      </div>
      <NoticeActions
        letters={letters}
        loading={loading}
        canPrint={letters.length > 0}
        onExportPdf={() => exportLettersPdf('Legal Notice', letters)}
        onView={() => void loadLetters()}
        onBack={() => navigate(nav?.backTo || '/')}
        onMainMenu={() => navigate('/')}
      />
    </NoticePageFrame>
  );
}
