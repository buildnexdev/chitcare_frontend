/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the agent position for the agent commission payments.
 */
import { agentAdvancePaymentApi } from '../../services/agentAdvancePaymentService';
import { agentCommissionBillApi } from '../../services/agentCommissionBillService';
import {
  agentCommissionPaymentApi,
  type AgentCommissionPaymentRecord,
} from '../../services/agentCommissionPaymentService';

const PAGE_SIZE = 100;
const MAX_PAGES = 20;

/*
 * This function is used to define the Paged type.
*/
type Paged<T> = { data: T[]; total: number };

/*
 * This function is used to define the fetchAll type.
*/
async function fetchAll<T>(load: (page: number) => Promise<Paged<T>>) {
  const rows: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await load(page);
    const data = result.data ?? [];
    rows.push(...data);
    if (data.length < PAGE_SIZE || rows.length >= (result.total ?? 0)) break;
  }
  return rows;
}

/*
 * This function is used to define the AgentPosition type.
*/
export type AgentPosition = {
  billed: number;
  billCount: number;
  paid: number;
  paymentCount: number;
  advances: number;
  advanceCount: number;
  outstanding: number;
  payments: AgentCommissionPaymentRecord[];
};

const sum = <T>(rows: T[], pick: (row: T) => number) =>
  rows.reduce((total, row) => total + (Number(pick(row)) || 0), 0);

/** Active commission bills, commission payments and advances of one agent in one branch. */
export async function loadAgentPosition(branchId: number, agentId: number): Promise<AgentPosition> {
  const [bills, payments, advances] = await Promise.all([
    fetchAll((page) => agentCommissionBillApi.list({ page, pageSize: PAGE_SIZE, branchId, agentId })),
    fetchAll((page) => agentCommissionPaymentApi.list({ page, pageSize: PAGE_SIZE, branchId, agentId })),
    fetchAll((page) => agentAdvancePaymentApi.list({ page, pageSize: PAGE_SIZE, branchId })),
  ]);
  const agentAdvances = advances.filter((row) => row.agentId === agentId);
  const billed = sum(bills, (row) => row.finalBillAmount);
  const paid = sum(payments, (row) => row.amount);
  const advanced = sum(agentAdvances, (row) => row.amount);
  return {
    billed,
    billCount: bills.length,
    paid,
    paymentCount: payments.length,
    advances: advanced,
    advanceCount: agentAdvances.length,
    outstanding: billed - paid - advanced,
    payments,
  };
}
