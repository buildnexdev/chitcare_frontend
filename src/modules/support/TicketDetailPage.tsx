/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the ticket detail page for the support.
 */
import { LifeBuoy, List, RotateCcw, Send, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LoadingSpinner, PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { supportApi, TICKET_STATUSES, type SupportLookups, type TicketDetail } from '../../services/supportService';
import { ReportCard, ReportDetails } from '../reports/enrollments/reportShared';
import AttachmentGallery from './AttachmentGallery';
import ImageAttachments, { addImages, imagesFromPaste } from './ImageAttachments';
import { TICKETS_PATH, TicketPriorityPill, TicketStatusPill } from './supportShared';
import '../../styles/employee-list.css';
import '../../styles/security.css';
import '../../styles/attendance.css';
import '../../styles/hr-modules.css';

/*
 * This function is used to define the TicketDetailPage type.
*/
export default function TicketDetailPage() {
  const navigate = useNavigate();
  const ticketId = Number(useParams().id) || 0;
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [lookups, setLookups] = useState<SupportLookups | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [internal, setInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    try {
      setTicket(await supportApi.ticket(ticketId));
      setError(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load the ticket.'));
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    setLoading(true);
    void load();
    supportApi.lookups().then(setLookups).catch(() => setLookups(null));
  }, [load]);

  const isStaff = lookups?.isStaff ?? false;

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    setReplyError(null);
    if (!message.trim() && images.length === 0) return setReplyError('Write a message or attach an image.');
    setSending(true);
    try {
      await supportApi.reply(ticketId, message.trim(), internal, images);
      setMessage('');
      setImages([]);
      setInternal(false);
      await load();
    } catch (err: unknown) {
      setReplyError(getApiMessage(err, 'Unable to send the reply.'));
    } finally {
      setSending(false);
    }
  };

  const update = async (payload: { status?: string; priority?: string; assignedTo?: number | null }, success: string) => {
    setUpdating(true);
    try {
      await supportApi.update(ticketId, payload);
      showNotification('Support ticket', success, 'success');
      await load();
    } catch (err: unknown) {
      showNotification('Update failed', getApiMessage(err, 'Unable to update the ticket.'), 'danger');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="emp-list-page att-page hr-page">
      <PageHeader
        title={ticket ? `${ticket.ticketNo} · ${ticket.subject}` : 'Ticket'}
        description={ticket ? `${ticket.category} — raised ${ticket.createdOn ?? ''}` : undefined}
        icon={LifeBuoy}
        actions={
          <button type="button" className="btn btn-light rpt-btn" onClick={() => navigate(TICKETS_PATH)}>
            <List size={15} />
            All Tickets
          </button>
        }
      />
      {loading ? <LoadingSpinner label="Loading ticket…" /> : null}
      {error ? <div className="alert alert-danger py-2">{error}</div> : null}

      {ticket ? (
        <div className="row g-3">
          <div className="col-lg-8 col-12">
            <ReportCard title="Conversation" subtitle={`${ticket.replies.filter((r) => !r.isSystem).length} message(s)`} icon={LifeBuoy}>
              <div className="tk-thread">
                <div className="tk-msg tk-msg--requester">
                  <div className="tk-msg-head">
                    <strong>{ticket.raisedByName || 'Requester'}</strong>
                    <span>{ticket.createdOn}</span>
                  </div>
                  <p>{ticket.description}</p>
                  <AttachmentGallery items={ticket.attachments} />
                </div>
                {ticket.replies.map((reply) =>
                  reply.isSystem ? (
                    <div key={reply.replyID} className="tk-system">
                      {reply.message} <span>· {reply.createdOn}</span>
                    </div>
                  ) : (
                    <div
                      key={reply.replyID}
                      className={`tk-msg ${reply.userID === ticket.raisedBy ? 'tk-msg--requester' : 'tk-msg--staff'}${reply.isInternal ? ' tk-msg--internal' : ''}`}
                    >
                      <div className="tk-msg-head">
                        <strong>
                          {reply.fullName || 'User'}
                          {reply.userID !== ticket.raisedBy ? <em> · Support</em> : null}
                          {reply.isInternal ? <em> · Internal note</em> : null}
                        </strong>
                        <span>{reply.createdOn}</span>
                      </div>
                      {reply.message ? <p>{reply.message}</p> : null}
                      <AttachmentGallery items={reply.attachments} />
                    </div>
                  )
                )}
              </div>

              {ticket.status === 'Closed' ? (
                <div className="alert alert-secondary py-2 mt-3 mb-0">
                  This ticket is closed.{' '}
                  <button type="button" className="btn btn-link p-0 align-baseline" disabled={updating} onClick={() => void update({ status: 'Open' }, 'Ticket reopened.')}>
                    Reopen it
                  </button>{' '}
                  to continue the conversation.
                </div>
              ) : (
                <form onSubmit={sendReply} noValidate className="mt-3">
                  {replyError ? <div className="alert alert-danger py-2">{replyError}</div> : null}
                  <label className="form-label" htmlFor="tk-reply">{isStaff ? 'Reply' : 'Add a message'}</label>
                  <textarea
                    id="tk-reply"
                    className="form-control"
                    rows={3}
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onPaste={(e) => {
                      const pasted = imagesFromPaste(e);
                      if (pasted.length) {
                        e.preventDefault();
                        setImages((current) => addImages(current, pasted));
                      }
                    }}
                    placeholder="Type your message…"
                  />
                  <div className="mt-2">
                    <ImageAttachments files={images} onChange={setImages} disabled={sending} />
                  </div>
                  <div className="sec-form-actions">
                    {isStaff ? (
                      <label className="form-check me-auto mb-0 d-inline-flex align-items-center gap-2">
                        <input type="checkbox" className="form-check-input mt-0" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
                        <span className="form-check-label">Internal note (hidden from requester)</span>
                      </label>
                    ) : null}
                    <button type="submit" className="btn btn-primary rpt-btn rpt-btn--primary" disabled={sending}>
                      {sending ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Send size={15} />}
                      {internal ? 'Add Note' : 'Send'}
                    </button>
                  </div>
                </form>
              )}
            </ReportCard>
          </div>

          <div className="col-lg-4 col-12">
            <ReportCard title="Ticket Info" icon={LifeBuoy}>
              <ReportDetails
                items={[
                  ['Status', <TicketStatusPill key="s" status={ticket.status} />],
                  ['Priority', <TicketPriorityPill key="p" priority={ticket.priority} />],
                  ['Category', ticket.category],
                  ['Raised by', `${ticket.raisedByName ?? '—'}${ticket.raisedByCode ? ` (${ticket.raisedByCode})` : ''}`],
                  ['Assigned to', ticket.assignedToName || 'Unassigned'],
                  ['Created', ticket.createdOn || '—'],
                  ['Last update', ticket.updatedOn || '—'],
                  ['Resolved', ticket.resolvedOn || '—'],
                ]}
              />

              {isStaff ? (
                <div className="row g-2 mt-2">
                  <div className="col-12">
                    <label className="form-label" htmlFor="tk-status">Status</label>
                    <select id="tk-status" className="form-select" disabled={updating} value={ticket.status} onChange={(e) => void update({ status: e.target.value }, 'Status updated.')}>
                      {TICKET_STATUSES.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label" htmlFor="tk-prio">Priority</label>
                    <select id="tk-prio" className="form-select" disabled={updating} value={ticket.priority} onChange={(e) => void update({ priority: e.target.value }, 'Priority updated.')}>
                      {(lookups?.priorities ?? []).map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label" htmlFor="tk-assign">Assign to</label>
                    <select id="tk-assign" className="form-select" disabled={updating} value={ticket.assignedTo ?? ''} onChange={(e) => void update({ assignedTo: e.target.value ? Number(e.target.value) : null }, 'Assignment updated.')}>
                      <option value="">Unassigned</option>
                      {(lookups?.staff ?? []).map((person) => (
                        <option key={person.userID} value={person.userID}>{person.fullName}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="sec-form-actions">
                  {ticket.status === 'Resolved' ? (
                    <button type="button" className="btn btn-light rpt-btn" disabled={updating} onClick={() => void update({ status: 'Open' }, 'Ticket reopened.')}>
                      <RotateCcw size={15} />
                      Not fixed — Reopen
                    </button>
                  ) : null}
                  {ticket.status !== 'Closed' ? (
                    <button
                      type="button"
                      className="btn btn-outline-danger rpt-btn"
                      disabled={updating}
                      onClick={() => {
                        if (window.confirm('Close this ticket?')) void update({ status: 'Closed' }, 'Ticket closed.');
                      }}
                    >
                      <XCircle size={15} />
                      Close Ticket
                    </button>
                  ) : null}
                </div>
              )}
            </ReportCard>
          </div>
        </div>
      ) : null}
    </div>
  );
}
