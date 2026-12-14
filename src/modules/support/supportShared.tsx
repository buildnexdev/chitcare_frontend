/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the support shared.
 */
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

/*
 * This function is used to define the TicketStatusPill type.
*/
export function TicketStatusPill({ status }: { status: string }) {
  return <span className={`att-badge att-badge--${STATUS_TONE[status] ?? 'none'}`}>{status}</span>;
}

/*
 * This function is used to define the TicketPriorityPill type.
*/
export function TicketPriorityPill({ priority }: { priority: string }) {
  return <span className={`att-badge att-badge--${PRIORITY_TONE[priority] ?? 'none'}`}>{priority}</span>;
}
