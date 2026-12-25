/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the due notice letter page for the reports notices.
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
import type { ComponentType } from 'react';
import { AlarmClock, BellRing, CalendarCheck, FileClock, FileWarning, UserCheck } from 'lucide-react';
import { formatDate, ReportToggle, todayIso } from '../enrollments/reportShared';
import { exportLettersPdf, NoticeActions, NoticePageFrame } from './noticeShared';

/*
 * This function is used to define the Kind type.
*/
type Kind = 'ucpl' | 'prl' | 'prlg' | 'mrcl' | 'final-reminder' | 'year-ending';

const meta: Record<
  Kind,
  {
    path: string;
    title: string;
    formTitle: string;
    description: string;
    icon: ComponentType<{ size?: number; strokeWidth?: number }>;
    api: keyof typeof noticeReportApi;
  }
> = {
  ucpl: {
    path: '/reports/notices/ucpl',
    title: 'U.C.P.L',
    formTitle: 'U.C.P.L Letter',
    description: 'Due reminder letters for un-prized subscribers with pending installments.',
    icon: BellRing,
    api: 'ucpl',
  },
  prl: {
    path: '/reports/notices/prl',
    title: 'P.R.L',
    formTitle: 'P.R.L Letter',
    description: 'Due reminder letters for prized subscribers with pending installments.',
    icon: FileClock,
    api: 'prl',
  },
  prlg: {
    path: '/reports/notices/prlg',
    title: 'P.R.L.G',
    formTitle: 'P.R.L.G Letter',
    description: 'Due reminder letters to guarantors of prized subscribers in default.',
    icon: UserCheck,
    api: 'prlg',
  },
  mrcl: {
    path: '/reports/notices/mrcl',
    title: 'M.R.C.L',
    formTitle: 'M.R.C.L Letter',
    description: 'Monthly reminder-cum-collection letters for defaulting subscribers.',
    icon: AlarmClock,
    api: 'mrcl',
  },
  'final-reminder': {
    path: '/reports/notices/final-reminder-notice',
    title: 'Final Reminder Notice',
    formTitle: 'Final Reminder',
    description: 'Final reminder notices to subscribers before legal action.',
    icon: FileWarning,
    api: 'finalReminder',
  },
  'year-ending': {
    path: '/reports/notices/year-ending-notice',
    title: 'Year Ending Notice',
    formTitle: 'Year Ending Letter',
    description: 'Year-end statement letters showing dues as on the selected due date.',
    icon: CalendarCheck,
    api: 'yearEndingNotice',
  },
};

/*
 * This function is used to define the DueNoticeLetterPage type.
*/
export default function DueNoticeLetterPage({ kind }: { kind: Kind }) {
  const cfg = meta[kind];
  const navigate = useNavigate();
  const nav = resolveBackNavigation(cfg.path);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [ticketFrom, setTicketFrom] = useState('');
  const [ticketTo, setTicketTo] = useState('');
  const [noticeDate, setNoticeDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState(todayIso());
  const [defaultsGreaterThan, setDefaultsGreaterThan] = useState('3');
  const [incidentalCharges, setIncidentalCharges] = useState('25');
  const [copies, setCopies] = useState('1');
  const [noticeType, setNoticeType] = useState(
    kind === 'year-ending' ? 'Book Post' : 'Certificate Of Posting'
  );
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
      const apiFn = noticeReportApi[cfg.api] as (params: Record<string, unknown>) => Promise<{
        letters: NoticeLetter[];
      }>;
      const result = await apiFn({
        branchId: Number(branchId),
        groupId: Number(groupId),
        ticketFrom: ticketFrom || undefined,
        ticketTo: ticketTo || undefined,
        noticeDate,
        dueDate: kind === 'year-ending' ? dueDate : undefined,
        defaultsGreaterThan: Number(defaultsGreaterThan) || 3,
        incidentalCharges: Number(incidentalCharges) || 0,
        postIncCharges: postIncCharges ? 1 : 0,
        noticeType,
        copies: Number(copies) || 1,
      });
      setLetters(result.letters ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, `Unable to generate ${cfg.title}.`));
      setLetters([]);
    } finally {
      setLoading(false);
    }
  };

  const showDefaults = kind !== 'year-ending';
  const showDueDate = kind === 'year-ending';

  const branchName = lookups?.branches.find((b) => String(b.branchId) === branchId)?.branchName ?? '';
  const groupCode = branchGroups.find((g) => String(g.groupId) === groupId)?.groupCode ?? '';

  return (
    <NoticePageFrame
      title={cfg.title}
      description={cfg.description}
      icon={cfg.icon}
      backTo={nav?.backTo}
      backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      formTitle={cfg.formTitle}
      error={error}
      letters={letters}
      generated={generated}
      loading={loading}
      subtitle={
        <>
          Branch <strong>{branchName || '—'}</strong> · Group <strong>{groupCode || '—'}</strong> ·{' '}
          {formatDate(noticeDate)} · {noticeType}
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
            <option value="">Select group</option>
            {branchGroups.map((g) => (
              <option key={g.groupId} value={g.groupId}>
                {g.groupCode}
              </option>
            ))}
          </select>
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Ticket Nos</label>
          <div className="d-flex gap-2">
            <input className="form-control" placeholder="From" value={ticketFrom} onChange={(e) => setTicketFrom(e.target.value)} />
            <input className="form-control" placeholder="To" value={ticketTo} onChange={(e) => setTicketTo(e.target.value)} />
          </div>
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Notice Date</label>
          <input type="date" className="form-control" value={noticeDate} onChange={(e) => setNoticeDate(e.target.value)} />
        </div>
        {showDueDate ? (
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Due Date</label>
            <input type="date" className="form-control" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        ) : null}
        {showDefaults ? (
          <div className="col-lg-3 col-md-6">
            <label className="form-label small mb-1">Defaults Greater Than (Months)</label>
            <input
              type="number"
              min={0}
              className="form-control"
              value={defaultsGreaterThan}
              onChange={(e) => setDefaultsGreaterThan(e.target.value)}
            />
          </div>
        ) : null}
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Incidental Charges</label>
          <input
            type="number"
            min={0}
            className="form-control"
            value={incidentalCharges}
            onChange={(e) => setIncidentalCharges(e.target.value)}
          />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">No. of Copies</label>
          <input
            type="number"
            min={1}
            className="form-control"
            value={copies}
            onChange={(e) => setCopies(e.target.value)}
          />
        </div>
        <div className="col-lg-3 col-md-6">
          <label className="form-label small mb-1">Notice Type</label>
          <select className="form-select" value={noticeType} onChange={(e) => setNoticeType(e.target.value)}>
            {(lookups?.noticeTypes ?? ['Certificate Of Posting', 'Book Post']).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        {showDefaults ? (
          <div className="col-12">
            <div className="rpt-toggles">
              <ReportToggle
                id={`${kind}PostIncCharges`}
                label="Post incidental charges"
                checked={postIncCharges}
                onChange={setPostIncCharges}
              />
            </div>
          </div>
        ) : null}
      </div>
      <NoticeActions
        letters={letters}
        loading={loading}
        canPrint={letters.length > 0}
        onExportPdf={() => exportLettersPdf(cfg.title, letters)}
        onView={() => void loadLetters()}
        onBack={() => navigate(nav?.backTo || '/')}
        onMainMenu={() => navigate('/')}
      />
    </NoticePageFrame>
  );
}

/*
 * This function is used to define the UcplLetterPage type.
*/
export function UcplLetterPage() {
  return <DueNoticeLetterPage kind="ucpl" />;
}

/*
 * This function is used to define the PrlLetterPage type.
*/
export function PrlLetterPage() {
  return <DueNoticeLetterPage kind="prl" />;
}

/*
 * This function is used to define the PrlgLetterPage type.
*/
export function PrlgLetterPage() {
  return <DueNoticeLetterPage kind="prlg" />;
}

/*
 * This function is used to define the MrclLetterPage type.
*/
export function MrclLetterPage() {
  return <DueNoticeLetterPage kind="mrcl" />;
}

/*
 * This function is used to define the FinalReminderNoticePage type.
*/
export function FinalReminderNoticePage() {
  return <DueNoticeLetterPage kind="final-reminder" />;
}

/*
 * This function is used to define the YearEndingNoticePage type.
*/
export function YearEndingNoticePage() {
  return <DueNoticeLetterPage kind="year-ending" />;
}
