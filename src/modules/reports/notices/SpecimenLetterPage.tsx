/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the specimen letter page for the reports notices.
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
import { FileCheck2, FileSignature } from 'lucide-react';
import { formatDate, todayIso } from '../enrollments/reportShared';
import { exportLettersPdf, NoticeActions, NoticePageFrame } from './noticeShared';

/*
 * This function is used to define the Kind type.
*/
type Kind = 'a' | 'b';

const meta: Record<
  Kind,
  { path: string; title: string; formTitle: string; description: string; api: 'specimenA' | 'specimenB' }
> = {
  a: {
    path: '/reports/notices/specimen-a',
    title: 'Specimen – A',
    formTitle: 'Specimen-A',
    description: 'Specimen-A intimation letters to prized subscribers after the auction.',
    api: 'specimenA',
  },
  b: {
    path: '/reports/notices/specimen-b',
    title: 'Specimen – B',
    formTitle: 'Specimen-B',
    description: 'Specimen-B letters referencing the Form-A date for prized subscribers.',
    api: 'specimenB',
  },
};

/*
 * This function is used to define the SpecimenLetterPage type.
*/
export default function SpecimenLetterPage({ kind }: { kind: Kind }) {
  const cfg = meta[kind];
  const navigate = useNavigate();
  const nav = resolveBackNavigation(cfg.path);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [ticketFrom, setTicketFrom] = useState('');
  const [ticketTo, setTicketTo] = useState('');
  const [noticeDate, setNoticeDate] = useState(todayIso());
  const [formADate, setFormADate] = useState(todayIso());
  const [daysAfterAuction, setDaysAfterAuction] = useState('15');
  const [copies, setCopies] = useState('1');
  const [noticeType, setNoticeType] = useState('Certificate Of Posting');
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
      const api = noticeReportApi[cfg.api];
      const result = await api({
        branchId: Number(branchId),
        groupId: Number(groupId),
        ticketFrom: ticketFrom || undefined,
        ticketTo: ticketTo || undefined,
        noticeDate,
        formADate: kind === 'b' ? formADate : undefined,
        daysAfterAuction: Number(daysAfterAuction) || 15,
        copies: Number(copies) || 1,
        noticeType,
      });
      setLetters(result.letters ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, `Unable to generate Specimen ${kind.toUpperCase()}.`));
      setLetters([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <NoticePageFrame
      title={cfg.title}
      description={cfg.description}
      icon={kind === 'a' ? FileSignature : FileCheck2}
      backTo={nav?.backTo}
      backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      formTitle={cfg.formTitle}
      error={error}
      letters={letters}
      generated={generated}
      loading={loading}
      subtitle={
        <>
          Group <strong>{branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode || '—'}</strong> ·{' '}
          {formatDate(noticeDate)} · {daysAfterAuction} days after auction · {noticeType}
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
        {kind === 'b' ? (
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Form-A Date</label>
            <input type="date" className="form-control" value={formADate} onChange={(e) => setFormADate(e.target.value)} />
          </div>
        ) : null}
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Days After Auction</label>
          <input className="form-control" value={daysAfterAuction} onChange={(e) => setDaysAfterAuction(e.target.value)} />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">No. Of Copies</label>
          <input className="form-control" value={copies} onChange={(e) => setCopies(e.target.value)} />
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
      </div>
      <NoticeActions
        letters={letters}
        loading={loading}
        canPrint={letters.length > 0}
        onExportPdf={() => exportLettersPdf(cfg.formTitle, letters)}
        onView={() => void loadLetters()}
        onBack={() => navigate(nav?.backTo || '/')}
        onMainMenu={() => navigate('/')}
      />
    </NoticePageFrame>
  );
}

/*
 * This function is used to define the SpecimenAPage type.
*/
export function SpecimenAPage() {
  return <SpecimenLetterPage kind="a" />;
}

/*
 * This function is used to define the SpecimenBPage type.
*/
export function SpecimenBPage() {
  return <SpecimenLetterPage kind="b" />;
}
