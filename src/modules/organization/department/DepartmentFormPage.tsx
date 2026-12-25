/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description Department entry in the standard master entry layout.
 */
import { Field, Form, Formik } from 'formik';
import { Network } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../../components/layout/EntryUniqueCode';
import { printTransactionSlip } from '../../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../../components/transactions/txnSaveMode';
import { getApiMessage } from '../../../services/apiEnvelope';
import { branchApi, type BranchManager, type BranchRecord } from '../../../services/branchService';
import {
  departmentApi,
  emptyDepartmentForm,
  type DepartmentFormValues,
} from '../../../services/departmentService';
import '../../../styles/chit-group-entry.css';
import '../../../styles/chit-group-list.css';
import '../../../styles/enrollment-list.css';
import '../../../styles/legal-entry.css';
import '../../../styles/master-crud.css';
import '../../../styles/member-receipt.css';
import '../../../styles/receipt-entry.css';
import { EntryError, EntryRow } from '../../suiteFileMasters/legalEntry';
import { SuitFileEntryState } from '../../suiteFileMasters/suitFileEntry';

const LIST_PATH = '/organization/department-management';

export default function DepartmentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const departmentId = id ? Number(id) : null;
  const isEdit = departmentId !== null && !Number.isNaN(departmentId);
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const [initialValues, setInitialValues] = useState<DepartmentFormValues>(emptyDepartmentForm());
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      Yup.object({
        departmentCode: Yup.string().trim().required('Department code is required').max(30),
        departmentName: Yup.string().trim().required('Department name is required').max(100),
        shortName: Yup.string().trim().max(30),
        branchId: Yup.string().required('Branch is required'),
        departmentHeadId: Yup.string(),
        description: Yup.string().trim(),
        status: Yup.string().oneOf(['Active', 'Inactive']).required(),
      }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const [branchResult, managerResult] = await Promise.all([
          branchApi.list({ page: 1, pageSize: 100 }),
          branchApi.managers(),
        ]);
        if (cancelled) return;
        const nextBranches = branchResult.data ?? [];
        setBranches(nextBranches);
        setManagers(managerResult.data ?? []);

        if (isEdit && departmentId) {
          const record = await departmentApi.get(departmentId);
          if (cancelled) return;
          setInitialValues({
            departmentCode: record.departmentCode ?? '',
            departmentName: record.departmentName ?? '',
            shortName: record.shortName ?? '',
            branchId: record.branchId ? String(record.branchId) : '',
            departmentHeadId: record.departmentHeadId ? String(record.departmentHeadId) : '',
            description: record.description ?? '',
            status: record.status ?? 'Active',
          });
          return;
        }

        const { code } = await departmentApi.nextCode();
        if (cancelled) return;
        setInitialValues({
          ...emptyDepartmentForm(),
          departmentCode: code ?? '',
          branchId: nextBranches.length === 1 ? String(nextBranches[0].branchID) : '',
        });
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load department.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [departmentId, isEdit]);

  if (loading || loadError) {
    return <SuitFileEntryState loading={loading} error={loadError} label="Loading department…" />;
  }

  const title = isEdit ? 'Edit Department' : 'Department Entry';

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          helpers.setStatus(null);
          const mode = saveMode.take();
          const payload = {
            departmentCode: values.departmentCode.trim().toUpperCase(),
            departmentName: values.departmentName.trim(),
            shortName: values.shortName.trim() || null,
            branchId: Number(values.branchId),
            departmentHeadId: values.departmentHeadId ? Number(values.departmentHeadId) : null,
            description: values.description.trim() || null,
            status: values.status,
          };
          try {
            if (isEdit && departmentId) {
              await departmentApi.update(departmentId, payload);
              await finishTxnSave({
                mode,
                isEdit: true,
                flash: 'Department updated successfully.',
                listPath: LIST_PATH,
                navigate,
                print: () => printEntry.current(),
              });
              return;
            }
            await departmentApi.create(payload);
            const next = await departmentApi.nextCode().catch(() => ({ code: '' }));
            await finishTxnSave({
              mode,
              isEdit: false,
              flash: 'Department saved successfully.',
              listPath: LIST_PATH,
              navigate,
              print: () => printEntry.current(),
              resetForNew: () =>
                helpers.resetForm({
                  values: {
                    ...emptyDepartmentForm(),
                    departmentCode: next.code ?? '',
                    branchId: branches.length === 1 ? String(branches[0].branchID) : '',
                  },
                }),
            });
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save department.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, isSubmitting, status, submitForm }) => {
          const branchName = branches.find((item) => String(item.branchID) === values.branchId)?.branchName ?? '';
          const headName =
            managers.find((item) => String(item.userID) === values.departmentHeadId)?.fullName ?? '';
          printEntry.current = () =>
            printTransactionSlip(title, [
              ['Department Code', values.departmentCode],
              ['Department Name', values.departmentName],
              ['Short Name', values.shortName],
              ['Branch', branchName],
              ['Department Head', headName],
              ['Status', values.status],
              ['Description', values.description],
            ]);

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Network size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  label="Department Code"
                  value={values.departmentCode}
                  recordId={departmentId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <Network size={15} aria-hidden="true" />
                  Department Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Department Code" required>
                      <Field name="departmentCode" maxLength={30} placeholder="DEP-001" />
                      <EntryError name="departmentCode" />
                    </EntryRow>
                    <EntryRow label="Department Name" required>
                      <Field name="departmentName" maxLength={100} placeholder="e.g. Accounts" />
                      <EntryError name="departmentName" />
                    </EntryRow>
                    <EntryRow label="Short Name">
                      <Field name="shortName" maxLength={30} placeholder="e.g. ACC" />
                      <EntryError name="shortName" />
                    </EntryRow>
                    <EntryRow label="Description">
                      <Field as="textarea" name="description" rows={3} placeholder="Optional" />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Branch" required>
                      <Field as="select" name="branchId">
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <EntryError name="branchId" />
                    </EntryRow>
                    <EntryRow label="Department Head">
                      <Field as="select" name="departmentHeadId">
                        <option value="">Not assigned</option>
                        {managers.map((manager) => (
                          <option key={manager.userID} value={String(manager.userID)}>
                            {manager.fullName}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                    <EntryRow label="Status" required>
                      <Field as="select" name="status">
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </Field>
                      <EntryError name="status" />
                    </EntryRow>
                  </div>
                </div>
              </section>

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
