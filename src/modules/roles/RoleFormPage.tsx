/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the role form page for the roles.
 */
import { Field, Form, Formik } from 'formik';
import { Shield } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { printTransactionSlip } from '../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { getApiMessage } from '../../services/apiEnvelope';
import { emptyRoleForm, roleApi, type RoleFormValues } from '../../services/roleService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { SuitFileEntryState } from '../suiteFileMasters/suitFileEntry';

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
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<RoleFormValues>(emptyRoleForm());
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [existingCode, setExistingCode] = useState('');
  const uniqueCode = useEntryUniqueCode(isEdit ? undefined : 'role', existingCode);

  const schema = useMemo(
    () =>
      Yup.object({
        roleName: Yup.string().trim().required('Role is required').max(150),
        description: Yup.string().trim().required('Description is required'),
      }),
    []
  );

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

  if (loading || loadError) {
    return <SuitFileEntryState loading={loading} error={loadError} label="Loading role…" />;
  }

  const title = isEdit ? 'Edit Role' : 'New Role';

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          helpers.setStatus(null);
          const mode = saveMode.take();
          const roleCode = isEdit
            ? existingCode || slugCode(values.roleName)
            : uniqueCode.code || slugCode(values.roleName);
          const payload = {
            roleCode,
            roleName: values.roleName.trim(),
            description: values.description.trim(),
            isActive: isEdit ? values.isActive : true,
          };
          try {
            if (isEdit && roleId) {
              await roleApi.update(roleId, payload);
              await finishTxnSave({
                mode,
                isEdit: true,
                flash: 'Role updated successfully.',
                listPath: LIST_PATH,
                navigate,
                print: () => printEntry.current(),
              });
              return;
            }
            await roleApi.create(payload);
            await finishTxnSave({
              mode,
              isEdit: false,
              flash: 'Role saved successfully.',
              listPath: LIST_PATH,
              navigate,
              print: () => printEntry.current(),
              resetForNew: () => {
                helpers.resetForm({ values: emptyRoleForm() });
              },
            });
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save role.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, isSubmitting, status, submitForm }) => {
          const roleCode = isEdit
            ? existingCode
            : uniqueCode.code || (values.roleName.trim() ? slugCode(values.roleName) : '');
          printEntry.current = () =>
            printTransactionSlip(title, [
              ['Role Name', values.roleName],
              ['Role Code', roleCode],
              ['Description', values.description],
              ['Status', values.isActive ? 'Active' : 'Inactive'],
            ]);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Shield size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity="role"
                  label="Role Code"
                  value={isEdit ? existingCode : uniqueCode.code}
                  recordId={roleId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Shield size={15} aria-hidden="true" />
                      Role Details
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Role Name" required>
                        <Field name="roleName" maxLength={150} placeholder="e.g. Branch Manager" />
                        <EntryError name="roleName" />
                      </EntryRow>
                      <EntryRow label="Role Code">
                        <input value={roleCode} placeholder="Generated from the name" readOnly disabled />
                      </EntryRow>
                      <EntryRow label="Description" required>
                        <Field
                          as="textarea"
                          name="description"
                          rows={4}
                          placeholder="What this role is responsible for"
                        />
                        <EntryError name="description" />
                      </EntryRow>
                    </div>
                  </section>
                </div>
              </div>

              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update' : 'Save'}
                listPath={LIST_PATH}
                onPrint={() => printEntry.current()}
                isEdit={isEdit}
                saveMode={saveMode}
                submitForm={submitForm}
              />
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
