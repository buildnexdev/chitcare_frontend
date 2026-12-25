/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the cheque return letter page for the reports notices.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  noticeReportApi,
  type NoticeLetter,
  type NoticeReportLookups,
} from '../../../services/noticeReportService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';
import { Undo2 } from 'lucide-react';
import { formatDate, todayIso } from '../enrollments/reportShared';
import { exportLettersPdf, NoticeActions, NoticePageFrame } from './noticeShared';

const PAGE_PATH = '/reports/notices/cheque-return-letter';

/*
 * This function is used to define the ChequeReturnLetterPage type.
*/
export default function ChequeReturnLetterPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [lookups, setLookups] = useState<NoticeReportLookups | null>(null);
  const [branchId, setBranchId] = useState('');
  const [chequeNo, setChequeNo] = useState('');
  const [receiptNo, setReceiptNo] = useState('ALL');
  const [chargeAmount, setChargeAmount] = useState('25');
  const [noticeDate, setNoticeDate] = useState(todayIso());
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

  const loadLetters = async () => {
    setError(null);
    if (!branchId || !chequeNo) {
      setError('Branch and Cheque No are required.');
      return;
    }
    setLoading(true);
    setGenerated(true);
    try {
      const result = await noticeReportApi.chequeReturnLetter({
        branchId: Number(branchId),
        chequeNo,
        receiptNo,
        chargeAmount: Number(chargeAmount) || 0,
        noticeDate,
        noticeType,
      });
      setLetters(result.letters ?? []);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to generate cheque return letter.'));
      setLetters([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <NoticePageFrame
      title="Cheque Return Letter"
      description="Intimation letters to subscribers whose cheques were returned unpaid."
      icon={Undo2}
      backTo={nav?.backTo}
      backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      formTitle="Cheque Return Notice"
      error={error}
      letters={letters}
      generated={generated}
      loading={loading}
      subtitle={
        <>
          Cheque <strong>{chequeNo || '—'}</strong> · Receipt {receiptNo} · Charges {chargeAmount} ·{' '}
          {formatDate(noticeDate)}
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
            <span className="text-danger">*</span> Cheque No
          </label>
          <input className="form-control" value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} />
        </div>
        <div className="col-lg-4 col-md-6">
          <label className="form-label small mb-1">
            <span className="text-danger">*</span> Receipt No
          </label>
          <input className="form-control" value={receiptNo} onChange={(e) => setReceiptNo(e.target.value)} />
        </div>
        <div className="col-lg-4 col-md-6">
          <label className="form-label small mb-1">
            <span className="text-danger">*</span> Charge Amount
          </label>
          <input
            className="form-control"
            value={chargeAmount}
            onChange={(e) => setChargeAmount(e.target.value)}
          />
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
        onExportPdf={() => exportLettersPdf('Cheque Return Letter', letters)}
        onView={() => void loadLetters()}
        onBack={() => navigate(nav?.backTo || '/')}
        onMainMenu={() => navigate('/')}
      />
    </NoticePageFrame>
  );
}
