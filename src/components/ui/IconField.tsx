import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type IconFieldProps = {
  icon?: LucideIcon;
  label?: ReactNode;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
};

/**
 * Outer-label field: label sits above the control.
 * Pass Formik Field / input / select / textarea as children.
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
    <div className={`cc-outer-field ${className}`.trim()}>
      {label ? (
        <label className="cc-outer-field-label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="req"> *</span> : null}
        </label>
      ) : null}
      <div className={`cc-outer-field-control${Icon ? ' has-icon' : ''}`}>
        {Icon ? (
          <span className="cc-outer-field-icon" aria-hidden="true">
            <Icon size={14} />
          </span>
        ) : null}
        {children}
      </div>
    </div>
  );
}
