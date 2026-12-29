/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 29/12/2026
 * @description Bulk WhatsApp — one click sends to every member in the selected group.
 */
import { MessageCircle, Pause, Play, Square, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/ui';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { groupSubscriberApi, type GroupSubscriberRecord } from '../../services/groupSubscriberService';
import '../../styles/chit-group-list.css';
import '../../styles/list-views.css';
import {
  digitsOnly,
  fillTemplate,
  openWhatsAppChat,
  type WhatsAppBulkTarget,
} from './whatsappBulk';

type Section = 'member' | 'group' | 'installment';

const DELAY_MS = 7000;

const TEMPLATES: Record<Section, string> = {
  member:
    'Dear {name}, this is Chit Solution. Your chit group {group} ticket {ticket} reminder. Please contact the branch.',
  group:
    'Dear member of {group}, this is a group message from Chit Solution. Please check your instalment with the branch.',
  installment:
    'Dear {name}, instalment {installment} for group {group} is due. Please pay at the branch.',
};

const messageFor = (section: Section, row: GroupSubscriberRecord, installment: string) =>
  fillTemplate(TEMPLATES[section], {
    name: row.memberName ?? 'Member',
    group: row.groupName ?? row.groupCode ?? '',
    ticket: row.ticketNumber ?? '',
    installment,
  });

const toTarget = (section: Section, row: GroupSubscriberRecord, installment: string): WhatsAppBulkTarget => ({
  mobile: row.mobileNumber,
  text: messageFor(section, row, installment),
  label: `${row.memberName || 'Member'} · ${row.ticketNumber || '—'}`,
});

export default function BulkMessagesPage() {
  const [section, setSection] = useState<Section>('member');
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [groupId, setGroupId] = useState('');
  const [installment, setInstallment] = useState('1');
  const [rows, setRows] = useState<GroupSubscriberRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [queue, setQueue] = useState<WhatsAppBulkTarget[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const withPhone = useMemo(
    () => rows.filter((row) => digitsOnly(row.mobileNumber).length >= 10),
    [rows]
  );

  const running = queue.length > 0 && index < queue.length;
  const current = running ? queue[index] : null;

  useEffect(() => {
    void chitGroupApi
      .list({ page: 1, pageSize: 400 })
      .then((result) => setGroups(result.data ?? []))
      .catch(() => setGroups([]));
  }, []);

  useEffect(() => {
    if (!groupId) {
      setRows([]);
      return;
    }
    setLoading(true);
    void groupSubscriberApi
      .list({ groupId: Number(groupId), page: 1, pageSize: 1000 })
      .then((result) => setRows(result.data ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [groupId]);

  useEffect(() => {
    if (!running || paused || !current) return;
    openWhatsAppChat(current.mobile, current.text);
    const timer = window.setTimeout(() => setIndex((value) => value + 1), DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [running, paused, current, index]);

  const startQueue = (targets: WhatsAppBulkTarget[]) => {
    if (!targets.length) return;
    setQueue(targets);
    setIndex(0);
    setPaused(false);
  };

  const sendAll = () => startQueue(withPhone.map((row) => toTarget(section, row, installment)));

  const stop = () => {
    setQueue([]);
    setIndex(0);
    setPaused(false);
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups">
      <PageHeader
        title="Bulk messages"
        description="Select a group and send WhatsApp to every member in one click. Tap Send in each WhatsApp chat — the next member opens automatically."
      />
      <section className="cg-list-panel">
        <div className="bulk-tabs">
          {(
            [
              ['member', 'Memberwise'],
              ['group', 'Groupwise'],
              ['installment', 'Instalmentwise'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`btn ${section === id ? 'btn-primary' : 'btn-light'}`}
              onClick={() => setSection(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="bulk-template">
          Message: <em>{TEMPLATES[section]}</em>
        </p>

        <div className="cg-list-search is-open" style={{ maxWidth: 420, margin: '12px 0' }}>
          <Users size={16} />
          <select
            className="cg-list-search-input"
            value={groupId}
            onChange={(event) => setGroupId(event.target.value)}
          >
            <option value="">Select group</option>
            {groups.map((group) => (
              <option key={group.groupId} value={group.groupId}>
                {group.groupCode} · {group.groupName}
              </option>
            ))}
          </select>
        </div>

        {section === 'installment' ? (
          <label className="bulk-inst">
            Instalment no
            <input
              value={installment}
              onChange={(event) => setInstallment(event.target.value.replace(/\D/g, '').slice(0, 3))}
            />
          </label>
        ) : null}

        <div className="cg-list-header-right" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className="cg-list-whatsapp"
            disabled={!withPhone.length || running}
            onClick={sendAll}
          >
            <MessageCircle size={15} />
            Send to all members ({withPhone.length})
          </button>
        </div>

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table lv-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Member</th>
                <th>Mobile</th>
                <th>Group</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={5} className="cg-table-state">
                    Loading members…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={5} className="cg-table-state">
                    Select a group to load members.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.groupMemberId}>
                    <td>{row.ticketNumber || '—'}</td>
                    <td>{row.memberName || '—'}</td>
                    <td>{row.mobileNumber || '—'}</td>
                    <td>{row.groupName || row.groupCode || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="cg-list-whatsapp"
                        disabled={digitsOnly(row.mobileNumber).length < 10 || running}
                        onClick={() => startQueue([toTarget(section, row, installment)])}
                      >
                        <MessageCircle size={14} />
                        Send
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {queue.length > 0 ? (
        <div className="bulk-progress" role="status">
          {index >= queue.length ? (
            <p>
              Sent to all {queue.length} members. Tap Send in WhatsApp if the last chat is still open.
            </p>
          ) : (
            <p>
              Sending {index + 1} of {queue.length}: <strong>{current?.label}</strong>
              {paused ? ' (paused)' : ' — tap Send in WhatsApp, next chat opens in a few seconds'}
            </p>
          )}
          <div className="bulk-progress-actions">
            {index < queue.length ? (
              <button type="button" className="btn btn-light" onClick={() => setPaused((value) => !value)}>
                {paused ? <Play size={14} /> : <Pause size={14} />}
                {paused ? 'Resume' : 'Pause'}
              </button>
            ) : null}
            <button type="button" className="btn btn-light" onClick={stop}>
              <Square size={14} />
              Done
            </button>
          </div>
        </div>
      ) : null}

      <style>{`
        .bulk-tabs { display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
        .bulk-template { color: #475569; font-size: 13px; }
        .bulk-inst { display: flex; align-items: center; gap: 8px; margin: 8px 0 12px; font-weight: 700; }
        .bulk-inst input { width: 80px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 8px; }
        .bulk-progress {
          position: sticky;
          bottom: 12px;
          margin-top: 16px;
          background: #0b1d37;
          color: #fff;
          border-radius: 14px;
          padding: 14px 16px;
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
          justify-content: space-between;
        }
        .bulk-progress p { margin: 0; }
        .bulk-progress-actions { display: flex; gap: 8px; }
        .bulk-progress-actions .btn { display: inline-flex; align-items: center; gap: 6px; }
      `}</style>
    </div>
  );
}
