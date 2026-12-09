import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type IconFieldProps = {
  icon: LucideIcon;
  label?: ReactNode;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
};

/**
 * Label + left-icon input group. Pass Formik Field / input / select as children.
 */
export default function IconField({
  icon: Icon,
  label,
  required = false,
  htmlFor,
  className = '',
  children,
}: IconFieldProps) {
  return (
    <div className={`cc-icon-field-wrap ${className}`.trim()}>
      {label ? (
        <label
          className="form-label branch-form-label"
          htmlFor={htmlFor}
        >
          {label}
          {required ? <span className="req"> *</span> : null}
        </label>
      ) : null}
      <div className="input-group branch-input-group cc-icon-field">
        <span className="input-group-text" aria-hidden="true">
          <Icon size={16} />
        </span>
        {children}
      </div>
    </div>
  );
}
