import React from 'react';
import { getAccessibleTextColor, getPillBorderColor } from '../utils/contrast';

export type StatusBadgeVariant = 'turn' | 'team' | 'neutral' | 'success';

interface StatusBadgeProps {
  children: React.ReactNode;
  variant?: StatusBadgeVariant;
  isDarkMode?: boolean;
  /** Required when variant="team": the team livery fill hex color */
  fillColor?: string;
  /** Optional surrounding surface hex used to add a contrast border for near-background fills */
  surfaceColor?: string;
  className?: string;
}

/**
 * Shared accessible status badge/banner primitive.
 * Always pairs explicit background and foreground colors (preventing WCAG Failure F24)
 * and avoids opacity-based dimming or animate-pulse flicker.
 */
export function StatusBadge({
  children,
  variant = 'neutral',
  isDarkMode = false,
  fillColor,
  surfaceColor,
  className = '',
}: StatusBadgeProps) {
  if (variant === 'turn') {
    return (
      <div
        className={`w-full bg-[#047857] text-white text-[10px] lg:text-[11px] font-bold tracking-wider uppercase px-3 lg:px-4 py-1 lg:py-1.5 flex items-center gap-2 ${className}`}
      >
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full bg-white inline-block shrink-0"
        />
        <span>{children}</span>
      </div>
    );
  }

  if (variant === 'team' && fillColor) {
    const textColor = getAccessibleTextColor(fillColor);
    const resolvedSurface = surfaceColor ?? (isDarkMode ? '#1e293b' : '#f8fafc');
    const borderColor = getPillBorderColor(fillColor, resolvedSurface, isDarkMode);

    return (
      <span
        style={{
          backgroundColor: fillColor,
          color: textColor,
          borderColor: borderColor ?? 'transparent',
        }}
        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full border font-sans font-bold text-[10px] tracking-wider uppercase leading-none shrink-0 ${className}`}
      >
        {children}
      </span>
    );
  }

  if (variant === 'success') {
    return (
      <span
        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#047857] text-white font-sans font-bold text-[10px] tracking-wider uppercase leading-none shrink-0 ${className}`}
      >
        {children}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full font-sans font-bold text-[10px] tracking-wider uppercase leading-none shrink-0 ${
        isDarkMode ? 'bg-slate-700 text-slate-100' : 'bg-slate-200 text-slate-900'
      } ${className}`}
    >
      {children}
    </span>
  );
}

interface AccessibleHintTextProps {
  children: React.ReactNode;
  as?: 'p' | 'span' | 'div';
  id?: string;
  isDarkMode?: boolean;
  className?: string;
}

/**
 * Shared accessible secondary/hint text primitive.
 * Uses full-opacity high-contrast slate tokens (>= 4.5:1 on light and dark surfaces)
 * instead of opacity-50/opacity-60 dimming.
 */
export function AccessibleHintText({
  children,
  as: Component = 'p',
  id,
  isDarkMode,
  className = '',
}: AccessibleHintTextProps) {
  const colorClass =
    isDarkMode === undefined
      ? 'text-slate-600 dark:text-slate-300'
      : isDarkMode
        ? 'text-slate-300'
        : 'text-slate-600';

  return <Component id={id} className={`${colorClass} ${className}`}>{children}</Component>;
}
