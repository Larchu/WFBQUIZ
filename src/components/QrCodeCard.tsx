import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeCardProps {
  value: string;
  size?: number;
  label: string;
  sublabel?: string;
  accent?: string;
  caption?: string;
}

export function QrCodeCard({
  value,
  size = 188,
  label,
  sublabel,
  accent = '#F5A524',
  caption,
}: QrCodeCardProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#07111F',
        light: '#F7F3EB',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div
      className="flex flex-col items-center rounded-2xl border-2 p-5 text-center shadow-xl"
      style={{
        backgroundColor: 'rgba(10, 22, 39, 0.94)',
        borderColor: 'rgba(248, 213, 148, 0.34)',
      }}
    >
      <p className="font-display text-base sm:text-lg font-bold tracking-wide" style={{ color: accent }}>
        {label}
      </p>
      <div
        className="mt-3 flex items-center justify-center overflow-hidden rounded-xl bg-[#F7F3EB] p-2.5"
        style={{ width: size, height: size }}
      >
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={label}
            width={size - 20}
            height={size - 20}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="h-full w-full bg-[#E6DFD1]" />
        )}
      </div>
      {sublabel && (
        <p className="mt-3 font-mono text-base font-bold text-[#F7F3EB] break-all max-w-[270px] leading-snug">
          {sublabel}
        </p>
      )}
      {caption && (
        <p className="mt-1.5 text-sm font-medium text-[#CBD7E6] max-w-[270px] leading-snug">{caption}</p>
      )}
    </div>
  );
}
