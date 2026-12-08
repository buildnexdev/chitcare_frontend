import { Formik, Form, Field, ErrorMessage } from 'formik';
import { List, Save, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { PageHeader } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  CHEQUE_MODES,
  SELF_CHIT_MODES,
  buildReceiptPayload,
  emptyMemberReceiptForm,
  memberReceiptApi,
  recordToForm,
  type GroupMemberOption,
  type MemberReceiptFormValues,
  type SelfChitTicketLine,
} from '../../services/memberReceiptService';
import '../../styles/employee-form.css';
import '../../styles/member-receipt.css';

const LIST_PATH = '/transactions/members/self-chit-receipt-entry-list';
const RECEIPT_TYPE = 'SelfChit' as const;

const money = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : Number(value).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

const num = (value: string | number) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const emptyLine = (): SelfChitTicketLine => ({
  groupId: null,
  groupMemberId: null,
  groupName: null,
  chitNo: null,
  outstanding: 0,
  adjAmount: 0,
  bankCharges: 0,
  penalty: 0,
  adjMonths: null,
});

export default function SelfChitReceiptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);

  const schema = useMemo(
    () =>
      Yup.object({
        branchId: Yup.string().required('Branch is required'),
        collectionAtBranchId: Yup.string().required('Collection At is required'),
        mode: Yup.string().required('Mode is required'),
        receiptDate: Yup.string().required('Receipt date is required'),
        receiptAmount: Yup.string()
          .required('Receipt amount is required')
          .test('gt0', 'Receipt amount must be greater than 0', (value) => num(value || '') > 0),
        groupMemberId: Yup.string().required('Group & Ticket / Subscriber is required'),
      }),
    []
  );

  const [initialValues, setInitialValues] = useState<MemberReceiptFormValues>(
    emptyMemberReceiptForm(RECEIPT_TYPE)
  );
  const [lines, setLines] = useState<SelfChitTicketLine[]>([]);
  const [initialLines, setInitialLines] = useState<SelfChitTicketLine[]>([]);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [allGroups, setAllGroups] = useState<ChitGroupListRecord[]>([]);
  const [groupMembers, setGroupMembers] = useState<GroupMemberOption[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [linesHint, setLinesHint] = useState<string | null>(null);

  const title = isEdit
    ? 'Edit Self Chit Member Receipts Entry'
    : 'Self Chit Member Receipts Entry';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, groupResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        chitGroupApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAllGroups(groupResult.data);
    } catch {
      setBranches([]);
      setAllGroups([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || receiptId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await memberReceiptApi.get(receiptId);
        if (cancelled) return;
        const form = recordToForm(record);
        form.receiptType = RECEIPT_TYPE;
        setInitialValues(form);
        const savedLines = record.selfChitLines ?? [];
        setLines(savedLines);
        setInitialLines(savedLines);
        if (form.groupId) {
          const members = await memberReceiptApi.groupMembers(Number(form.groupId));
          if (!cancelled) setGroupMembers(members.data ?? []);
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load receipt.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, receiptId]);

  const groupsForBranch = (branchId: string) =>
    branchId ? allGroups.filter((group) => group.branchId === Number(branchId)) : allGroups;

  const loadSelfChitLines = async (groupMemberId: string) => {
    if (!groupMemberId) {
      setLines([]);
      setLinesHint(null);
      return;
    }
    try {
      const result = await memberReceiptApi.selfChitTickets({
        groupMemberId: Number(groupMemberId),
      });
      const next = (result.data ?? []).map((row) => ({
        ...emptyLine(),
        ...row,
        adjAmount: Number(row.adjAmount || 0),
        bankCharges: Number(row.bankCharges || 0),
        penalty: Number(row.penalty || 0),
        adjMonths: row.adjMonths ?? null,
      }));
      setLines(next);
      setLinesHint(
        next.length
          ? result.selfChitCount
            ? `Loaded ${next.length} ticket(s) from ${result.selfChitCount} self-chit link(s).`
            : `Loaded ${next.length} ticket(s) for this subscriber (no self-chit master links).`
          : 'No tickets found for adjustment.'
      );
    } catch (err: unknown) {
      setLines([]);
      setLinesHint(getApiMessage(err, 'Unable to load self-chit tickets.'));
    }
  };

  const updateLine = (index: number, patch: Partial<SelfChitTicketLine>) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const adjTotal = lines.reduce((sum, line) => sum + num(line.adjAmount), 0);
  const bankChargesTotal = lines.reduce((sum, line) => sum + num(line.bankCharges), 0);
  const penaltyTotal = lines.reduce((sum, line) => sum + num(line.penalty), 0);

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Loading receipt…" />
        <div className="text-muted p-3"><div className="ui-inline-loader ui-inline-loader--compact" role="status" aria-label="Loading"><span className="ui-loading-spinner-ring" aria-hidden="true" /><span>Loading…</span></div></div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <PageHeader title={title} description="Unable to load" />
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-primary">
          Go To List
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page member-receipt-page">
      <PageHeader
        title={title}
        description="Transactions → Members → Self Chit Receipts Entry"
      />

      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          setSuccessMessage(null);
          const lineAdj = lines.reduce((sum, line) => sum + num(line.adjAmount), 0);
          const lineBank = lines.reduce((sum, line) => sum + num(line.bankCharges), 0);
          const linePenalty = lines.reduce((sum, line) => sum + num(line.penalty), 0);
          const receiptAmount = num(values.receiptAmount) || lineAdj;
          const payload = buildReceiptPayload(
            {
              ...values,
              receiptType: RECEIPT_TYPE,
              collectionAtBranchId: values.collectionAtBranchId || values.branchId,
              receiptAmount: String(receiptAmount),
              bankCharges: String(lineBank || num(values.bankCharges)),
              penalty: String(linePenalty || num(values.penalty)),
              totalCharges: String(lineBank + linePenalty),
              subscriptionAmount:
                values.subscriptionAmount ||
                String(Math.max(0, receiptAmount - (lineBank + linePenalty) + num(values.discount))),
            },
            { selfChitLines: lines }
          );
          try {
            if (isEdit && receiptId) {
              await memberReceiptApi.update(receiptId, payload);
              setSuccessMessage('Self Chit Member Receipts updated successfully.');
              helpers.setSubmitting(false);
              return;
            }
            await memberReceiptApi.create(payload);
            setSuccessMessage('Self Chit Member Receipts Entered successfully.');
            helpers.resetForm({ values: emptyMemberReceiptForm(RECEIPT_TYPE) });
            setLines([]);
            setGroupMembers([]);
            setLinesHint(null);
            helpers.setSubmitting(false);
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save receipt.'));
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, isSubmitting, status, resetForm, dirty }) => {
          const showCheque = CHEQUE_MODES.has(values.mode);

          const syncAmountsFromLines = (nextLines: SelfChitTicketLine[]) => {
            const totalAdj = nextLines.reduce((sum, line) => sum + num(line.adjAmount), 0);
            const totalBank = nextLines.reduce((sum, line) => sum + num(line.bankCharges), 0);
            const totalPenalty = nextLines.reduce((sum, line) => sum + num(line.penalty), 0);
            if (totalAdj > 0) {
              void setFieldValue('receiptAmount', String(totalAdj));
              void setFieldValue(
                'subscriptionAmount',
                String(Math.max(0, totalAdj - totalBank - totalPenalty + num(values.discount)))
              );
            }
            void setFieldValue('bankCharges', String(totalBank));
            void setFieldValue('penalty', String(totalPenalty));
            void setFieldValue('totalCharges', String(totalBank + totalPenalty));
          };

          return (
            <Form className="member-receipt-form">
              {status ? <div className="alert alert-danger py-2 mb-0">{status}</div> : null}
              {successMessage ? (
                <div className="alert alert-success py-2 mb-0">{successMessage}</div>
              ) : null}
              {linesHint ? <div className="alert alert-info py-2 mb-0">{linesHint}</div> : null}

              <div className="row g-3 align-items-start">
                <div className="col-12 col-xl-7">
                  <div className="member-receipt-panel">
                    <h6 className="member-receipt-panel-title">Receipts Information</h6>
                    <div className="row g-2">
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Collection At <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="collectionAtBranchId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            void setFieldValue('collectionAtBranchId', event.target.value);
                            if (!values.branchId) {
                              void setFieldValue('branchId', event.target.value);
                            }
                          }}
                        >
                          <option value="">Select</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="collectionAtBranchId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Branch <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="branchId"
                          className="form-select"
                          onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                            const branchId = event.target.value;
                            void setFieldValue('branchId', branchId);
                            if (!values.collectionAtBranchId) {
                              void setFieldValue('collectionAtBranchId', branchId);
                            }
                            void setFieldValue('groupId', '');
                            void setFieldValue('groupMemberId', '');
                            void setFieldValue('ticketNumber', '');
                            void setFieldValue('subscriberName', '');
                            setGroupMembers([]);
                            setLines([]);
                            setLinesHint(null);
                          }}
                        >
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="branchId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Mode <span className="text-danger">*</span>
                        </label>
                        <Field as="select" name="mode" className="form-select">
                          {SELF_CHIT_MODES.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage name="mode" component="div" className="text-danger small" />
                      </div>

                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Date Of Receipt <span className="text-danger">*</span>
                        </label>
                        <Field name="receiptDate" type="date" className="form-control" />
                        <ErrorMessage
                          name="receiptDate"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-12 col-sm-8 col-lg-5">
                        <label className="form-label">
                          Group <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="groupId"
                          className="form-select"
                          disabled={!values.branchId}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            const groupId = event.target.value;
                            void setFieldValue('groupId', groupId);
                            void setFieldValue('groupMemberId', '');
                            void setFieldValue('ticketNumber', '');
                            void setFieldValue('subscriberName', '');
                            setLines([]);
                            setLinesHint(null);
                            if (groupId) {
                              const group = allGroups.find((g) => String(g.groupId) === groupId);
                              void setFieldValue('chitGroupName', group?.groupName || '');
                              const result = await memberReceiptApi.groupMembers(Number(groupId));
                              setGroupMembers(result.data ?? []);
                            } else {
                              setGroupMembers([]);
                            }
                          }}
                        >
                          <option value="">Select group</option>
                          {groupsForBranch(values.branchId).map((group) => (
                            <option key={group.groupId} value={String(group.groupId)}>
                              {group.groupCode} — {group.groupName}
                            </option>
                          ))}
                        </Field>
                      </div>
                      <div className="col-6 col-sm-4 col-lg-3">
                        <label className="form-label">Tkt No.</label>
                        <Field name="ticketNumber" className="form-control" disabled />
                      </div>

                      <div className="col-6 col-sm-4 col-lg-3">
                        <label className="form-label">Receipt Series</label>
                        <Field name="receiptSeries" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-4 col-lg-3">
                        <label className="form-label">Receipt No</label>
                        <Field name="receiptNo" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-6 col-lg-3">
                        <label className="form-label">TR. No.</label>
                        <Field name="trNo" className="form-control" />
                      </div>
                      <div className="col-12 col-sm-6 col-lg-3">
                        <label className="form-label">TR Date</label>
                        <Field name="trDate" type="date" className="form-control" />
                      </div>

                      <div className="col-12">
                        <label className="form-label">
                          Subscriber <span className="text-danger">*</span>
                        </label>
                        <Field
                          as="select"
                          name="groupMemberId"
                          className="form-select"
                          disabled={!values.groupId}
                          onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                            const memberId = event.target.value;
                            void setFieldValue('groupMemberId', memberId);
                            const member = groupMembers.find(
                              (item) => String(item.groupMemberId) === memberId
                            );
                            if (member) {
                              void setFieldValue(
                                'ticketNumber',
                                member.ticketNumber || member.chitNumber || ''
                              );
                              void setFieldValue('subscriberName', member.subscriberName);
                              void setFieldValue('subscriberCode', member.memberCode || '');
                              if (member.subscriptionAmount > 0) {
                                void setFieldValue(
                                  'subscriptionAmount',
                                  String(member.subscriptionAmount)
                                );
                              }
                            }
                            await loadSelfChitLines(memberId);
                          }}
                        >
                          <option value="">Select subscriber</option>
                          {groupMembers.map((member) => (
                            <option
                              key={member.groupMemberId}
                              value={String(member.groupMemberId)}
                            >
                              {member.ticketNumber || member.chitNumber || member.memberCode} —{' '}
                              {member.subscriberName}
                            </option>
                          ))}
                        </Field>
                        <ErrorMessage
                          name="groupMemberId"
                          component="div"
                          className="text-danger small"
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label">Debit To</label>
                        <Field name="debitToLabel" className="form-control" />
                      </div>

                      <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label">
                          Receipt Amount <span className="text-danger">*</span>
                        </label>
                        <Field name="receiptAmount" className="form-control" />
                        <ErrorMessage
                          name="receiptAmount"
                          component="div"
                          className="text-danger small"
                        />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-4">
                        <label className="form-label">Subscription</label>
                        <Field name="subscriptionAmount" className="form-control" />
                      </div>
                      <div className="col-6 col-sm-3 col-lg-4">
                        <label className="form-label">Discount</label>
                        <Field
                          name="discount"
                          className="form-control"
                          onChange={(event: ChangeEvent<HTMLInputElement>) => {
                            const discount = event.target.value;
                            void setFieldValue('discount', discount);
                            void setFieldValue(
                              'subscriptionAmount',
                              String(
                                Math.max(
                                  0,
                                  num(values.receiptAmount) -
                                    num(values.bankCharges) -
                                    num(values.penalty) +
                                    num(discount)
                                )
                              )
                            );
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-xl-5">
                  {showCheque ? (
                    <div className="member-receipt-panel">
                      <h6 className="member-receipt-panel-title">
                        Cheque / DD / RTGS / NEFT Details
                      </h6>
                      <div className="row g-2">
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Number</label>
                          <Field name="chequeNumber" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Date</label>
                          <Field name="chequeDate" type="date" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Bank</label>
                          <Field name="chequeBank" className="form-control" />
                        </div>
                        <div className="col-12 col-sm-6">
                          <label className="form-label">Place</label>
                          <Field name="chequePlace" className="form-control" />
                        </div>
                        <div className="col-12 d-flex align-items-end">
                          <div className="member-receipt-checkboxes w-100">
                            <label className="form-check mb-0">
                              <Field
                                type="checkbox"
                                name="chequeNonLocal"
                                className="form-check-input"
                              />
                              <span className="form-check-label">Non Local</span>
                            </label>
                            <label className="form-check mb-0">
                              <Field
                                type="checkbox"
                                name="sameCheque"
                                className="form-check-input"
                              />
                              <span className="form-check-label">Same Cheque</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="member-receipt-panel">
                      <h6 className="member-receipt-panel-title">
                        Cheque / DD / RTGS / NEFT Details
                      </h6>
                      <p className="text-muted small mb-0">
                        Select Mode <strong>DD/Cheque</strong> or <strong>RTGS/NEFT</strong> to
                        enter instrument details.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="member-receipt-panel">
                <h6 className="member-receipt-panel-title">Self Chit Tickets Adjustment</h6>
                <div className="member-receipt-table-wrap self-chit-lines-table">
                  <table className="table table-sm table-bordered mb-0">
                    <thead className="table-primary">
                      <tr>
                        <th>GroupName</th>
                        <th>Chit No</th>
                        <th className="text-end">OutStanding</th>
                        <th className="text-end">Adj Amt</th>
                        <th className="text-end">BankCharges</th>
                        <th className="text-end">Penalty</th>
                        <th>Adj Months</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center text-muted">
                            Select subscriber to load self-chit tickets
                          </td>
                        </tr>
                      ) : (
                        lines.map((line, index) => (
                          <tr key={`${line.groupMemberId ?? 'x'}-${index}`}>
                            <td>{line.groupName || '—'}</td>
                            <td>{line.chitNo || '—'}</td>
                            <td className="text-end">{money(line.outstanding)}</td>
                            <td>
                              <input
                                className="form-control form-control-sm text-end"
                                value={line.adjAmount}
                                onChange={(event) => {
                                  const next = lines.map((item, i) =>
                                    i === index
                                      ? { ...item, adjAmount: num(event.target.value) }
                                      : item
                                  );
                                  setLines(next);
                                  syncAmountsFromLines(next);
                                }}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control form-control-sm text-end"
                                value={line.bankCharges}
                                onChange={(event) => {
                                  const next = lines.map((item, i) =>
                                    i === index
                                      ? { ...item, bankCharges: num(event.target.value) }
                                      : item
                                  );
                                  setLines(next);
                                  syncAmountsFromLines(next);
                                }}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control form-control-sm text-end"
                                value={line.penalty}
                                onChange={(event) => {
                                  const next = lines.map((item, i) =>
                                    i === index
                                      ? { ...item, penalty: num(event.target.value) }
                                      : item
                                  );
                                  setLines(next);
                                  syncAmountsFromLines(next);
                                }}
                              />
                            </td>
                            <td>
                              <input
                                className="form-control form-control-sm"
                                value={line.adjMonths ?? ''}
                                onChange={(event) =>
                                  updateLine(index, {
                                    adjMonths: event.target.value || null,
                                  })
                                }
                              />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="member-receipt-totals">
                  <span>
                    Adj Amt Total: <strong>{money(adjTotal)}</strong>
                  </span>
                  <span>
                    Bank Charges: <strong>{money(bankChargesTotal)}</strong>
                  </span>
                  <span>
                    Penalty: <strong>{money(penaltyTotal)}</strong>
                  </span>
                </div>
              </div>

              <div className="member-receipt-actions">
                <button
                  type="submit"
                  className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Saving…' : 'Save'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary d-inline-flex align-items-center gap-2 px-4"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (dirty && !window.confirm('Discard unsaved changes?')) return;
                    resetForm({
                      values: isEdit ? initialValues : emptyMemberReceiptForm(RECEIPT_TYPE),
                    });
                    setSuccessMessage(null);
                    setLinesHint(null);
                    if (!isEdit) {
                      setLines([]);
                      setGroupMembers([]);
                    } else {
                      setLines(initialLines);
                    }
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
                {isEdit ? (
                  <button
                    type="button"
                    className="btn btn-link"
                    onClick={() => navigate(LIST_PATH)}
                  >
                    Back to list
                  </button>
                ) : null}
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
