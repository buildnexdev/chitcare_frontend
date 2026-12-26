import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  excelImportForPath,
  ExcelLookups,
  prepareSampleColumns,
  type ExcelImportDefinition,
} from './excelImportRegistry';
import { downloadSampleExcel, parseExcelFile, type ExcelColumn } from './excelSheet';
import '../../styles/excel-bulk.css';

type ImportResult = {
  row: number;
  ok: boolean;
  message: string;
};

export default function ExcelBulkUploadBar({ path }: { path: string }) {
  const definition = excelImportForPath(path);
  const inputRef = useRef<HTMLInputElement>(null);
  const [columns, setColumns] = useState<ExcelColumn[]>(definition?.columns ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ImportResult[]>([]);

  useEffect(() => {
    if (!definition) return;
    let cancelled = false;
    void prepareSampleColumns(definition)
      .then((next) => {
        if (!cancelled) setColumns(next);
      })
      .catch(() => {
        if (!cancelled) setColumns(definition.columns);
      });
    return () => {
      cancelled = true;
    };
  }, [definition]);

  if (!definition) return null;

  const downloadSample = async () => {
    setError(null);
    try {
      const sampleColumns = await prepareSampleColumns(definition);
      setColumns(sampleColumns);
      downloadSampleExcel(definition.fileName, definition.title, sampleColumns);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to download the sample Excel.'));
    }
  };

  const importFile = async (file: File, spec: ExcelImportDefinition) => {
    setBusy(true);
    setError(null);
    setResults([]);
    try {
      const rows = await parseExcelFile(file, spec.columns);
      const lookups = new ExcelLookups();
      const next: ImportResult[] = [];
      for (let index = 0; index < rows.length; index += 1) {
        try {
          await spec.importRow(rows[index], lookups);
          next.push({ row: index + 2, ok: true, message: 'Saved' });
        } catch (err: unknown) {
          next.push({
            row: index + 2,
            ok: false,
            message: err instanceof Error ? err.message : getApiMessage(err, 'Unable to save this row.'),
          });
        }
      }
      setResults(next);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to read the Excel sheet.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void importFile(file, definition);
  };

  const saved = results.filter((item) => item.ok).length;
  const failed = results.length - saved;

  return (
    <aside className="excel-bulk-panel" aria-label="Bulk upload">
      <div className="excel-bulk-panel-head">
        <FileSpreadsheet size={16} aria-hidden="true" />
        <div>
          <strong>Bulk Upload</strong>
          <span>Use this format, download the sample, then upload the filled sheet.</span>
        </div>
      </div>

      <div className="excel-bulk-format">
        <h3>Bulk Upload Format</h3>
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              <th>Column</th>
              <th>Sample</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column, index) => (
              <tr key={column.key}>
                <td>{index + 1}</td>
                <td>
                  {column.header}
                  {column.required ? <em>*</em> : null}
                </td>
                <td>{column.sample || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>Fingerprint Auth: 0 = Not required, 1 = Required.</p>
      </div>

      <div className="excel-bulk-actions">
        <button type="button" className="btn btn-light" onClick={() => void downloadSample()} disabled={busy}>
          <Download size={14} />
          Sample Excel
        </button>
        <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()} disabled={busy}>
          <Upload size={14} />
          {busy ? 'Uploading…' : 'Bulk Upload'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".xls,.xlsx,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          hidden
          onChange={onPick}
        />
      </div>

      {error ? <div className="excel-bulk-fail">{error}</div> : null}
      {results.length ? (
        <div className="excel-bulk-result">
          <strong>
            {saved} saved, {failed} failed
          </strong>
          <ul>
            {results.map((item) => (
              <li key={item.row} className={item.ok ? 'excel-bulk-ok' : 'excel-bulk-fail'}>
                Row {item.row}: {item.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}
