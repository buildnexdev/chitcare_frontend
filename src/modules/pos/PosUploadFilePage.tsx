import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { fileToBase64, posApi } from '../../services/posService';
import { resolveBackNavigation } from '../../utils/backNavigation';
import '../../styles/employee-form.css';

const PAGE_PATH = '/transactions/pos/upload-file';

export default function PosUploadFilePage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleUpload = async () => {
    setError(null);
    setSuccess(null);
    if (!file) {
      setError('Select a POS upload file.');
      return;
    }
    setBusy(true);
    try {
      const content = await fileToBase64(file);
      await posApi.uploadData({ fileName: file.name, content });
      setSuccess('POS data uploaded successfully.');
      setFile(null);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to upload POS data.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="emp-page">
      <PageHeader
        title="Upload File (POS)"
        description="Transactions → POS → Upload File"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3">
        <h3 className="h6 text-uppercase fw-bold mb-3">POS Update Data</h3>
        <div className="text-danger small fw-semibold mb-3">POS Upload Data</div>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {success ? <div className="alert alert-success py-2">{success}</div> : null}

        <div className="row g-3 justify-content-center mb-4">
          <div className="col-12 col-md-8 col-lg-6">
            <label className="form-label small mb-1">Upload File</label>
            <input
              type="file"
              className="form-control"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            {file ? <div className="small text-muted mt-1">{file.name}</div> : null}
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 justify-content-center">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => void handleUpload()}
          >
            Upload &amp; UpdateData
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setFile(null);
              setError(null);
              setSuccess(null);
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
