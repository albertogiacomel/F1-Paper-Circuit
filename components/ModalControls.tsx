import React, { useId } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { AccessibleHintText, StatusBadge } from './AccessiblePrimitives';

export const MODAL_FOCUS_RING =
  'focus-visible:!outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-blue-400 dark:focus-visible:ring-offset-slate-800';

interface ModalCloseButtonProps {
  onClick: () => void;
  label: string;
  iconSize?: number;
  className?: string;
}

export function ModalCloseButton({
  onClick,
  label,
  iconSize = 24,
  className = '',
}: ModalCloseButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors ${MODAL_FOCUS_RING} ${className}`.trim()}
    >
      <X size={iconSize} aria-hidden="true" />
    </button>
  );
}

export interface ModalSelectOption {
  value: string;
  label: string;
}

interface ModalSelectFieldProps {
  label: string;
  icon?: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<ModalSelectOption>;
  isDarkMode: boolean;
  beforeSelect?: React.ReactNode;
}

export function ModalSelectField({
  label,
  icon,
  value,
  onChange,
  options,
  isDarkMode,
  beforeSelect,
}: ModalSelectFieldProps) {
  const selectId = useId();

  return (
    <div>
      <label htmlFor={selectId} className="flex items-center gap-2 font-bold mb-3 text-lg">
        {icon}
        {label}
      </label>

      {beforeSelect}

      <div className="relative">
        <select
          id={selectId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full p-3 pr-10 rounded-xl font-bold border-2 appearance-none cursor-pointer transition-all ${MODAL_FOCUS_RING} ${
            isDarkMode
              ? 'bg-slate-700 border-slate-600 text-white hover:border-blue-500'
              : 'bg-slate-100 border-slate-300 text-slate-900 hover:border-blue-500'
          }`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${
            isDarkMode ? 'text-slate-300' : 'text-slate-600'
          }`}
        />
      </div>
    </div>
  );
}

interface ModalSwitchFieldProps {
  label: string;
  description?: string;
  icon?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  isDarkMode: boolean;
  onLabel?: string;
  offLabel?: string;
}

export function ModalSwitchField({
  label,
  description,
  icon,
  checked,
  onChange,
  isDarkMode,
  onLabel = 'ON',
  offLabel = 'OFF',
}: ModalSwitchFieldProps) {
  const labelId = useId();
  const descriptionId = useId();

  return (
    <div>
      <div id={labelId} className="flex items-center gap-2 font-bold mb-1 text-lg">
        {icon}
        {label}
      </div>
      {description && (
        <AccessibleHintText id={descriptionId} isDarkMode={isDarkMode} className="text-xs mb-3">
          {description}
        </AccessibleHintText>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        onClick={() => onChange(!checked)}
        className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all font-bold ${MODAL_FOCUS_RING} ${
          checked
            ? isDarkMode
              ? 'bg-emerald-950 border-emerald-500 text-emerald-100'
              : 'bg-emerald-50 border-emerald-600 text-emerald-900'
            : isDarkMode
              ? 'bg-slate-700 border-slate-600 text-slate-100'
              : 'bg-slate-100 border-slate-300 text-slate-800'
        }`}
      >
        <StatusBadge variant={checked ? 'success' : 'neutral'} isDarkMode={isDarkMode}>
          {checked ? onLabel : offLabel}
        </StatusBadge>
        <span
          aria-hidden="true"
          className={`w-10 h-6 rounded-full relative transition-colors ${checked ? 'bg-emerald-700' : 'bg-slate-500'}`}
        >
          <span
            className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${checked ? 'left-5' : 'left-1'}`}
          />
        </span>
      </button>
    </div>
  );
}

export interface ModalToggleOption<T extends string | number> {
  value: T;
  label: string;
}

interface ModalToggleGroupProps<T extends string | number> {
  legend: string;
  icon?: React.ReactNode;
  options: ReadonlyArray<ModalToggleOption<T>>;
  value: T;
  onChange: (value: T) => void;
  isDarkMode: boolean;
}

export function ModalToggleGroup<T extends string | number>({
  legend,
  icon,
  options,
  value,
  onChange,
  isDarkMode,
}: ModalToggleGroupProps<T>) {
  return (
    <fieldset className="border-0 p-0 m-0 min-w-0">
      <legend className="font-bold mb-3 text-lg p-0 w-full">
        <span className="flex items-center gap-2">
          {icon}
          {legend}
        </span>
      </legend>
      <div className="flex gap-2">
        {options.map((opt) => {
          const isSelected = value === opt.value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(opt.value)}
              className={`flex-1 py-2 rounded-lg font-bold border-2 transition-all ${MODAL_FOCUS_RING} ${
                isSelected
                  ? 'bg-emerald-700 text-white border-emerald-800'
                  : isDarkMode
                    ? 'bg-slate-700 border-slate-600 text-slate-100 hover:border-emerald-500'
                    : 'bg-slate-100 border-slate-300 text-slate-900 hover:border-emerald-600'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
