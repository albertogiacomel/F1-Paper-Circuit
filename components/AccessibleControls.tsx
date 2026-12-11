import React, { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  ariaLabel: string;
  size?: 'sm' | 'md';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { ariaLabel, size = 'sm', className = '', type = 'button', children, ...rest },
  ref
) {
  const sizeClasses =
    size === 'md'
      ? 'min-w-[40px] min-h-[40px] p-2'
      : 'min-w-[28px] min-h-[28px] p-1';

  return (
    <button
      ref={ref}
      type={type}
      aria-label={ariaLabel}
      className={`a11y-target a11y-focus-ring inline-flex items-center justify-center shrink-0 transition-colors ${sizeClasses} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});

export interface AccessibleSwitchProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  onLabel?: React.ReactNode;
  offLabel?: React.ReactNode;
  isDarkMode?: boolean;
  className?: string;
  disabled?: boolean;
}

export const AccessibleSwitch = forwardRef<HTMLButtonElement, AccessibleSwitchProps>(function AccessibleSwitch(
  {
    id,
    checked,
    onChange,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    onLabel = 'ON',
    offLabel = 'OFF',
    isDarkMode = false,
    className = '',
    disabled = false,
  },
  ref
) {
  const surfaceStyle: React.CSSProperties = {
    backgroundColor: checked ? 'var(--a11y-switch-surface-on)' : 'var(--a11y-switch-surface-off)',
  };

  const stateClasses = checked
    ? isDarkMode
      ? 'border-green-500 text-green-300'
      : 'border-green-700 text-green-800'
    : isDarkMode
      ? 'border-slate-500 text-slate-100'
      : 'border-slate-400 text-slate-800';

  return (
    <button
      ref={ref}
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      style={surfaceStyle}
      className={`a11y-target a11y-focus-ring w-full min-h-[44px] flex items-center justify-between p-3 rounded-xl border-2 transition-colors font-bold ${stateClasses} ${className}`}
    >
      <span>{checked ? onLabel : offLabel}</span>
      <span
        aria-hidden="true"
        data-a11y-switch-track=""
        data-checked={checked ? 'true' : 'false'}
        className="a11y-switch-track w-12 h-7 rounded-full relative inline-flex items-center shrink-0 transition-colors"
      >
        <span
          data-a11y-switch-thumb=""
          className={`a11y-switch-thumb absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full shadow-sm transition-all ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </span>
    </button>
  );
});

export interface AccessibleSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label?: React.ReactNode;
  isDarkMode?: boolean;
  labelClassName?: string;
}

export const AccessibleSelect = forwardRef<HTMLSelectElement, AccessibleSelectProps>(function AccessibleSelect(
  { id, label, isDarkMode = false, className = '', labelClassName = '', children, ...rest },
  ref
) {
  const themeClasses = isDarkMode
    ? 'bg-slate-700 border-slate-500 text-white hover:border-blue-400'
    : 'bg-slate-100 border-slate-400 text-slate-900 hover:border-blue-600';

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className={labelClassName || 'flex items-center gap-2 font-bold mb-3 text-lg'}>
          {label}
        </label>
      )}
      <div className="relative w-full">
        <select
          ref={ref}
          id={id}
          className={`a11y-target a11y-focus-ring w-full min-h-[44px] py-3 pl-3 pr-10 rounded-xl font-bold border-2 appearance-none cursor-pointer transition-colors ${themeClasses} ${className}`}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${
            isDarkMode ? 'text-slate-200' : 'text-slate-700'
          }`}
        />
      </div>
    </div>
  );
});

export interface InlineTextFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  ariaLabel: string;
  isDarkMode?: boolean;
}

export const InlineTextField = forwardRef<HTMLInputElement, InlineTextFieldProps>(function InlineTextField(
  { ariaLabel, isDarkMode = false, className = '', ...rest },
  ref
) {
  const themeClasses = isDarkMode
    ? 'bg-slate-900 border-slate-500 text-white placeholder:text-slate-400'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-500';

  return (
    <input
      ref={ref}
      type="text"
      aria-label={ariaLabel}
      className={`a11y-target a11y-focus-ring flex-1 min-w-0 min-h-[28px] lg:min-h-[36px] px-2 lg:px-3 py-1 rounded-lg border text-sm lg:text-base font-bold transition-colors ${themeClasses} ${className}`}
      {...rest}
    />
  );
});
