import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Save, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader, showNotification } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { emptyRoleForm, roleApi, type RoleFormValues } from '../../services/roleService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/user-access/role-management';

const slugCode = (name: string) =>
  name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'ROLE';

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

  if (loading) {
    return (
      <div className="emp-page">
        <PageHeader title="New Role Entry" description="Loading…" />
        <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title="New Role Entry" description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title={isEdit ? 'Edit Role Entry' : 'New Role Entry'}
        description="Security → Roles → Roles Entry"
      />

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
            isActive: true,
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
        {({ isSubmitting, status, resetForm, submitForm, setStatus }) => (
          <Form className="member-receipt-form">
            {typeof status === 'string' && status && status !== 'add-new' ? (
              <div className="alert alert-danger py-2 mb-0">{status}</div>
            ) : null}

            <div className="member-receipt-panel mb-3" style={{ maxWidth: 720, margin: '0 auto' }}>
              <h6 className="member-receipt-panel-title text-danger text-uppercase">Role Details</h6>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Role
                  </label>
                  <Field name="roleName" className="form-control" />
                  <ErrorMessage name="roleName" component="div" className="text-danger small" />
                </div>
                <div className="col-12">
                  <label className="form-label small mb-1">
                    <span className="text-danger">*</span> Description
                  </label>
                  <Field as="textarea" name="description" className="form-control" rows={5} />
                  <ErrorMessage name="description" component="div" className="text-danger small" />
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 justify-content-center">
              <button
                type="button"
                className="btn btn-primary d-inline-flex align-items-center gap-2"
                disabled={isSubmitting}
                onClick={() => {
                  submitModeRef.current = 'save';
                  setStatus(undefined);
                  void submitForm();
                }}
              >
                <Save size={15} />
                Save
              </button>
              {!isEdit ? (
                <button
                  type="button"
                  className="btn btn-success d-inline-flex align-items-center gap-2"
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
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
                onClick={() => {
                  resetForm({ values: emptyRoleForm() });
                  navigate(LIST_PATH);
                }}
              >
                <X size={15} />
                Cancel
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
