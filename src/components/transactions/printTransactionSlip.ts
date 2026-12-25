/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 24/12/2026
 * @description Print a transaction entry slip from the current form values.
 */

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/*
 * This function is used to define the printTransactionSlip type.
*/
export const printTransactionSlip = (title: string, rows: Array<[string, string]>) => {
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value || '—')}</td></tr>`
    )
    .join('');
  const html = `<!doctype html><html><head><title>${escapeHtml(title)}</title>
    <style>
      body{font-family:Segoe UI,Arial,sans-serif;padding:24px;color:#0f172a}
      h1{font-size:18px;margin:0 0 16px}
      table{border-collapse:collapse;width:100%}
      td{padding:6px 8px;border-bottom:1px solid #ddd;vertical-align:top}
      td:first-child{width:38%;font-weight:700}
    </style>
    </head><body>
    <h1>${escapeHtml(title)}</h1>
    <table>${body}</table>
    <script>window.onload=()=>window.print()</script>
    </body></html>`;
  const win = window.open('', '_blank', 'width=720,height=720');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(html);
  win.document.close();
};
