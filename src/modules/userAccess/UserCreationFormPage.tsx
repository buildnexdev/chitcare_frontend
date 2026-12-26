/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 25/12/2026
 * @description User creation entry saved against tblUser.
**/
import { Field, Form, Formik } from 'formik';
import { Eye, EyeOff, Fingerprint, Image as ImageIcon, KeyRound, PenLine, Upload, UserRound } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import { getApiMessage } from '../../services/apiEnvelope';
import { accessUserApi } from '../../services/accessUserService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/security.css';
import { EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { SuitFileEntryState } from '../suiteFileMasters/suitFileEntry';

/**
 * @description List path
 */
const LIST_PATH = '/user-access/user-creation';

/**
 * @description User creation values type
 */
type UserCreationValues = {
  phoneNumber: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  branchId: string;
  roleId: string;
  imageData: string;
  imagePath: string;
  imageName: string;
  signatureData: string;
  signaturePath: string;
  signatureName: string;
  fingerprintAuth: string;
};

/**
 * @description Empty values
 */
const emptyValues = (): UserCreationValues => ({
  phoneNumber: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  branchId: '',
  roleId: '',
  imageData: '',
  imagePath: '',
  imageName: '',
  signatureData: '',
  signaturePath: '',
  signatureName: '',
  fingerprintAuth: '0',
});

/**
 * @description Media source
 */
const mediaSrc = (data: string, filePath: string) => {
  if (data) return data;
  if (!filePath) return '';
  if (/^https?:\/\//i.test(filePath) || filePath.startsWith('data:')) return filePath;
  const apiBase = String(import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(/\/$/, '');
  const origin = apiBase.replace(/\/api$/i, '');
  return `${origin}${filePath.startsWith('/') ? filePath : `/${filePath}`}`;
};

/**
 * @description File label
 */
const fileLabel = (name: string, filePath: string, fallback: string) =>
  name || filePath.split('/').pop() || fallback;

/**
 * @description Read file
 */
const readFile = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Unable to read the selected file.'));
    reader.readAsDataURL(file);
});

/**
 * @description Media upload
 */
function MediaUpload({
  label,
  kind,
  src,
  fileName,
  onPick,
  onPreview,
}: {
  label: string;
  kind: 'photo' | 'signature';
  src: string;
  fileName: string;
  onPick: (event: ChangeEvent<HTMLInputElement>) => void;
  onPreview: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const Placeholder = kind === 'photo' ? ImageIcon : PenLine;

  return (
    <div className="gr-media">
      <div className={`gr-media-box is-${kind}`}>
        <button
          type="button"
          className="gr-media-thumb"
          disabled={!src}
          title={src ? `Preview ${label.toLowerCase()}` : `No ${label.toLowerCase()} uploaded`}
          onClick={() => src && onPreview()}
        >
          {src ? <img src={src} alt={label} /> : <Placeholder size={20} />}
          {src ? (
            <span className="gr-media-zoom" aria-hidden="true">
              <Eye size={14} />
            </span>
          ) : null}
        </button>
        <div className="gr-media-meta">
          <span className="gr-media-name" title={fileName || undefined}>
            {src ? fileName || `${label} attached` : `No ${label.toLowerCase()}`}
          </span>
          <div className="gr-media-actions">
            <button type="button" className="gr-media-btn" onClick={() => inputRef.current?.click()}>
              <Upload size={12} />
              {src ? 'Change' : 'Upload'}
            </button>
            {src ? (
              <button
                type="button"
                className="gr-media-btn"
                onClick={onPreview}
              >
                <Eye size={12} />
                Preview
              </button>
            ) : null}
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={onPick}
        />
      </div>
    </div>
  );
}

/**
 * @description Password field
 */
function PasswordField({
  name,
  placeholder,
  visible,
  onToggle,
}: {
  name: string;
  placeholder: string;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="uc-password">
      <Field name={name} type={visible ? 'text' : 'password'} placeholder={placeholder} autoComplete="new-password" />
      <button type="button" className="uc-password-toggle" onClick={onToggle} aria-label={visible ? 'Hide password' : 'Show password'}>
        {visible ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
    </div>
  );
}

/**
 * @description User creation form page
 */
export default function UserCreationFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const userId = id ? Number(id) : null;
  const isEdit = userId !== null && !Number.isNaN(userId);
  const saveMode = useTxnSaveMode();

  const [initialValues, setInitialValues] = useState<UserCreationValues>(emptyValues());
  const [branches, setBranches] = useState<Array<{ branchId: number; branchName: string }>>([]);
  const [roles, setRoles] = useState<Array<{ roleId: number; roleName: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [preview, setPreview] = useState<{ title: string; src: string } | null>(null);

  const schema = useMemo(
    () =>
      Yup.object({
        phoneNumber: Yup.string()
          .trim()
          .required('Phone number is required')
          .matches(/^[0-9]{10}$/, 'Enter a 10 digit phone number'),
        username: Yup.string().trim().required('Username is required').max(100),
        email: Yup.string().trim().email('Enter a valid mail ID').required('Mail ID is required'),
        password: isEdit
          ? Yup.string().trim().min(6, 'Min 6 characters')
          : Yup.string().trim().min(6, 'Min 6 characters').required('Password is required'),
        confirmPassword: isEdit
          ? Yup.string().when('password', {
              is: (value: string) => Boolean(value),
              then: (rule) =>
                rule.required('Confirm password is required').oneOf([Yup.ref('password')], 'Passwords must match'),
              otherwise: (rule) => rule.nullable(),
            })
          : Yup.string()
              .required('Confirm password is required')
              .oneOf([Yup.ref('password')], 'Passwords must match'),
        branchId: Yup.string().required('Branch is required'),
        roleId: Yup.string().required('Role is required'),
        fingerprintAuth: Yup.string().oneOf(['0', '1']).required(),
      }),
    [isEdit]
  );

  /**
   * @description Effect
   */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const lookups = await accessUserApi.lookups();
        if (cancelled) return;
        const nextBranches = [...(lookups.branches ?? [])];
        setRoles(lookups.roles ?? []);
        if (isEdit && userId) {
          const user = await accessUserApi.get(userId);
          if (cancelled) return;
          if (
            user.defaultBranchId &&
            !nextBranches.some((branch) => branch.branchId === user.defaultBranchId)
          ) {
            nextBranches.push({
              branchId: user.defaultBranchId,
              branchCode: '',
              branchName: user.defaultBranchName || `Branch ${user.defaultBranchId}`,
            });
          }
          setBranches(nextBranches);
          setInitialValues({
            phoneNumber: user.mobileNumber ?? '',
            username: user.username ?? '',
            email: user.email ?? '',
            password: '',
            confirmPassword: '',
            branchId: user.defaultBranchId ? String(user.defaultBranchId) : '',
            roleId: user.roleId ? String(user.roleId) : '',
            imageData: '',
            imagePath: user.imagePath ?? '',
            imageName: '',
            signatureData: '',
            signaturePath: user.signaturePath ?? '',
            signatureName: '',
            fingerprintAuth: user.fingerprintAuth ? '1' : '0',
          });
          return;
        }
        setBranches(nextBranches);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load user creation.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, userId]);

  /**
   * @description If loading record or load error, return loading spinner or error message
   */
  if (loading || loadError) {
    return <SuitFileEntryState loading={loading} error={loadError} label="Loading user…" />;
  }

  const title = isEdit ? 'Edit User' : 'User Creation';

  /**
   * @description Formik form
   */
  return (
    <div className="cg-entry-page legal-entry-page user-creation-page">
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validationSchema={schema}
        /**
         * @description Handle submit
         */
        onSubmit={async (values, helpers) => {
          helpers.setStatus(null);
          const mode = saveMode.take();
          const payload = {
            phoneNumber: values.phoneNumber.trim(),
            mobileNumber: values.phoneNumber.trim(),
            username: values.username.trim(),
            email: values.email.trim(),
            password: values.password.trim() || undefined,
            confirmPassword: values.confirmPassword.trim() || undefined,
            branchId: Number(values.branchId),
            defaultBranchId: Number(values.branchId),
            roleId: Number(values.roleId),
            imageData: values.imageData || undefined,
            imagePath: values.imagePath || undefined,
            signatureData: values.signatureData || undefined,
            signaturePath: values.signaturePath || undefined,
            fingerprintAuth: values.fingerprintAuth === '1',
          };
          /**
           * @description Try
           */
          try {
            if (isEdit && userId) {
              await accessUserApi.update(userId, payload);
              await finishTxnSave({
                mode,
                isEdit: true,
                flash: 'User updated successfully.',
                listPath: LIST_PATH,
                navigate,
              });
              return;
            }
            await accessUserApi.create(payload);
            await finishTxnSave({
              mode,
              isEdit: false,
              flash: 'User created successfully.',
              listPath: LIST_PATH,
              navigate,
              resetForNew: () => helpers.resetForm({ values: emptyValues() }),
            });
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save user.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, isSubmitting, status, submitForm, setFieldValue }) => {
          /**
           * @description Image source
           */
          const imageSrc = mediaSrc(values.imageData, values.imagePath);
          /**
           * @description Signature source
           */
          const signatureSrc = mediaSrc(values.signatureData, values.signaturePath);

          /**
           * @description Pick media
           */
          const pickMedia = (kind: 'image' | 'signature') => (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            if (!file) return;
            void readFile(file).then((data) => {
              if (kind === 'image') {
                void setFieldValue('imageData', data);
                void setFieldValue('imageName', file.name);
                return;
              }
              void setFieldValue('signatureData', data);
              void setFieldValue('signatureName', file.name);
            });
          };

          /**
           * @description Form
           */
          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <UserRound size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <KeyRound size={15} aria-hidden="true" />
                  Login Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Phone Number" required>
                      <Field name="phoneNumber" maxLength={10} placeholder="10 digit phone number" inputMode="numeric" />
                      <EntryError name="phoneNumber" />
                    </EntryRow>
                    <EntryRow label="Username" required>
                      <Field name="username" maxLength={100} placeholder="Username" />
                      <EntryError name="username" />
                    </EntryRow>
                    <EntryRow label="Mail ID" required>
                      <Field name="email" type="email" placeholder="Mail ID" />
                      <EntryError name="email" />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Password" required={!isEdit}>
                      <PasswordField
                        name="password"
                        placeholder={isEdit ? 'Leave blank to keep current password' : 'Password'}
                        visible={showPassword}
                        onToggle={() => setShowPassword((open) => !open)}
                      />
                      <EntryError name="password" />
                    </EntryRow>
                    <EntryRow label="Confirm Password" required={!isEdit}>
                      <PasswordField
                        name="confirmPassword"
                        placeholder="Confirm password"
                        visible={showConfirm}
                        onToggle={() => setShowConfirm((open) => !open)}
                      />
                      <EntryError name="confirmPassword" />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Fingerprint size={15} aria-hidden="true" />
                  Access And Identity
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Branch" required>
                      <Field as="select" name="branchId">
                        <option value="">Select branch</option>
                        {branches.map((branch) => (
                          <option key={branch.branchId} value={String(branch.branchId)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </Field>
                      <EntryError name="branchId" />
                    </EntryRow>
                    <EntryRow label="Role" required>
                      <Field as="select" name="roleId">
                        <option value="">Select role</option>
                        {roles.map((role) => (
                          <option key={role.roleId} value={String(role.roleId)}>
                            {role.roleName}
                          </option>
                        ))}
                      </Field>
                      <EntryError name="roleId" />
                    </EntryRow>
                    <div className="cg-entry-row">
                      <span className="cg-entry-label">
                        Fingerprint Auth
                        <em>*</em>
                      </span>
                      <span className="cg-entry-colon">:</span>
                      <span className="cg-entry-control">
                        <div className="uc-choice" role="radiogroup" aria-label="Fingerprint Auth">
                          <label>
                            <Field type="radio" name="fingerprintAuth" value="0" />
                            Not required
                          </label>
                          <label>
                            <Field type="radio" name="fingerprintAuth" value="1" />
                            Required
                          </label>
                        </div>
                        <EntryError name="fingerprintAuth" />
                      </span>
                    </div>
                  </div>
                  <div className="cg-entry-col">
                    <div className="cg-entry-row uc-media-row">
                      <span className="cg-entry-label">Image</span>
                      <span className="cg-entry-colon">:</span>
                      <span className="cg-entry-control">
                        <MediaUpload
                          label="Image"
                          kind="photo"
                          src={imageSrc}
                          fileName={fileLabel(values.imageName, values.imagePath, 'Image attached')}
                          onPick={pickMedia('image')}
                          onPreview={() => setPreview({ title: 'Image Preview', src: imageSrc })}
                        />
                      </span>
                    </div>
                    <div className="cg-entry-row uc-media-row">
                      <span className="cg-entry-label">Signature</span>
                      <span className="cg-entry-colon">:</span>
                      <span className="cg-entry-control">
                        <MediaUpload
                          label="Signature"
                          kind="signature"
                          src={signatureSrc}
                          fileName={fileLabel(values.signatureName, values.signaturePath, 'Signature attached')}
                          onPick={pickMedia('signature')}
                          onPreview={() => setPreview({ title: 'Signature Preview', src: signatureSrc })}
                        />
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update' : 'Save'}
                listPath={LIST_PATH}
                isEdit={isEdit}
                saveMode={saveMode}
                submitForm={submitForm}
                showPrint={false}
                showWhatsApp={false}
              />
            </Form>
          );
        }}
      </Formik>
      {preview ? (
        <div className="uc-preview" role="dialog" aria-modal="true" aria-label={preview.title}>
          <button type="button" className="uc-preview-backdrop" aria-label="Close preview" onClick={() => setPreview(null)} />
          <div className="uc-preview-card">
            <div className="uc-preview-head">
              <strong>{preview.title}</strong>
              <button type="button" className="uc-preview-close" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>
            <img src={preview.src} alt={preview.title} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
