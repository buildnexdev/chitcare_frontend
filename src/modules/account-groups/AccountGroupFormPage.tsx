import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Layers3, List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accountGroupApi,
  buildAccountGroupEntryPayload,
  emptyAccountGroupEntry,
  type AccountGroupEntryValues,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/account-groups';

type FormMode = 'create' | 'edit' | 'view';

type AccountGroupFormPageProps = {
  mode: FormMode;
  groupId?: number;
};

const buildSchema = (requireParent: boolean) =>
  Yup.object({
    groupName: Yup.string().trim().required('Account group name is required').max(150),
    parentGroupId: requireParent
      ? Yup.string().required('Group under is required')
      : Yup.string().nullable(),
    displayOrder: Yup.string()
      .trim()
      .matches(/^\d*$/, 'Account order must be a number')
      .nullable(),
  });

export default function AccountGroupFormPage({ mode, groupId }: AccountGroupFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [parentGroups, setParentGroups] = useState<AccountGroupRecord[]>([]);
  const [detail, setDetail] = useState<AccountGroupRecord | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const title =
    mode === 'view'
      ? 'View Account Group'
      : mode === 'edit'
        ? 'Edit Account Group'
        : 'Account Group Entry';

  const description =
    mode === 'edit'
      ? 'Update the account group name, parent group, and account order.'
      : mode === 'view'
        ? 'View account group details.'
        : 'Create an account group under a parent group with an optional account order.';

  const loadParents = useCallback(async () => {
    try {
      const result = await accountGroupApi.list({ page: 1, pageSize: 200 });
      setParentGroups(result.data ?? []);
    } catch {
      setParentGroups([]);
    }
  }, []);

  useEffect(() => {
    void loadParents();
  }, [loadParents]);

  useEffect(() => {
    if (!isEdit || !groupId || Number.isNaN(groupId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await accountGroupApi.get(groupId);
        if (!cancelled) setDetail(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load account group.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [groupId, isEdit]);

  const initialValues = useMemo((): AccountGroupEntryValues => {
    if (!detail) return emptyAccountGroupEntry();
    return {
      groupName: detail.groupName ?? '',
      parentGroupId: detail.parentGroupId ? String(detail.parentGroupId) : '',
      displayOrder:
        detail.displayOrder === null || detail.displayOrder === undefined
          ? ''
          : String(detail.displayOrder),
    };
  }, [detail]);

  const isRootGroup = Boolean(detail && !detail.parentGroupId);
  const schema = useMemo(() => buildSchema(mode === 'create' || !isRootGroup), [mode, isRootGroup]);

  if (loading) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading account group...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} backTo={LIST_PATH} backLabel="Back to Account Groups List" />
        <div className="alert alert-danger">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="emp-page">
      <PageHeader
        title={title}
        description={description}
        backTo={LIST_PATH}
        backLabel="Back to Account Groups List"
      />

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          setSuccessMessage(null);
          helpers.setStatus(null);
          try {
            const payload = buildAccountGroupEntryPayload(values);
            if (mode === 'edit' && groupId) {
              await accountGroupApi.update(groupId, payload);
              setSuccessMessage('Account group updated successfully.');
            } else {
              await accountGroupApi.create(payload);
              setSuccessMessage('Account group saved successfully.');
              helpers.resetForm({ values: emptyAccountGroupEntry() });
            }
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save account group.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status, resetForm, dirty }) => (
          <Form className="emp-entry-form">
            <div className="emp-entry-card">
              <div className="emp-entry-card-head">
                <span className="emp-entry-card-icon">
                  <Layers3 size={16} />
                </span>
                <div>
                  <h3 className="emp-entry-card-title">Account Groups Details</h3>
                  <p className="emp-entry-card-sub mb-0">
                    Group name, parent group, and display order
                  </p>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Group Name <span className="text-danger">*</span>
                  </label>
                  <Field
                    name="groupName"
                    className="form-control"
                    placeholder="Enter group name"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="groupName" component="div" className="text-danger small" />
                </div>
                <div className="col-md-6">
                  <label className="form-label">
                    Group Under{' '}
                    {mode === 'create' || !isRootGroup ? (
                      <span className="text-danger">*</span>
                    ) : null}
                  </label>
                  <Field
                    as="select"
                    name="parentGroupId"
                    className="form-select"
                    disabled={readOnly}
                  >
                    <option value="">
                      {isRootGroup ? '— Root / Primary Group —' : 'Select parent group'}
                    </option>
                    {parentGroups
                      .filter((item) => !groupId || item.groupId !== groupId)
                      .map((item) => (
                        <option key={item.groupId} value={item.groupId}>
                          {item.groupName}
                          {item.status === 'Inactive' ? ' (Inactive)' : ''}
                        </option>
                      ))}
                  </Field>
                  <ErrorMessage
                    name="parentGroupId"
                    component="div"
                    className="text-danger small"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Account Order</label>
                  <Field
                    name="displayOrder"
                    className="form-control"
                    placeholder="e.g. 10"
                    disabled={readOnly}
                  />
                  <ErrorMessage name="displayOrder" component="div" className="text-danger small" />
                </div>
              </div>
            </div>

            {status ? <div className="alert alert-danger py-2 mb-3">{status}</div> : null}
            {successMessage ? (
              <div className="alert alert-success py-2 mb-3">{successMessage}</div>
            ) : null}

            <div className="emp-entry-actions">
              {!readOnly ? (
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                disabled={isSubmitting}
                onClick={() => {
                  if (readOnly) {
                    navigate(LIST_PATH);
                    return;
                  }
                  if (dirty && !window.confirm('Discard unsaved changes?')) return;
                  resetForm({ values: mode === 'edit' ? initialValues : emptyAccountGroupEntry() });
                  setSuccessMessage(null);
                }}
              >
                <X size={15} />
                Cancel
              </button>
              <Link
                to={LIST_PATH}
                className="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-4"
              >
                <List size={15} />
                Go To List
              </Link>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
