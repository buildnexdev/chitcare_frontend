import { Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  screenFooterApi,
  type ScreenFooterCatalogModule,
  type ScreenFooterRow,
} from '../../../services/screenFooterService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import '../../../styles/employee-list.css';

const PAGE_PATH = '/settings/footer-configuration';

export default function FooterConfigurationPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);

  const [catalog, setCatalog] = useState<ScreenFooterCatalogModule[]>([]);
  const [moduleKey, setModuleKey] = useState('');
  const [subModule, setSubModule] = useState('');
  const [footerText, setFooterText] = useState('Accountant/A.B.M./Br.Manager/A.O./A.G.M./');
  const [rows, setRows] = useState<ScreenFooterRow[]>([]);
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        setCatalog(await screenFooterApi.catalog());
      } catch {
        setCatalog([]);
      }
    })();
  }, []);

  const selectedModule = useMemo(
    () => catalog.find((module) => module.moduleKey === moduleKey) ?? null,
    [catalog, moduleKey]
  );

  const subModules = selectedModule?.subModules ?? [];

  useEffect(() => {
    if (subModule && !subModules.some((item) => item.subModule === subModule)) {
      setSubModule('');
    }
  }, [subModule, subModules]);

  const loadView = useCallback(async () => {
    setError(null);
    setSuccess(null);
    if (!moduleKey || !subModule) {
      setError('Select module and sub module.');
      return;
    }
    setLoading(true);
    try {
      const saved = await screenFooterApi.list(moduleKey, subModule);
      const screens =
        selectedModule?.subModules.find((item) => item.subModule === subModule)?.screens ?? [];
      const nextRows: ScreenFooterRow[] = screens.map((screen) => {
        const existing = saved.find((row) => row.screenKey === screen.screenKey);
        return {
          moduleKey,
          moduleName: selectedModule?.moduleName || moduleKey,
          subModule,
          screenKey: screen.screenKey,
          screenName: screen.screenName,
          footerText: existing?.footerText || footerText,
          selected: existing ? existing.selected : false,
        };
      });
      setRows(nextRows);
      setVisible(true);
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to load footer configuration.'));
      setRows([]);
      setVisible(false);
    } finally {
      setLoading(false);
    }
  }, [moduleKey, subModule, selectedModule, footerText]);

  const toggleRow = (screenKey: string) => {
    setRows((prev) =>
      prev.map((row) =>
        row.screenKey === screenKey
          ? {
              ...row,
              selected: !row.selected,
              footerText: !row.selected ? footerText || row.footerText : row.footerText,
            }
          : row
      )
    );
  };

  const handleSave = async () => {
    if (!selectedModule || !subModule) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await screenFooterApi.saveBulk({
        moduleKey: selectedModule.moduleKey,
        moduleName: selectedModule.moduleName,
        subModule,
        items: rows.map((row) => ({
          screenKey: row.screenKey,
          screenName: row.screenName,
          footerText: row.selected ? footerText || row.footerText : row.footerText,
          selected: row.selected,
        })),
      });
      setSuccess('Footer configuration saved successfully.');
      await loadView();
    } catch (err: unknown) {
      setError(getApiMessage(err, 'Unable to save footer configuration.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="emp-list-page">
      <PageHeader
        title="Configure Footers"
        description="Utilities → Configure Footers"
        backTo={nav?.backTo}
        backLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
      />

      <div className="role-table-wrap p-3 mb-3">
        <h3 className="h6 mb-3 text-uppercase fw-bold text-center">Configure Footers</h3>

        {error ? <div className="alert alert-danger py-2">{error}</div> : null}
        {success ? <div className="alert alert-success py-2">{success}</div> : null}

        <div className="row g-2 align-items-end mb-3">
          <div className="col-12 col-md-3">
            <label className="form-label small mb-1">Module</label>
            <select
              className="form-select"
              value={moduleKey}
              onChange={(event) => {
                setModuleKey(event.target.value);
                setSubModule('');
                setVisible(false);
              }}
            >
              <option value="">Select module</option>
              {catalog.map((module) => (
                <option key={module.moduleKey} value={module.moduleKey}>
                  {module.moduleName}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-3">
            <label className="form-label small mb-1">Sub Module</label>
            <select
              className="form-select"
              value={subModule}
              onChange={(event) => {
                setSubModule(event.target.value);
                setVisible(false);
              }}
              disabled={!moduleKey}
            >
              <option value="">Select sub module</option>
              {subModules.map((item) => (
                <option key={item.subModule} value={item.subModule}>
                  {item.subModule}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label small mb-1">Footer</label>
            <input
              className="form-control"
              value={footerText}
              onChange={(event) => setFooterText(event.target.value)}
            />
          </div>
          <div className="col-md-auto">
            <button type="button" className="btn btn-success" onClick={() => void loadView()}>
              View
            </button>
          </div>
        </div>

        {visible ? (
          <>
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: 60 }}>Select</th>
                    <th>Screen</th>
                    <th>Footer</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={3} className="text-center text-muted py-4">
                        <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div>
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center text-muted py-4">
                        No screens found for this sub module.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => (
                      <tr key={row.screenKey}>
                        <td>
                          <input
                            type="checkbox"
                            checked={row.selected}
                            onChange={() => toggleRow(row.screenKey)}
                            aria-label={`Select ${row.screenName}`}
                          />
                        </td>
                        <td>{row.screenName}</td>
                        <td>{row.selected ? footerText || row.footerText : row.footerText || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={saving}
                onClick={() => void handleSave()}
              >
                <Save size={15} />
                Save
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={() => {
                  setVisible(false);
                  setRows([]);
                  setSuccess(null);
                  navigate(nav?.backTo || '/');
                }}
              >
                <X size={15} />
                Cancel
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
