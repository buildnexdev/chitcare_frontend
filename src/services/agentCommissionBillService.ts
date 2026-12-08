import api from './apiClient';
import { unwrapApiData } from './apiEnvelope';

export type AgentCommissionBillLine = {
  lineId?: number;
  selected: boolean;
  groupId?: number | null;
  groupCode?: string | null;
  ticketNumber?: string | null;
  chitRef?: string | null;
  memberName: string;
  receiptDate?: string | null;
  rectDate?: string | null;
  receiptSeries?: string | null;
  receiptNo?: string | null;
  rectSrNo?: string | null;
  mode?: string | null;
  chitAmount: number;
  chitAmt?: number;
  partNo?: string | null;
  part?: string | null;
  amount: number;
  tdsAmount: number;
  tds?: number;
};

export type AgentCommissionBillRecord = {
  billId: number;
  branchId: number;
  branchName: string | null;
  agentId: number | null;
  agentName: string;
  agentPan: string | null;
  includeStaff: boolean;
  billingDate: string | null;
  voucherSeries: string;
  voucherNo: number;
  businessFrom: string | null;
  businessTo: string | null;
  tdsPercent: number;
  totalBillAmount: number;
  tdsAmount: number;
  finalBillAmount: number;
  status: string;
  lines: AgentCommissionBillLine[];
};

export type AgentCommissionAgentLookup = {
  agentId: number;
  agentCode: string;
  agentName: string;
  agentPan: string | null;
  panLast4: string | null;
  isStaff: boolean;
};

export type AgentCommissionBillFormValues = {
  branchId: string;
  agentId: string;
  agentName: string;
  agentPan: string;
  includeStaff: boolean;
  billingDate: string;
  voucherSeries: string;
  voucherNo: string;
  businessFrom: string;
  businessTo: string;
  tdsPercent: string;
  totalBillAmount: string;
  tdsAmount: string;
  finalBillAmount: string;
  lines: AgentCommissionBillLine[];
};

const emptyLine = (): AgentCommissionBillLine => ({
  selected: true,
  memberName: '',
  chitAmount: 0,
  amount: 0,
  tdsAmount: 0,
});

export const emptyAgentCommissionBillForm = (): AgentCommissionBillFormValues => ({
  branchId: '',
  agentId: '',
  agentName: '',
  agentPan: '',
  includeStaff: false,
  billingDate: new Date().toISOString().slice(0, 10),
  voucherSeries: 'AGCOM',
  voucherNo: '',
  businessFrom: '',
  businessTo: '',
  tdsPercent: '0',
  totalBillAmount: '0',
  tdsAmount: '0',
  finalBillAmount: '0',
  lines: [],
});

export const recalcBillTotals = (
  lines: AgentCommissionBillLine[],
  tdsPercent: number
): Pick<
  AgentCommissionBillFormValues,
  'totalBillAmount' | 'tdsAmount' | 'finalBillAmount' | 'lines'
> => {
  let totalBillAmount = 0;
  let tdsAmount = 0;
  const updated = lines.map((line) => {
    if (!line.selected) return line;
    totalBillAmount += Number(line.amount ?? 0);
    tdsAmount += Number(line.tdsAmount ?? line.tds ?? 0);
    return line;
  });
  const finalBillAmount = totalBillAmount - tdsAmount;
  void tdsPercent;
  return {
    lines: updated,
    totalBillAmount: String(round2(totalBillAmount)),
    tdsAmount: String(round2(tdsAmount)),
    finalBillAmount: String(round2(finalBillAmount)),
  };
};

const round2 = (value: number) => Math.round(value * 100) / 100;

export const recalcLineTds = (
  line: AgentCommissionBillLine,
  tdsPercent: number
): AgentCommissionBillLine => {
  const amount = Number(line.amount ?? 0);
  const tdsAmount = round2((amount * tdsPercent) / 100);
  return { ...line, tdsAmount, tds: tdsAmount };
};

export const recordToAgentCommissionBillForm = (
  record: AgentCommissionBillRecord
): AgentCommissionBillFormValues => ({
  branchId: String(record.branchId || ''),
  agentId: record.agentId ? String(record.agentId) : '',
  agentName: record.agentName ?? '',
  agentPan: record.agentPan ?? '',
  includeStaff: Boolean(record.includeStaff),
  billingDate: record.billingDate ? String(record.billingDate).slice(0, 10) : '',
  voucherSeries: record.voucherSeries || 'AGCOM',
  voucherNo: String(record.voucherNo ?? ''),
  businessFrom: record.businessFrom ? String(record.businessFrom).slice(0, 10) : '',
  businessTo: record.businessTo ? String(record.businessTo).slice(0, 10) : '',
  tdsPercent: String(record.tdsPercent ?? 0),
  totalBillAmount: String(record.totalBillAmount ?? 0),
  tdsAmount: String(record.tdsAmount ?? 0),
  finalBillAmount: String(record.finalBillAmount ?? 0),
  lines: (record.lines ?? []).map((line) => ({
    ...emptyLine(),
    ...line,
    selected: Boolean(line.selected),
  })),
});

export const buildAgentCommissionBillPayload = (values: AgentCommissionBillFormValues) => ({
  branchId: values.branchId ? Number(values.branchId) : null,
  agentId: values.agentId ? Number(values.agentId) : null,
  agentName: values.agentName.trim() || null,
  agentPan: values.agentPan.trim() || null,
  includeStaff: values.includeStaff,
  billingDate: values.billingDate || null,
  voucherSeries: values.voucherSeries.trim() || 'AGCOM',
  voucherNo: values.voucherNo ? Number(values.voucherNo) : null,
  businessFrom: values.businessFrom || null,
  businessTo: values.businessTo || null,
  tdsPercent: Number(values.tdsPercent || 0),
  totalBillAmount: Number(values.totalBillAmount || 0),
  tdsAmount: Number(values.tdsAmount || 0),
  finalBillAmount: Number(values.finalBillAmount || 0),
  lines: values.lines.map((line) => ({
    selected: line.selected,
    groupId: line.groupId ?? null,
    groupCode: line.groupCode ?? null,
    ticketNumber: line.ticketNumber ?? null,
    memberName: line.memberName,
    receiptDate: line.receiptDate ?? line.rectDate ?? null,
    receiptSeries: line.receiptSeries ?? null,
    receiptNo: line.receiptNo ?? null,
    mode: line.mode ?? null,
    chitAmount: Number(line.chitAmount ?? line.chitAmt ?? 0),
    partNo: line.partNo ?? line.part ?? null,
    amount: Number(line.amount ?? 0),
    tdsAmount: Number(line.tdsAmount ?? line.tds ?? 0),
  })),
});

export const agentCommissionBillApi = {
  agentsLookup: (branchId: number, includeStaff = false) =>
    api
      .get('/agent-commission-bills/agents-lookup', {
        params: { branchId, includeStaff: includeStaff ? 1 : 0 },
      })
      .then((r) => unwrapApiData<AgentCommissionAgentLookup[]>(r.data)),

  retrieve: (
    branchId: number,
    agentId: number,
    from: string,
    to: string,
    tdsPercent: number,
    includeStaff = false
  ) =>
    api
      .get('/agent-commission-bills/retrieve', {
        params: {
          branchId,
          agentId,
          from,
          to,
          tdsPercent,
          includeStaff: includeStaff ? 1 : 0,
        },
      })
      .then((r) => unwrapApiData<{ lines: AgentCommissionBillLine[] }>(r.data)),

  list: (params: Record<string, unknown> = {}) =>
    api
      .get('/agent-commission-bills', { params })
      .then(
        (r) =>
          unwrapApiData<{
            data: AgentCommissionBillRecord[];
            page: number;
            pageSize: number;
            total: number;
          }>(r.data)
      ),

  get: (id: number) =>
    api
      .get(`/agent-commission-bills/${id}`)
      .then((r) => unwrapApiData<AgentCommissionBillRecord>(r.data)),

  nextNumber: (branchId: number, series = 'AGCOM') =>
    api
      .get('/agent-commission-bills/next-number', { params: { branchId, series } })
      .then((r) => unwrapApiData<{ voucherSeries: string; voucherNo: number }>(r.data)),

  create: (payload: Record<string, unknown>) =>
    api.post('/agent-commission-bills', payload).then((r) => unwrapApiData(r.data)),

  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/agent-commission-bills/${id}`, payload).then((r) => unwrapApiData(r.data)),

  remove: (id: number) =>
    api.delete(`/agent-commission-bills/${id}`).then((r) => unwrapApiData(r.data)),
};