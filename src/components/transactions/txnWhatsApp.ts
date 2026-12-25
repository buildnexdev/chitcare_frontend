/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description Builds a WhatsApp message from the transaction list or entry currently on screen.
 */
const ACTION_HEADERS = new Set(['edit', 'print', 'cancel', 'delete', 'view', 'actions', '']);

const clean = (value: string) => value.replace(/\s+/g, ' ').trim();

const cellText = (cell: Element | undefined) => {
  if (!cell) return '';
  return clean([...cell.childNodes].map((node) => node.textContent ?? '').join(' '));
};

const openWhatsApp = (text: string) => {
  const clipped = text.length > 3500 ? `${text.slice(0, 3400)}\n…` : text;
  window.open(`https://wa.me/?text=${encodeURIComponent(clipped)}`, '_blank', 'noopener,noreferrer');
};

const ownControlValue = (control: Element) => {
  if (control instanceof HTMLSelectElement) {
    const label = clean(control.selectedOptions[0]?.text ?? '');
    return /^select\b/i.test(label) ? '' : label;
  }
  if (control instanceof HTMLTextAreaElement) return clean(control.value);
  if (control instanceof HTMLInputElement) {
    if (control.type === 'hidden' || control.type === 'date' || control.type === 'file' || control.type === 'button' || control.type === 'submit') return '';
    if (control.type === 'checkbox' || control.type === 'radio') return control.checked ? clean(control.value) || 'Yes' : '';
    const value = clean(control.value);
    return value === 'DD/MM/YYYY' ? '' : value;
  }
  return '';
};

const controlValue = (root: Element) => {
  const select = root.querySelector('select');
  if (select instanceof HTMLSelectElement) {
    const label = clean(select.selectedOptions[0]?.text ?? '');
    return /^select\b/i.test(label) ? '' : label;
  }

  const textarea = root.querySelector('textarea');
  if (textarea instanceof HTMLTextAreaElement) return clean(textarea.value);

  const inputs = [...root.querySelectorAll('input')].filter(
    (input): input is HTMLInputElement => input instanceof HTMLInputElement && input.type !== 'hidden'
  );
  const hasTextDate = inputs.some((input) => input.type === 'text' && /display$/i.test(input.name));
  return inputs
    .filter((input) => !(hasTextDate && input.type === 'date'))
    .filter((input) => input.type !== 'file' && input.type !== 'button' && input.type !== 'submit')
    .map((input) => {
      if (input.type === 'checkbox' || input.type === 'radio') return input.checked ? clean(input.value) || 'Yes' : '';
      return clean(input.value);
    })
    .filter(Boolean)
    .join(' ');
};

export const sendTransactionListWhatsApp = () => {
  const page = document.querySelector('.cg-list-page');
  const title = clean(page?.querySelector('.cg-list-title')?.textContent ?? 'Transaction List');
  const table = page?.querySelector('table');
  const lines = [`*${title}*`];

  if (!table) {
    lines.push('No records on screen.');
    openWhatsApp(lines.join('\n'));
    return;
  }

  const headers = [...table.querySelectorAll('thead th')].map((cell) => clean(cell.textContent ?? ''));
  const keep = headers
    .map((header, index) => ({ header, index }))
    .filter((item) => !ACTION_HEADERS.has(item.header.toLowerCase()));

  lines.push('', keep.map((item) => item.header).join(' | '));

  const rows = [...table.querySelectorAll('tbody tr')].filter((row) => !row.querySelector('.cg-table-state'));
  if (rows.length === 0) {
    lines.push('No records found.');
  } else {
    rows.forEach((row) => {
      const cells = [...row.querySelectorAll('td')];
      lines.push(keep.map((item) => cellText(cells[item.index])).join(' | '));
    });
  }

  openWhatsApp(lines.join('\n'));
};

export const sendTransactionEntryWhatsApp = () => {
  const page = document.querySelector('.cg-entry-page') ?? document.body;
  const titleNode = page.querySelector('.cg-entry-title');
  const title = clean(titleNode?.textContent ?? '') || 'Transaction Entry';
  const lines = [`*${title}*`];

  page.querySelectorAll('.cg-entry-row').forEach((row) => {
    const label = clean(row.querySelector('.cg-entry-label')?.textContent ?? '').replace(/\*$/, '');
    const value = controlValue(row.querySelector('.cg-entry-control') ?? row);
    if (label && value) lines.push(`${label}: ${value}`);
  });

  page.querySelectorAll('.rc-voucher-line').forEach((line, index) => {
    const parts: string[] = [];
    line.querySelectorAll('select, input, textarea').forEach((control) => {
      const value = ownControlValue(control);
      if (value && !parts.includes(value)) parts.push(value);
    });
    if (parts.length) lines.push(`${index + 1}. ${parts.join(' | ')}`);
  });

  if (lines.length === 1) lines.push('No entry details on screen.');
  openWhatsApp(lines.join('\n'));
};
