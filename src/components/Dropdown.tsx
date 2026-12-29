import {useEffect, useRef, useState, type ReactNode} from 'react';

interface DropdownProps {
  trigger: (isOpen: boolean, toggle: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  menuWidthClass?: string;
}

export function Dropdown({
  trigger,
  children,
  align = 'right',
  menuWidthClass = 'w-[220px]',
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      {trigger(open, () => setOpen((prev) => !prev))}
      {open && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-1.5 ${menuWidthClass} bg-card-bg border border-default-border rounded-lg shadow-lg py-1 z-50`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
