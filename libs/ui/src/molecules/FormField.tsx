import type { InputHTMLAttributes } from 'react';
import { Input } from '../atoms/Input';

export interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export function FormField({ label, id, ...inputProps }: FormFieldProps) {
  const fieldId = id || label.toLowerCase().replace(/\s+/g, '-');
  return (
    <>
      <label htmlFor={fieldId}>{label}</label>
      <Input id={fieldId} {...inputProps} />
    </>
  );
}
