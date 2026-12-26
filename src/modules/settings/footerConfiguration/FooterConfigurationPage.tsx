/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the footer configuration page for the settings footer configuration.
 */
import { Field, Form, Formik, type FormikProps } from 'formik';
import { Eye, LayoutList, PanelBottom, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { MasterStack } from '../../../components/masters/MasterCrudList';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { LoadingSpinner, notifyError, notifySuccess } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  screenFooterApi,
  type ScreenFooterCatalogModule,
  type ScreenFooterRow,
} from '../../../services/screenFooterService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import './footerConfiguration.css';

const PAGE_PATH = '/settings/footer-configuration';
const FOOTER_MAX = 500;
const DEFAULT_FOOTER = 'Accountant/A.B.M./Br.Manager/A.O./A.G.M./';

/*
 * This function is used to define the Values type.
*/
type Values = {
  moduleKey: string;
  subModule: string;
  footerText: string;
  rows: ScreenFooterRow[];
};

const initialValues: Values = {
  moduleKey: '',
  subModule: '',
  footerText: DEFAULT_FOOTER,
  rows: [],
};

const schema = Yup.object({
  moduleKey: Yup.string().required('Module is required'),
  subModule: Yup.string().required('Sub module is required'),
  footerText: Yup.string()
    .trim()
    .required('Footer text is required')
    .max(FOOTER_MAX, `Maximum ${FOOTER_MAX} characters`),
});

/*
 * This function is used to define the FooterConfigurationPage type.
*/
export default function FooterConfigurationPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const backTo = nav?.backTo || '/';

  const [catalog, setCatalog] = useState<ScreenFooterCatalogModule[]>([]);
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        setCatalog(await screenFooterApi.catalog());
      } catch {
        setCatalog([]);
      }
    })();
  }, []);

  const moduleOf = (moduleKey: string) =>
    catalog.find((module) => module.moduleKey === moduleKey) ?? null;

  const fetchRows = async (values: Values): Promise<ScreenFooterRow[]> => {
    const selectedModule = moduleOf(values.moduleKey);
    const saved = await screenFooterApi.list(values.moduleKey, values.subModule);
    const screens =
      selectedModule?.subModules.find((item) => item.subModule === values.subModule)?.screens ?? [];
    return screens.map((screen) => {
      const existing = saved.find((row) => row.screenKey === screen.screenKey);
      return {
        moduleKey: values.moduleKey,
        moduleName: selectedModule?.moduleName || values.moduleKey,
        subModule: values.subModule,
        screenKey: screen.screenKey,
        screenName: screen.screenName,
        footerText: existing?.footerText || values.footerText,
        selected: existing ? existing.selected : false,
      };
    });
  };

  const loadView = async (formik: FormikProps<Values>) => {
    formik.setStatus(null);
    const errors = await formik.validateForm();
    void formik.setTouched({ moduleKey: true, subModule: true, footerText: true }, false);
    if (errors.moduleKey || errors.subModule || errors.footerText) return;
    setLoading(true);
    setVisible(true);
    try {
      const rows = await fetchRows(formik.values);
      void formik.setValues((cur) => ({ ...cur, rows }), false);
    } catch (err: unknown) {
      formik.setStatus(getApiMessage(err, 'Unable to load footer configuration.'));
      void formik.setValues((cur) => ({ ...cur, rows: [] }), false);
      setVisible(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MasterFormShell
      icon={<PanelBottom size={18} />}
      title="Configure Footers"
      subtitle="Utilities → Configure Footers"
      listPath={backTo}
      listLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
    >
      <Formik
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          helpers.setStatus(null);
          const selectedModule = moduleOf(values.moduleKey);
          if (!visible || !selectedModule || !values.subModule) {
            helpers.setStatus('Click View to load the screens before saving.');
            helpers.setSubmitting(false);
            return;
          }
          try {
            await screenFooterApi.saveBulk({
              moduleKey: selectedModule.moduleKey,
              moduleName: selectedModule.moduleName,
              subModule: values.subModule,
              items: values.rows.map((row) => ({
                screenKey: row.screenKey,
                screenName: row.screenName,
                footerText: row.selected ? values.footerText || row.footerText : row.footerText,
                selected: row.selected,
              })),
            });
            notifySuccess('Footer configuration saved successfully.');
            setLoading(true);
            try {
              const rows = await fetchRows(values);
              helpers.resetForm({ values: { ...values, rows } });
            } finally {
              setLoading(false);
            }
          } catch (err: unknown) {
            const message = getApiMessage(err, 'Unable to save footer configuration.');
            helpers.setStatus(message);
            notifyError('Save failed', message);
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {(formik) => {
          const { values, errors, touched, isSubmitting, status, dirty, setValues } = formik;
          const invalid = (name: 'moduleKey' | 'subModule' | 'footerText') =>
            touched[name] && errors[name] ? ' is-invalid' : '';
          const subModules = moduleOf(values.moduleKey)?.subModules ?? [];
          const selectedCount = values.rows.filter((row) => row.selected).length;
          const allSelected = values.rows.length > 0 && selectedCount === values.rows.length;

          const toggleRow = (screenKey: string) =>
            void setValues(
              (cur) => ({
                ...cur,
                rows: cur.rows.map((row) =>
                  row.screenKey === screenKey
                    ? {
                        ...row,
                        selected: !row.selected,
                        footerText: !row.selected ? cur.footerText || row.footerText : row.footerText,
                      }
                    : row
                ),
              }),
              false
            );

          const toggleAll = (selected: boolean) =>
            void setValues(
              (cur) => ({
                ...cur,
                rows: cur.rows.map((row) => ({
                  ...row,
                  selected,
                  footerText: selected && !row.selected ? cur.footerText || row.footerText : row.footerText,
                })),
              }),
              false
            );

          return (
            <Form noValidate>
              <MasterSection
                icon={<SlidersHorizontal size={15} />}
                title="Screen Selection"
                hint="Choose a module and sub module, then click View to list its screens."
              >
                <div className="row g-2 g-md-3 align-items-start">
                  <div className="col-12 col-md-4">
                    <ReqLabel required htmlFor="moduleKey">
                      Module
                    </ReqLabel>
                    <Field
                      as="select"
                      id="moduleKey"
                      name="moduleKey"
                      className={`form-select${invalid('moduleKey')}`}
                      disabled={isSubmitting}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        const moduleKey = event.target.value;
                        void setValues((cur) => ({ ...cur, moduleKey, subModule: '', rows: [] }));
                        setVisible(false);
                      }}
                    >
                      <option value="">Select module</option>
                      {catalog.map((module) => (
                        <option key={module.moduleKey} value={module.moduleKey}>
                          {module.moduleName}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="moduleKey" />
                  </div>
                  <div className="col-12 col-md-4">
                    <ReqLabel required htmlFor="subModule">
                      Sub Module
                    </ReqLabel>
                    <Field
                      as="select"
                      id="subModule"
                      name="subModule"
                      className={`form-select${invalid('subModule')}`}
                      disabled={!values.moduleKey || isSubmitting}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        const subModule = event.target.value;
                        void setValues((cur) => ({ ...cur, subModule, rows: [] }));
                        setVisible(false);
                      }}
                    >
                      <option value="">{values.moduleKey ? 'Select sub module' : 'Select module first'}</option>
                      {subModules.map((item) => (
                        <option key={item.subModule} value={item.subModule}>
                          {item.subModule}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="subModule" />
                  </div>
                  <div className="col-12 col-md-4">
                    <span className="form-label branch-form-label d-none d-md-block">&nbsp;</span>
                    <button
                      type="button"
                      className="sc-btn sc-btn--primary fc-view-btn"
                      disabled={loading || isSubmitting}
                      onClick={() => void loadView(formik)}
                    >
                      <Eye size={15} />
                      {loading ? 'Loading…' : 'View Screens'}
                    </button>
                  </div>
                  <div className="col-12">
                    <ReqLabel required htmlFor="footerText">
                      Footer Text
                    </ReqLabel>
                    <Field
                      id="footerText"
                      name="footerText"
                      maxLength={FOOTER_MAX}
                      className={`form-control${invalid('footerText')}`}
                      disabled={isSubmitting}
                      placeholder="e.g. Accountant/Br.Manager/A.G.M."
                    />
                    <div className="d-flex justify-content-between">
                      <MasterFieldError name="footerText" />
                      <small className="text-muted ms-auto">
                        Separate signatories with “/” · {values.footerText.length}/{FOOTER_MAX}
                      </small>
                    </div>
                  </div>
                </div>
              </MasterSection>

              {visible ? (
                <MasterSection
                  icon={<LayoutList size={15} />}
                  title="Screens"
                  hint={
                    loading
                      ? 'Loading screens…'
                      : `${selectedCount} of ${values.rows.length} screen(s) will print the footer text above.`
                  }
                >
                  <div className="cg-table-wrap rc-lines-wrap">
                    <table className="cg-table enr-table rc-lines-table" style={{ minWidth: 0 }}>
                      <thead>
                        <tr>
                          <th className="is-center" style={{ width: 56 }}>S.No</th>
                          <th>Screen</th>
                          <th>Footer</th>
                          <th className="is-center" style={{ width: 110 }}>
                            <div className="form-check form-switch d-inline-flex align-items-center gap-2 mb-0">
                              <input
                                type="checkbox"
                                className="form-check-input m-0"
                                id="fc-select-all"
                                checked={allSelected}
                                disabled={loading || isSubmitting || values.rows.length === 0}
                                onChange={(event) => toggleAll(event.target.checked)}
                                aria-label="Apply footer to all screens"
                              />
                              <label className="form-check-label" htmlFor="fc-select-all">
                                Apply
                              </label>
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          <tr>
                            <td colSpan={4} className="cg-table-state">
                              <LoadingSpinner label="Loading screens…" size="sm" />
                            </td>
                          </tr>
                        ) : values.rows.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="cg-table-state">
                              No screens found for this sub module.
                            </td>
                          </tr>
                        ) : (
                          values.rows.map((row, index) => {
                            const footer = row.selected
                              ? values.footerText || row.footerText
                              : row.footerText;
                            return (
                              <tr key={row.screenKey} className={row.selected ? 'fc-row-on' : undefined}>
                                <td className="is-center">{index + 1}</td>
                                <td>
                                  <MasterStack title={row.screenName} sub={row.screenKey} />
                                </td>
                                <td className={`mc-col-wrap${row.selected ? '' : ' fc-footer-off'}`}>
                                  {footer || '—'}
                                </td>
                                <td className="is-center">
                                  <div className="form-check form-switch d-inline-flex mb-0">
                                    <input
                                      type="checkbox"
                                      className="form-check-input m-0"
                                      checked={row.selected}
                                      disabled={isSubmitting}
                                      onChange={() => toggleRow(row.screenKey)}
                                      aria-label={`Apply footer to ${row.screenName}`}
                                    />
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </MasterSection>
              ) : null}

              <MasterFormActions
                submitting={isSubmitting}
                status={status as string | null}
                saveLabel="Save Configuration"
                onCancel={() => {
                  if (visible && dirty && !window.confirm('Discard unsaved changes?')) return;
                  navigate(backTo);
                }}
              />
            </Form>
          );
        }}
      </Formik>
    </MasterFormShell>
  );
}
