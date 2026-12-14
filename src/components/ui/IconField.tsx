/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the icon field for the components ui.
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/*
 * This function is used to define the IconFieldProps type.
*/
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
