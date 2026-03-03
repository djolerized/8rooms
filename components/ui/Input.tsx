import React from 'react';
import { clsx } from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  counter?: string;
  error?: string | boolean;
}

export default function Input({
  label,
  helperText,
  counter,
  error,
  id,
  className,
  ...props
}: InputProps) {
  const inputId = id ?? (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const errorMessage = typeof error === 'string' ? error : undefined;
  const hasError = Boolean(error);

  return (
    <div className="flex flex-col gap-1.5">
      {(label || counter) && (
        <div className="flex items-center justify-between">
          {label && (
            <label
              htmlFor={inputId}
              className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#717171]"
            >
              {label}
            </label>
          )}
          {counter && (
            <span className="text-[12px] text-[#717171]">{counter}</span>
          )}
        </div>
      )}

      <input
        id={inputId}
        className={clsx(
          'border rounded-lg px-4 py-3 text-sm w-full bg-white text-[#1A1A1A]',
          'placeholder:text-[#AAAAAA]',
          'focus:outline-none focus:ring-0 transition-colors',
          hasError
            ? 'border-[#EF4444] focus:border-[#EF4444]'
            : 'border-[#EBEBEB] focus:border-[#E86517]',
          className,
        )}
        {...props}
      />

      {(errorMessage || helperText) && (
        <p
          className={clsx(
            'flex items-center gap-1 text-[12px]',
            hasError ? 'text-[#EF4444]' : 'text-[#717171]',
          )}
        >
          <InfoIcon />
          <span>{errorMessage ?? helperText}</span>
        </p>
      )}
    </div>
  );
}

function InfoIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      <circle cx="6" cy="6" r="5.5" stroke="currentColor" />
      <path
        d="M6 5.5V8.5M6 3.5H6.005"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
