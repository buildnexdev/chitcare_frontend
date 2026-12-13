export const TICKETS_PATH = '/support/tickets';
export const NEW_TICKET_PATH = '/support/tickets/new';

const STATUS_TONE: Record<string, string> = {
  Open: 'duty',
  'In Progress': 'late',
  Resolved: 'present',
  Closed: 'off',
};

const PRIORITY_TONE: Record<string, string> = {
  Low: 'off',
  Medium: 'duty',
  High: 'late',
  Urgent: 'absent',
};

export function TicketStatusPill({ status }: { status: string }) {
  return <span className={`att-badge att-badge--${STATUS_TONE[status] ?? 'none'}`}>{status}</span>;
}

export function TicketPriorityPill({ priority }: { priority: string }) {
  return <span className={`att-badge att-badge--${PRIORITY_TONE[priority] ?? 'none'}`}>{priority}</span>;
}
