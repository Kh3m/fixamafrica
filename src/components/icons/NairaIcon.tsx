import { LucideProps } from 'lucide-react';
import { forwardRef } from 'react';

export const NairaIcon = forwardRef<SVGSVGElement, LucideProps>(
  ({ color = 'currentColor', size = 24, strokeWidth = 2, ...props }, ref) => (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M6 3v18" />
      <path d="M18 3v18" />
      <path d="M6 6l12 12" />
      <path d="M3 9h18" />
      <path d="M3 15h18" />
    </svg>
  )
);

NairaIcon.displayName = 'NairaIcon';
