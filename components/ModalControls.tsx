import React, { useId } from 'react';
import { X } from 'lucide-react';
import { AccessibleSelect, AccessibleSwitch, IconButton } from './AccessibleControls';
import { AccessibleHintText, StatusBadge } from './AccessiblePrimitives';

export const MODAL_FOCUS_RING = 'a11y-target a11y-focus-ring';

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
    <IconButton
      ariaLabel={label}
      size="md"
      onClick={onClick}
      className={`hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full ${className}`.trim()}
    >
      <X size={iconSize} aria-hidden="true" />
    </IconButton>
  );
}

export interface ModalSelectOption {
  value: string;
  label: string;
}

interface ModalSelectFieldProps {
  id?: string;
  label: string;
  icon?: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<ModalSelectOption>;
  isDarkMode: boolean;
  beforeSelect?: React.ReactNode;
}

export function ModalSelectField({
  id,
  label,
  icon,
  value,
  onChange,
  options,
  isDarkMode,
  beforeSelect,
}: ModalSelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div>
      <label htmlFor={selectId} className="flex items-center gap-2 font-bold mb-3 text-lg">
        {icon}
        {label}
      </label>

      {beforeSelect}

      <AccessibleSelect
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        isDarkMode={isDarkMode}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </AccessibleSelect>
    </div>
  );
}

interface ModalSwitchFieldProps {
  id?: string;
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
  id,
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
      <AccessibleSwitch
        id={id}
        checked={checked}
        onChange={onChange}
        ariaLabelledBy={labelId}
        ariaDescribedBy={description ? descriptionId : undefined}
        isDarkMode={isDarkMode}
        onLabel={
          <StatusBadge variant="success" isDarkMode={isDarkMode}>
            {onLabel}
          </StatusBadge>
        }
        offLabel={
          <StatusBadge variant="neutral" isDarkMode={isDarkMode}>
            {offLabel}
          </StatusBadge>
        }
      />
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
              className={`flex-1 min-h-[40px] py-2 rounded-lg font-bold border-2 transition-colors ${MODAL_FOCUS_RING} ${
                isSelected
                  ? 'bg-emerald-700 text-white border-emerald-800'
                  : isDarkMode
                    ? 'bg-slate-700 border-slate-500 text-slate-100 hover:border-emerald-400'
                    : 'bg-slate-100 border-slate-400 text-slate-900 hover:border-emerald-600'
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
