import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export interface TicketQrProps {
  value: string;
}

export function TicketQr({ value }: TicketQrProps) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, { width: 160, margin: 1 })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [value]);

  return src ? <img className="qr-img" src={src} alt="Ticket QR" /> : <div className="qr-img" />;
}
