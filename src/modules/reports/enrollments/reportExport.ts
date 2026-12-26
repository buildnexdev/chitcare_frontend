/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the report export for the reports enrollments.
 */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

/*
 * This function is used to define the Cell type.
*/
type Cell = string | number | null | undefined;

/*
 * This function is used to define the ReportColumn type.
*/
export type ReportColumn = {
  header: string;
  align?: 'left' | 'right' | 'center';
};

/*
 * This function is used to define the ReportExportInput type.
*/
export type ReportExportInput = {
  title: string;
  fileName: string;
  meta: [string, string][];
  columns: ReportColumn[];
  rows: Cell[][];
  footer?: Cell[];
  orientation?: 'portrait' | 'landscape';
};

/*
 * This function is used to define the escapeHtml type.
*/
const escapeHtml = (value: Cell) =>
  String(value ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c
  );

/*
 * This function is used to put S.No first on exported report tables.
*/
const withSerialColumn = (input: ReportExportInput): ReportExportInput => {
  if (input.columns.some((column) => column.header === 'S.No')) return input;
  return {
    ...input,
    columns: [{ header: 'S.No', align: 'center' }, ...input.columns],
    rows: input.rows.map((row, index) => [index + 1, ...row]),
    footer: input.footer ? ['', ...input.footer] : undefined,
  };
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
 * This function is used to define the exportReportExcel type.
*/
export const exportReportExcel = (input: ReportExportInput) => {
  const { title, fileName, meta, columns, rows, footer } = withSerialColumn(input);
  const cell = (value: Cell, col: ReportColumn | undefined, tag: 'td' | 'th' = 'td') =>
    `<${tag} align="${col?.align ?? 'left'}">${escapeHtml(value)}</${tag}>`;
  const metaRows = meta
    .map(([k, v]) => `<tr><td><b>${escapeHtml(k)}</b></td><td colspan="${columns.length - 1}">${escapeHtml(v)}</td></tr>`)
    .join('');
  const head = `<tr>${columns.map((c) => `<th style="background:#dbeafe">${escapeHtml(c.header)}</th>`).join('')}</tr>`;
  const body = rows
    .map((row) => `<tr>${row.map((v, i) => cell(v, columns[i])).join('')}</tr>`)
    .join('');
  const foot = footer
    ? `<tr style="font-weight:bold;background:#f1f5f9">${footer.map((v, i) => cell(v, columns[i], 'th')).join('')}</tr>`
    : '';
  const html = `<html><head><meta charset="utf-8"></head><body>
    <table border="1">
      <tr><th colspan="${columns.length}" style="font-size:14pt">${escapeHtml(title)}</th></tr>
      ${metaRows}
      <tr><td colspan="${columns.length}"></td></tr>
      ${head}${body}${foot}
    </table></body></html>`;
  saveBlob(`\uFEFF${html}`, 'application/vnd.ms-excel;charset=utf-8', `${fileName}.xls`);
};

/*
 * This function is used to define the exportReportPdf type.
*/
export const exportReportPdf = (input: ReportExportInput) => {
  const {
    title,
    fileName,
    meta,
    columns,
    rows,
    footer,
    orientation = 'landscape',
  } = withSerialColumn(input);
  const doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, pageWidth / 2, 40, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(meta.map(([k, v]) => `${k}: ${v}`).join('    '), pageWidth / 2, 58, { align: 'center' });

  const align = (col: ReportColumn) => col.align ?? 'left';
  const columnStyles = Object.fromEntries(
    columns.map((col, i) => [i, { halign: align(col) }])
  );

  autoTable(doc, {
    startY: 72,
    head: [columns.map((c) => c.header)],
    body: rows.map((row) => row.map((v) => String(v ?? ''))),
    foot: footer ? [footer.map((v) => String(v ?? ''))] : undefined,
    showFoot: 'lastPage',
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, lineColor: [203, 213, 225], lineWidth: 0.5 },
    headStyles: { fillColor: [30, 64, 175], textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles,
    didParseCell: (data) => {
      if (data.section !== 'body') {
        data.cell.styles.halign = align(columns[data.column.index]);
      }
    },
    didDrawPage: () => {
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`Generated ${new Date().toLocaleString('en-IN')}`, 40, pageHeight - 20);
      doc.text(
        `Page ${doc.getCurrentPageInfo().pageNumber}`,
        pageWidth - 40,
        pageHeight - 20,
        { align: 'right' }
      );
    },
  });

  doc.save(`${fileName}.pdf`);
};

/*
 * This function is used to define the sendReportWhatsApp type.
*/
export const sendReportWhatsApp = (input: ReportExportInput) => {
  const { title, meta, columns, rows, footer } = withSerialColumn(input);
  const lines = [
    `*${title}*`,
    ...meta.map(([label, value]) => `${label}: ${value}`),
    '',
    columns.map((column) => column.header).join(' | '),
    ...rows.map((row) => row.join(' | ')),
  ];
  if (footer) lines.push(footer.join(' | '));
  let text = lines.join('\n');
  if (text.length > 3500) {
    text = `${text.slice(0, 3400)}\n…`;
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
};
