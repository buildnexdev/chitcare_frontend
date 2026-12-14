/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the accounts posting page for the settings accounts posting.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { CalendarCheck, CheckCircle2, Gavel, Info, Send, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { ConfirmDialog, notifyError, notifySuccess } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import { accountsPostingApi } from '../../../services/accountsPostingService';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import { resolveBackNavigation } from '../../../utils/backNavigation';
import './accountsPosting.css';

const PAGE_PATH = '/settings/accounts-posting';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/*
 * This function is used to define the PostingType type.
*/
type PostingType = 'Auction' | 'PettyCash';

/*
 * This function is used to define the PanelValues type.
*/
type PanelValues = {
  branchId: string;
  month: string;
  year: string;
};

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;
const years = Array.from({ length: 6 }, (_, index) => String(currentYear - 5 + index));

/*
 * This function is used to define the emptyPanel type.
*/
const emptyPanel = (): PanelValues => ({
  branchId: '',
  month: String(currentMonth),
  year: String(currentYear),
});

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  month: Yup.string()
    .required('Month is required')
    .test('month-range', 'Select a valid month', (value) => {
      const month = Number(value ?? '');
      return Number.isInteger(month) && month >= 1 && month <= 12;
    }),
  year: Yup.string()
    .required('Year is required')
    .test('not-future', 'Cannot post accounts for a future month', function (value) {
      const year = Number(value ?? '');
      const month = Number(this.parent?.month ?? '');
      if (!year || !month) return true;
      return year < currentYear || (year === currentYear && month <= currentMonth);
    }),
});

const PANEL_META: Record<
  PostingType,
  { title: string; label: string; icon: ReactNode; hint: string }
> = {
  Auction: {
    title: 'Monthly Accounts Posting (Auctions)',
    label: 'Auction',
    icon: <Gavel size={15} />,
    hint: 'Posts the auction transactions of the selected branch and month to the accounts ledger.',
  },
  PettyCash: {
    title: 'Monthly Accounts Posting (Petty Cash)',
    label: 'Petty cash',
    icon: <Wallet size={15} />,
    hint: 'Posts the petty cash transactions of the selected branch and month to the accounts ledger.',
  },
};

/*
 * This function is used to define the LastPosting type.
*/
type LastPosting = { branch: string; period: string; at: string };

/*
 * This function is used to define the PostingPanel type.
*/
function PostingPanel({
  postingType,
  branches,
}: {
  postingType: PostingType;
  branches: BranchRecord[];
}) {
  const meta = PANEL_META[postingType];
  const [confirm, setConfirm] = useState<{
    values: PanelValues;
    helpers: FormikHelpers<PanelValues>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastPosting, setLastPosting] = useState<LastPosting | null>(null);

  const branchName = (branchId: string) =>
    branches.find((branch) => String(branch.branchID) === branchId)?.branchName ?? `Branch #${branchId}`;
  const periodLabel = (values: PanelValues) => `${MONTHS[Number(values.month) - 1]} ${values.year}`;

  const runPosting = async () => {
    if (!confirm) return;
    const { values, helpers } = confirm;
    setBusy(true);
    helpers.setStatus(null);
    try {
      await accountsPostingApi.monthlyPost({
        branchId: Number(values.branchId),
        month: Number(values.month),
        year: Number(values.year),
        postingType,
      });
      setLastPosting({
        branch: branchName(values.branchId),
        period: periodLabel(values),
        at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      });
      notifySuccess(`${meta.label} posting completed successfully.`);
    } catch (err: unknown) {
      const message = getApiMessage(err, 'Unable to post monthly accounts.');
      helpers.setStatus(message);
      notifyError('Posting failed', message);
    } finally {
      setBusy(false);
      setConfirm(null);
      helpers.setSubmitting(false);
    }
  };

  return (
    <Formik
      initialValues={emptyPanel()}
      validationSchema={schema}
      onSubmit={(values, helpers) => {
        setLastPosting(null);
        setConfirm({ values, helpers });
      }}
    >
      {({ errors, touched, isSubmitting, status }) => {
        const invalid = (name: keyof PanelValues) =>
          touched[name] && errors[name] ? ' is-invalid' : '';
        return (
          <Form noValidate>
            <MasterSection icon={meta.icon} title={meta.title} hint={meta.hint}>
              <div className="row g-2 g-md-3 align-items-start">
                <div className="col-12 col-md-5">
                  <ReqLabel required htmlFor={`${postingType}-branchId`}>
                    Branch
                  </ReqLabel>
                  <Field
                    as="select"
                    id={`${postingType}-branchId`}
                    name="branchId"
                    className={`form-select${invalid('branchId')}`}
                    disabled={isSubmitting}
                  >
                    <option value="">Select branch</option>
                    {branches.map((branch) => (
                      <option key={branch.branchID} value={String(branch.branchID)}>
                        {branch.branchName}
                      </option>
                    ))}
                  </Field>
                  <MasterFieldError name="branchId" />
                </div>
                <div className="col-6 col-md-3">
                  <ReqLabel required htmlFor={`${postingType}-month`}>
                    Month
                  </ReqLabel>
                  <Field
                    as="select"
                    id={`${postingType}-month`}
                    name="month"
                    className={`form-select${invalid('month')}`}
                    disabled={isSubmitting}
                  >
                    {MONTHS.map((label, index) => (
                      <option key={label} value={String(index + 1)}>
                        {label}
                      </option>
                    ))}
                  </Field>
                  <MasterFieldError name="month" />
                </div>
                <div className="col-6 col-md-2">
                  <ReqLabel required htmlFor={`${postingType}-year`}>
                    Year
                  </ReqLabel>
                  <Field
                    as="select"
                    id={`${postingType}-year`}
                    name="year"
                    className={`form-select${invalid('year')}`}
                    disabled={isSubmitting}
                  >
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </Field>
                  <MasterFieldError name="year" />
                </div>
                <div className="col-12 col-md-2">
                  <span className="form-label branch-form-label d-none d-md-block">&nbsp;</span>
                  <button
                    type="submit"
                    className="sc-btn sc-btn--success ap-post-btn"
                    disabled={isSubmitting}
                  >
                    <Send size={15} />
                    {busy ? 'Posting…' : 'Post'}
                  </button>
                </div>
              </div>

              {status ? (
                <div className="alert alert-danger py-2 px-3 mt-3 mb-0 small">{status}</div>
              ) : lastPosting ? (
                <div
                  className="alert alert-success py-2 px-3 mt-3 mb-0 small d-flex align-items-center gap-2"
                  role="status"
                >
                  <CheckCircle2 size={15} />
                  <span>
                    {meta.label} accounts for <strong>{lastPosting.branch}</strong> —{' '}
                    <strong>{lastPosting.period}</strong> posted at {lastPosting.at}.
                  </span>
                </div>
              ) : null}
            </MasterSection>

            <ConfirmDialog
              open={Boolean(confirm)}
              title={`Post ${meta.label} Accounts`}
              message={
                confirm
                  ? `Post ${meta.label.toLowerCase()} accounts of ${branchName(confirm.values.branchId)} for ${periodLabel(confirm.values)}?`
                  : ''
              }
              confirmLabel="Post"
              busy={busy}
              onCancel={() => {
                if (busy || !confirm) return;
                confirm.helpers.setSubmitting(false);
                setConfirm(null);
              }}
              onConfirm={() => void runPosting()}
            />
          </Form>
        );
      }}
    </Formik>
  );
}

/*
 * This function is used to define the AccountsPostingPage type.
*/
export default function AccountsPostingPage() {
  const navigate = useNavigate();
  const nav = resolveBackNavigation(PAGE_PATH);
  const [branches, setBranches] = useState<BranchRecord[]>([]);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data))
      .catch(() => setBranches([]));
  }, []);

  const backTo = useMemo(() => nav?.backTo || '/', [nav?.backTo]);

  return (
    <MasterFormShell
      icon={<CalendarCheck size={18} />}
      title="Accounts Posting"
      subtitle="Utilities → Accounts Posting"
      listPath={backTo}
      listLabel={nav ? `Back to ${nav.backLabel}` : 'Back'}
    >
      <PostingPanel postingType="Auction" branches={branches} />
      <PostingPanel postingType="PettyCash" branches={branches} />

      <MasterSection icon={<Info size={15} />} title="Before you post">
        <ul className="ap-info-list">
          <li>Each posting is recorded against the selected branch, month and year.</li>
          <li>Future months cannot be posted. Post a month only once all its entries are complete.</li>
        </ul>
      </MasterSection>

      <MasterFormActions readOnly onCancel={() => navigate(backTo)} />
    </MasterFormShell>
  );
}
