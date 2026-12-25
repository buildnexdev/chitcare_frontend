/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account group form page for the account groups.
 */
import { Formik, Form, Field } from 'formik';
import { Layers3 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accountGroupApi,
  buildAccountGroupEntryPayload,
  emptyAccountGroupEntry,
  type AccountGroupEntryValues,
  type AccountGroupRecord,
} from '../../services/accountGroupService';

const LIST_PATH = '/masters/account-groups';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the AccountGroupFormPageProps type.
*/
type AccountGroupFormPageProps = {
  mode: FormMode;
  groupId?: number;
};

/*
 * This function is used to define the buildSchema type.
*/
const buildSchema = (requireParent: boolean) =>
  Yup.object({
    groupName: Yup.string()
      .trim()
      .required('Account group name is required')
      .min(2, 'Enter at least 2 characters')
      .max(150, 'Maximum 150 characters'),
    parentGroupId: requireParent
      ? Yup.string().required('Group under is required')
      : Yup.string().nullable(),
    displayOrder: Yup.string()
      .trim()
      .matches(/^\d{0,6}$/, 'Account order must be a whole number')
      .nullable(),
  });

/*
 * This function is used to define the AccountGroupFormPage type.
*/
export default function AccountGroupFormPage({ mode, groupId }: AccountGroupFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [parentGroups, setParentGroups] = useState<AccountGroupRecord[]>([]);
  const [detail, setDetail] = useState<AccountGroupRecord | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const title =
    mode === 'view'
      ? 'View Account Group'
      : mode === 'edit'
        ? 'Edit Account Group'
        : 'Account Group Entry';

  const subtitle =
    mode === 'edit'
      ? 'Update the account group name, parent group and account order.'
      : mode === 'view'
        ? 'Account group details.'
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
  const requireParent = mode === 'create' || !isRootGroup;
  const schema = useMemo(() => buildSchema(requireParent), [requireParent]);

  return (
    <MasterFormShell
      codeEntity="accountGroup"
      codeRecordId={groupId}
      uniqueCodeLabel="Account Group Code"
      uniqueCode={detail?.groupCode}
      icon={<Layers3 size={18} />}
      title={title}
      subtitle={subtitle}
      listPath={LIST_PATH}
    >
      {loading || loadError ? (
        <MasterFormState loading={loading} error={loadError} />
      ) : (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            try {
              const payload = buildAccountGroupEntryPayload(values);
              if (mode === 'edit' && groupId) {
                await accountGroupApi.update(groupId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `Account group "${values.groupName.trim()}" updated successfully.` },
                });
              } else {
                await accountGroupApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `Account group "${values.groupName.trim()}" created successfully.` },
                });
              }
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save account group.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, dirty }) => (
            <Form noValidate>
              <MasterSection icon={<Layers3 size={14} />} title="Account Group Details">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6">
                    <ReqLabel required htmlFor="groupName">
                      Group Name
                    </ReqLabel>
                    <Field
                      id="groupName"
                      name="groupName"
                      className="form-control"
                      placeholder="Enter group name"
                      maxLength={150}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="groupName" />
                  </div>
                  <div className="col-12 col-md-6">
                    <ReqLabel required={requireParent} htmlFor="parentGroupId">
                      Group Under
                    </ReqLabel>
                    <Field
                      as="select"
                      id="parentGroupId"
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
                    <MasterFieldError name="parentGroupId" />
                  </div>
                  <div className="col-12 col-md-3">
                    <ReqLabel htmlFor="displayOrder">Account Order</ReqLabel>
                    <Field
                      id="displayOrder"
                      name="displayOrder"
                      className="form-control"
                      placeholder="e.g. 10"
                      inputMode="numeric"
                      maxLength={6}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="displayOrder" />
                  </div>
                </div>
              </MasterSection>

              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status as string | null}
                onCancel={() => {
                  if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) return;
                  navigate(LIST_PATH);
                }}
              />
            </Form>
          )}
        </Formik>
      )}
    </MasterFormShell>
  );
}
