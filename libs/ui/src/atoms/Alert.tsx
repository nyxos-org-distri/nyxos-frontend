export interface AlertProps {
  type: 'ok' | 'err';
  message: string;
}

export function Alert({ type, message }: AlertProps) {
  return (
    <div role="alert" className={`alert ${type === 'ok' ? 'alert-ok' : 'alert-err'}`}>
      {message}
    </div>
  );
}
