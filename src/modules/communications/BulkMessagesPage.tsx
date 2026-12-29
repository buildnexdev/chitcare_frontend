/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 29/12/2026
 * @description Bulk WhatsApp messages — memberwise, groupwise, instalmentwise.
 */
import { MessageCircle, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/ui';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import { groupSubscriberApi, type GroupSubscriberRecord } from '../../services/groupSubscriberService';
import '../../styles/chit-group-list.css';
import '../../styles/list-views.css';

type Section = 'member' | 'group' | 'installment';

const TEMPLATES: Record<Section, string> = {
  member:
    'Dear {name}, this is Chit Solution. Your chit group {group} ticket {ticket} reminder. Please contact the branch. — Template (replace later)',
  group:
    'Dear member of {group}, this is a group message from Chit Solution. Please check your instalment with the branch. — Template (replace later)',
  installment:
    'Dear {name}, instalment {installment} for group {group} is due. Please pay at the branch. — Template (replace later)',
};

const digits = (value: string | null | undefined) => String(value ?? '').replace(/\D/g, '');

const fill = (template: string, row: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => row[key] ?? '');

const openWhatsApp = (mobile: string, text: string) => {
  const phone = digits(mobile);
  const url = phone.length >= 10
    ? `https://wa.me/91${phone.slice(-10)}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
};

export default function BulkMessagesPage() {
  const [section, setSection] = useState<Section>('member');
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [groupId, setGroupId] = useState('');
  const [installment, setInstallment] = useState('1');
  const [rows, setRows] = useState<GroupSubscriberRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Record<number, boolean>>({});

  useEffect(() => {
    void chitGroupApi.list({ page: 1, pageSize: 400 }).then((result) => setGroups(result.data ?? [])).catch(() => setGroups([]));
  }, []);

  useEffect(() => {
    if (!groupId) {
      setRows([]);
      return;
    }
    setLoading(true);
    void groupSubscriberApi
      .list({ groupId: Number(groupId), page: 1, pageSize: 400 })
      .then((result) => {
        setRows(result.data ?? []);
        setSelected({});
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [groupId]);

  const checked = useMemo(
    () => rows.filter((row) => selected[row.groupMemberId] && digits(row.mobileNumber).length >= 10),
    [rows, selected]
  );

  const send = (row: GroupSubscriberRecord) => {
    const text = fill(TEMPLATES[section], {
      name: row.memberName ?? 'Member',
      group: row.groupName ?? row.groupCode ?? '',
      ticket: row.ticketNumber ?? '',
      installment,
    });
    openWhatsApp(row.mobileNumber, text);
  };

  const sendChecked = () => {
    checked.forEach((row, index) => {
      window.setTimeout(() => send(row), index * 600);
    });
  };

  return (
    <div className="cg-list-page cg-list-page--chit-groups">
      <PageHeader title="Bulk messages" description="Send WhatsApp to members. Templates can be replaced later." />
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
          Template: <em>{TEMPLATES[section]}</em>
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
            <input value={installment} onChange={(event) => setInstallment(event.target.value.replace(/\D/g, '').slice(0, 3))} />
          </label>
        ) : null}

        <div className="cg-list-header-right" style={{ marginBottom: 12 }}>
          <button type="button" className="cg-list-whatsapp" disabled={!checked.length} onClick={sendChecked}>
            <MessageCircle size={15} />
            Send WhatsApp ({checked.length})
          </button>
        </div>

        <div className="cg-table-wrap lv-table-wrap">
          <table className="cg-table lv-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && rows.every((row) => selected[row.groupMemberId])}
                    onChange={(event) => {
                      const next: Record<number, boolean> = {};
                      if (event.target.checked) {
                        rows.forEach((row) => {
                          next[row.groupMemberId] = true;
                        });
                      }
                      setSelected(next);
                    }}
                  />
                </th>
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
                  <td colSpan={6} className="cg-table-state">
                    Loading members…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr className="cg-table-msg-row">
                  <td colSpan={6} className="cg-table-state">
                    Select a group to load members.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.groupMemberId}>
                    <td>
                      <input
                        type="checkbox"
                        checked={Boolean(selected[row.groupMemberId])}
                        onChange={(event) =>
                          setSelected((prev) => ({ ...prev, [row.groupMemberId]: event.target.checked }))
                        }
                      />
                    </td>
                    <td>{row.ticketNumber || '—'}</td>
                    <td>{row.memberName || '—'}</td>
                    <td>{row.mobileNumber || '—'}</td>
                    <td>{row.groupName || row.groupCode || '—'}</td>
                    <td>
                      <button type="button" className="cg-list-whatsapp" onClick={() => send(row)}>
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
      <style>{`
        .bulk-tabs { display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
        .bulk-template { color: #475569; font-size: 13px; }
        .bulk-inst { display: flex; align-items: center; gap: 8px; margin: 8px 0 12px; font-weight: 700; }
        .bulk-inst input { width: 80px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 8px; }
      `}</style>
    </div>
  );
}
