/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the role form page for the roles.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { ListChecks, Save, Shield, ShieldPlus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { emptyRoleForm, roleApi, type RoleFormValues } from '../../services/roleService';
import { ReportCard } from '../reports/enrollments/reportShared';
import '../../styles/employee-list.css';
import '../../styles/security.css';

const LIST_PATH = '/user-access/role-management';

/*
 * This function is used to define the slugCode type.
*/
const slugCode = (name: string) =>
  name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'ROLE';

/*
 * This function is used to define the RoleFormPage type.
*/
export default function RoleFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const roleId = id ? Number(id) : null;
  const isEdit = roleId !== null && !Number.isNaN(roleId);
  const submitModeRef = useRef<'save' | 'add-new'>('save');

  const schema = useMemo(
    () =>
      Yup.object({
        roleName: Yup.string().trim().required('Role is required').max(150),
        description: Yup.string().trim().required('Description is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<RoleFormValues>(emptyRoleForm());
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [existingCode, setExistingCode] = useState('');

  useEffect(() => {
    if (!isEdit || roleId === null) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const result = await roleApi.list({ page: 1, pageSize: 500 });
        const record = result.data.find((row) => row.roleID === roleId);
        if (!record) throw new Error('Role not found.');
        if (!cancelled) {
          setExistingCode(record.roleCode);
          setInitialValues({
            roleCode: record.roleCode,
            roleName: record.roleName,
            description: record.description ?? '',
            isActive: record.isActive,
          });
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load role.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, roleId]);

  const title = isEdit ? 'Edit Role' : 'New Role';
  const description = isEdit
    ? 'Update the role name and description. The role code stays the same.'
    : 'Create a role, then assign its page permissions from Role Permission Entry.';

  const header = (
    <PageHeader
      title={title}
      description={description}
      icon={isEdit ? Shield : ShieldPlus}
      actions={
        <Link to={LIST_PATH} className="btn btn-light rpt-btn">
          <ListChecks size={15} />
          Roles List
        </Link>
      }
    />
  );

  if (loading || loadError) {
    return (
      <div className="emp-list-page">
        {header}
        <ReportCard title="Role Details" icon={Shield}>
          {loadError ? (
            <div className="alert alert-danger py-2 mb-0">{loadError}</div>
          ) : (
            <div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading">
              <span className="ui-loading-spinner-ring" aria-hidden="true" />
              <span>Loading…</span>
            </div>
          )}
        </ReportCard>
      </div>
    );
  }

  return (
    <div className="emp-list-page">
      {header}

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          const roleCode = isEdit ? existingCode || slugCode(values.roleName) : slugCode(values.roleName);
          const payload = {
            roleCode,
            roleName: values.roleName.trim(),
            description: values.description.trim(),
            isActive: isEdit ? values.isActive : true,
          };
          try {
            if (isEdit && roleId) {
              await roleApi.update(roleId, payload);
              showNotification('Role updated', 'Role details saved successfully.', 'success');
              helpers.setSubmitting(false);
              navigate(LIST_PATH);
              return;
            }
            await roleApi.create(payload);
            showNotification('Role saved', 'New role created successfully.', 'success');
            if (submitModeRef.current === 'add-new') {
              helpers.resetForm({ values: emptyRoleForm() });
            } else {
              navigate(LIST_PATH);
            }
            submitModeRef.current = 'save';
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            const message = getApiMessage(err, 'Unable to save role.');
            helpers.setStatus(message);
            showNotification('Save failed', message, 'danger');
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, values, submitForm, setStatus }) => (
          <Form className="sec-form">
            <ReportCard
              title="Role Details"
              subtitle="Fields marked * are required."
              icon={Shield}
            >
              {typeof status === 'string' && status ? (
                <div className="alert alert-danger py-2">{status}</div>
              ) : null}

              <div className="row g-3">
                <div className="col-md-7">
                  <label className="form-label" htmlFor="roleName">
                    <span className="text-danger">*</span> Role Name
                  </label>
                  <Field id="roleName" name="roleName" className="form-control" placeholder="e.g. Branch Manager" />
                  <ErrorMessage name="roleName" component="div" className="text-danger small mt-1" />
                </div>
                <div className="col-md-5">
                  <label className="form-label" htmlFor="roleCode">
                    Role Code
                  </label>
                  <input
                    id="roleCode"
                    className="form-control sec-code"
                    value={isEdit ? existingCode : values.roleName.trim() ? slugCode(values.roleName) : ''}
                    placeholder="Generated from the name"
                    readOnly
                    disabled
                  />
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="description">
                    <span className="text-danger">*</span> Description
                  </label>
                  <Field
                    id="description"
                    as="textarea"
                    name="description"
                    className="form-control"
                    rows={5}
                    placeholder="What this role is responsible for…"
                  />
                  <ErrorMessage name="description" component="div" className="text-danger small mt-1" />
                </div>
              </div>

              <div className="sec-form-actions">
                <button
                  type="button"
                  className="btn btn-light rpt-btn"
                  onClick={() => navigate(LIST_PATH)}
                >
                  <X size={15} />
                  Cancel
                </button>
                {!isEdit ? (
                  <button
                    type="button"
                    className="btn btn-outline-primary rpt-btn"
                    disabled={isSubmitting}
                    onClick={() => {
                      submitModeRef.current = 'add-new';
                      setStatus(undefined);
                      void submitForm();
                    }}
                  >
                    <Save size={15} />
                    Save &amp; Add New
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-primary rpt-btn rpt-btn--primary"
                  disabled={isSubmitting}
                  onClick={() => {
                    submitModeRef.current = 'save';
                    setStatus(undefined);
                    void submitForm();
                  }}
                >
                  {isSubmitting ? (
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                  ) : (
                    <Save size={15} />
                  )}
                  {isEdit ? 'Update' : 'Save'}
                </button>
              </div>
            </ReportCard>
          </Form>
        )}
      </Formik>
    </div>
  );
}
