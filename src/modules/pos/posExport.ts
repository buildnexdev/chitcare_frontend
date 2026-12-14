/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the pos export.
 */
import type { PosDownloadPayload } from '../../services/posService';

/*
 * This function is used to define the PosFileFormat type.
*/
export type PosFileFormat = 'json' | 'excel' | 'csv' | 'pdf' | 'txt';

export const POS_FORMATS: { value: PosFileFormat; label: string; ext: string; hint: string }[] = [
  { value: 'json', label: 'JSON', ext: 'json', hint: 'For loading on the POS device' },
  { value: 'excel', label: 'Excel', ext: 'xls', hint: 'Opens in Microsoft Excel' },
  { value: 'csv', label: 'CSV', ext: 'csv', hint: 'Comma separated values' },
  { value: 'pdf', label: 'PDF', ext: 'pdf', hint: 'Opens print dialog — choose Save as PDF' },
  { value: 'txt', label: 'Notepad', ext: 'txt', hint: 'Plain text report' },
];

/*
 * This function is used to define the Cell type.
*/
type Cell = string | number | null;

/*
 * This function is used to define the posFileName type.
*/
export const posFileName = (agentId: string | number, format: PosFileFormat) =>
  `pos-outstanding-${agentId}.${POS_FORMATS.find((f) => f.value === format)?.ext ?? 'json'}`;

/*
 * This function is used to define the labelOf type.
*/
const labelOf = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase());

/*
 * This function is used to define the cellOf type.
*/
const cellOf = (value: unknown): Cell => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return value;
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

/** Flattens the outstanding rows into a header + rows table (columns = union of row keys). */
const toTable = (payload: PosDownloadPayload) => {
  const rows = (payload.outstanding ?? []).filter(
    (row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object'
  );
  const keys: string[] = [];
  rows.forEach((row) => Object.keys(row).forEach((key) => !keys.includes(key) && keys.push(key)));
  return {
    headers: ['S.No', ...keys.map(labelOf)],
    rows: rows.map((row, index) => [index + 1, ...keys.map((key) => cellOf(row[key]))] as Cell[]),
  };
};

/*
 * This function is used to define the metaOf type.
*/
const metaOf = (payload: PosDownloadPayload, branchName: string): [string, string][] => [
  ['Agent', `${payload.agent.agentName}${payload.agent.agentCode ? ` (${payload.agent.agentCode})` : ''}`],
  ['Branch', branchName || String(payload.branchId)],
  ['Generated', new Date(payload.generatedAt).toLocaleString('en-IN')],
  ['Records', String(payload.outstanding?.length ?? 0)],
];

/*
 * This function is used to define the escapeHtml type.
*/
const escapeHtml = (value: Cell) =>
  String(value ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

/*
 * This function is used to define the escapeCsv type.
*/
const escapeCsv = (value: Cell) => {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/*
 * This function is used to define the saveBlob type.
*/
const saveBlob = (content: BlobPart, type: string, fileName: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

/*
 * This function is used to define the htmlReport type.
*/
const htmlReport = (payload: PosDownloadPayload, branchName: string, forPrint: boolean) => {
  const { headers, rows } = toTable(payload);
  const meta = metaOf(payload, branchName)
    .map(([k, v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
    .join('');
  const body = rows.length
    ? rows.map((row) => `<tr>${row.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${headers.length}" align="center">No outstanding dues for this agent.</td></tr>`;
  const style = forPrint
    ? `<style>
        body{font-family:Arial,sans-serif;font-size:12px;color:#0f172a;margin:24px}
        h2{margin:0 0 12px;font-size:18px}
        .meta td,.meta th{padding:2px 12px 2px 0;border:0}
        table.data{border-collapse:collapse;width:100%;margin-top:16px}
        table.data th,table.data td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}
        table.data th{background:#eef2ff}
        @page{size:A4 landscape;margin:12mm}
      </style>`
    : '';
  return `<html><head><meta charset="utf-8"><title>POS Outstanding — ${escapeHtml(payload.agent.agentName)}</title>${style}</head><body>
    <h2>Collection Agent Outstanding</h2>
    <table class="meta">${meta}</table>
    <table class="data" border="1"><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>
  </body></html>`;
};

/*
 * This function is used to define the textReport type.
*/
const textReport = (payload: PosDownloadPayload, branchName: string) => {
  const { headers, rows } = toTable(payload);
  const widths = headers.map((h, i) => Math.min(40, Math.max(h.length, ...rows.map((r) => String(r[i] ?? '').length))));
  const line = (cells: Cell[]) => cells.map((c, i) => String(c ?? '').slice(0, 40).padEnd(widths[i])).join('  ');
  const rule = widths.map((w) => '-'.repeat(w)).join('  ');
  const meta = metaOf(payload, branchName).map(([k, v]) => `${k.padEnd(10)}: ${v}`);
  return [
    'COLLECTION AGENT OUTSTANDING',
    '',
    ...meta,
    '',
    line(headers),
    rule,
    ...(rows.length ? rows.map(line) : ['No outstanding dues for this agent.']),
    '',
  ].join('\r\n');
};

/** Builds and saves the POS outstanding file in the requested format. Returns false if the PDF print frame could not be created. */
export const exportPosFile = (payload: PosDownloadPayload, format: PosFileFormat, branchName: string) => {
  const fileName = posFileName(payload.agent.agentId, format);
  switch (format) {
    case 'json':
      saveBlob(JSON.stringify(payload, null, 2), 'application/json;charset=utf-8', fileName);
      return true;
    case 'csv': {
      const { headers, rows } = toTable(payload);
      const meta = metaOf(payload, branchName).map(([k, v]) => [k, v].map(escapeCsv).join(','));
      const lines = [...meta, '', headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))];
      saveBlob(`\uFEFF${lines.join('\r\n')}`, 'text/csv;charset=utf-8', fileName);
      return true;
    }
    case 'excel':
      saveBlob(`\uFEFF${htmlReport(payload, branchName, false)}`, 'application/vnd.ms-excel;charset=utf-8', fileName);
      return true;
    case 'txt':
      saveBlob(textReport(payload, branchName), 'text/plain;charset=utf-8', fileName);
      return true;
    case 'pdf': {
      const frame = document.createElement('iframe');
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
      document.body.appendChild(frame);
      const win = frame.contentWindow;
      if (!win) {
        frame.remove();
        return false;
      }
      win.document.open();
      win.document.write(htmlReport(payload, branchName, true));
      win.document.close();
      const cleanup = () => setTimeout(() => frame.remove(), 500);
      win.onafterprint = cleanup;
      setTimeout(() => {
        win.focus();
        win.print();
        setTimeout(cleanup, 60000);
      }, 250);
      return true;
    }
    default:
      return true;
  }
};
