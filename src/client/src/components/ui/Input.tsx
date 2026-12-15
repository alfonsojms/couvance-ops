import React, { useId } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', hasError, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          'w-full px-3 py-2 text-xs sm:text-sm bg-neutral-950 border rounded-md text-neutral-100 placeholder:text-neutral-400 transition-colors scroll-my-16 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-[#111115] disabled:opacity-50 disabled:cursor-not-allowed',
          hasError
            ? 'border-rose-500/80 focus:border-rose-500 focus-visible:ring-rose-500/60'
            : 'border-neutral-800 focus:border-[#004BFF] focus-visible:ring-[#004BFF]',
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, hasError, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'w-full px-3 py-2 text-xs sm:text-sm bg-neutral-950 border rounded-md text-neutral-100 transition-colors scroll-my-16 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-[#111115] disabled:opacity-50 disabled:cursor-not-allowed',
          hasError
            ? 'border-rose-500/80 focus:border-rose-500 focus-visible:ring-rose-500/60'
            : 'border-neutral-800 focus:border-[#004BFF] focus-visible:ring-[#004BFF]',
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );
  },
);
Select.displayName = 'Select';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'w-full px-3 py-2 text-xs sm:text-sm bg-neutral-950 border rounded-md text-neutral-100 placeholder:text-neutral-400 transition-colors scroll-my-16 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-[#111115] disabled:opacity-50 disabled:cursor-not-allowed resize-y',
          hasError
            ? 'border-rose-500/80 focus:border-rose-500 focus-visible:ring-rose-500/60'
            : 'border-neutral-800 focus:border-[#004BFF] focus-visible:ring-[#004BFF]',
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = 'Textarea';

export interface FormFieldProps {
  id?: string;
  label?: React.ReactNode;
  error?: string | null;
  hint?: string | null;
  required?: boolean;
  className?: string;
  children: React.ReactNode | ((props: { id: string; hasError: boolean }) => React.ReactNode);
}

export const FormField: React.FC<FormFieldProps> = ({
  id: customId,
  label,
  error,
  hint,
  required = false,
  className,
  children,
}) => {
  const generatedId = useId();
  const id = customId || generatedId;
  const hasError = Boolean(error);
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const statusDescribedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-neutral-300">
          {label}
          {required && (
            <span className="text-rose-400 ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {typeof children === 'function'
        ? children({ id, hasError })
        : React.isValidElement<{
              id?: string;
              hasError?: boolean;
              'aria-invalid'?: boolean;
              'aria-describedby'?: string;
              'aria-required'?: boolean;
            }>(children)
          ? React.cloneElement(children, {
              id: children.props.id || id,
              hasError: children.props.hasError ?? hasError,
              'aria-invalid': children.props['aria-invalid'] ?? (hasError ? true : undefined),
              'aria-required': children.props['aria-required'] ?? (required || undefined),
              'aria-describedby':
                [children.props['aria-describedby'], statusDescribedBy].filter(Boolean).join(' ') || undefined,
            })
          : children}

      {error ? (
        <p id={errorId} role="alert" className="text-[11px] text-rose-400 font-medium">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-[11px] text-neutral-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
};
