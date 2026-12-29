interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, {box: string; svg: string}> = {
  sm: {box: 'w-8 h-8 rounded-lg', svg: 'w-[18px] h-[18px]'},
  md: {box: 'w-9 h-9 rounded-lg', svg: 'w-5 h-5'},
  lg: {box: 'w-10 h-10 rounded-xl', svg: 'w-[22px] h-[22px]'},
};

export function BrandLogo({size = 'md'}: BrandLogoProps) {
  const {box, svg} = SIZE_MAP[size];
  return (
    <div
      className={`${box} bg-brand-blue text-white flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(2,132,199,0.28)]`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={svg}
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="3.5" y="13" width="4.5" height="7.5" rx="1.25" fill="currentColor" fillOpacity="0.8" />
        <rect x="9.75" y="8.5" width="4.5" height="12" rx="1.25" fill="currentColor" fillOpacity="0.92" />
        <rect x="16" y="3.5" width="4.5" height="17" rx="1.25" fill="currentColor" />
      </svg>
    </div>
  );
}
