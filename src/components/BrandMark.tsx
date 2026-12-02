import { useState } from 'react';

const LOGO_SRC = '/favicon.svg';

interface BrandMarkProps {
  size?: 'sm' | 'lg';
}

export function BrandMark({ size = 'sm' }: BrandMarkProps) {
  const [failed, setFailed] = useState(false);

  const dims = size === 'lg' ? 'w-12 h-12' : 'w-6 h-6';

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className={`${dims} inline-flex items-center justify-center shrink-0`}
      >
        <span className="w-full h-full flex items-center justify-center">
          <span className="w-[74%] h-[94%] bg-[#F4F4F5] rounded-[3px] relative overflow-hidden">
            <span className="absolute inset-y-0 left-[18%] w-[10%] bg-zinc-300" />
          </span>
          <span className="w-[22%] h-[84%] flex flex-col justify-between -ml-[2%]">
            <span className="h-[20%] bg-amber-500 rounded-r-[2px]" />
            <span className="h-[20%] bg-emerald-500 rounded-r-[2px]" />
            <span className="h-[20%] bg-sky-400 rounded-r-[2px]" />
            <span className="h-[20%] bg-red-500 rounded-r-[2px]" />
          </span>
        </span>
      </span>
    );
  }

  return (
    <img
      src={LOGO_SRC}
      alt="Logo Carnet"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dims} object-contain shrink-0`}
    />
  );
}
