/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the new ticket page for the support.
 */
import { LifeBuoy, List, RotateCcw, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { supportApi, type NewTicketPayload, type SupportLookups } from '../../services/supportService';
import { ReportCard } from '../reports/enrollments/reportShared';
import ImageAttachments, { addImages, imagesFromPaste } from './ImageAttachments';
import { TICKETS_PATH } from './supportShared';
import '../../styles/employee-list.css';
import '../../styles/security.css';
import '../../styles/attendance.css';
import '../../styles/hr-modules.css';

const blank: NewTicketPayload = { subject: '', category: '', priority: 'Medium', description: '' };

/*
 * This function is used to define the NewTicketPage type.
*/
export default function NewTicketPage() {
  const navigate = useNavigate();
  const [lookups, setLookups] = useState<SupportLookups | null>(null);
  const [form, setForm] = useState<NewTicketPayload>(blank);
  const [images, setImages] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supportApi
      .lookups()
      .then(setLookups)
      .catch((err: unknown) => setError(getApiMessage(err, 'Unable to load the form.')));
  }, []);

  const set = <K extends keyof NewTicketPayload>(key: K, value: NewTicketPayload[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.subject.trim().length < 5) return setError('Subject must be at least 5 characters.');
    if (!form.category) return setError('Choose a category.');
    if (form.description.trim().length < 10) return setError('Describe the issue in at least 10 characters.');
    setSaving(true);
    try {
      const created = await supportApi.create(
        { ...form, subject: form.subject.trim(), description: form.description.trim() },
        images
      );
      showNotification('Support ticket', `Ticket ${created.ticketNo} raised.`, 'success');
      navigate(`${TICKETS_PATH}/${created.ticketID}`);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to raise the ticket.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title="Raise a Ticket"
        description="Tell us what you need help with. The support team will reply here."
        icon={LifeBuoy}
        actions={
          <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(TICKETS_PATH)}>
            <List size={15} />
            My Tickets
          </button>
        }
      />
      <ReportCard title="Ticket Details" icon={LifeBuoy}>
        <form onSubmit={submit} noValidate>
          {error ? <div className="alert alert-danger py-2">{error}</div> : null}
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="nt-subject">Subject <span className="text-danger">*</span></label>
              <input id="nt-subject" className="form-control" maxLength={200} value={form.subject} onChange={(e) => set('subject', e.target.value)} placeholder="Short summary of the issue" />
            </div>
            <div className="col-md-6 col-12">
              <label className="form-label" htmlFor="nt-category">Category <span className="text-danger">*</span></label>
              <select id="nt-category" className="form-select" value={form.category} onChange={(e) => set('category', e.target.value)}>
                <option value="">Select category</option>
                {(lookups?.categories ?? []).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-md-6 col-12">
              <label className="form-label" htmlFor="nt-priority">Priority</label>
              <select id="nt-priority" className="form-select" value={form.priority} onChange={(e) => set('priority', e.target.value)}>
                {(lookups?.priorities ?? ['Medium']).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="nt-desc">Description <span className="text-danger">*</span></label>
              <textarea
                id="nt-desc"
                className="form-control"
                rows={6}
                maxLength={4000}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                onPaste={(e) => {
                  const pasted = imagesFromPaste(e);
                  if (pasted.length) {
                    e.preventDefault();
                    setImages((current) => addImages(current, pasted));
                  }
                }}
                placeholder="What happened? Which page were you on? What did you expect?"
              />
              <div className="form-text text-end">{form.description.length}/4000</div>
            </div>
            <div className="col-12">
              <label className="form-label">Screenshots (optional)</label>
              <ImageAttachments files={images} onChange={setImages} disabled={saving} />
            </div>
          </div>
          <div className="sec-form-actions">
            <button type="button" className="btn btn-light rpt-btn" onClick={() => { setForm(blank); setImages([]); setError(null); }}>
              <RotateCcw size={15} />
              Reset
            </button>
            <button type="submit" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={saving}>
              {saving ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Send size={15} />}
              Submit Ticket
            </button>
          </div>
        </form>
      </ReportCard>
    </div>
  );
}
