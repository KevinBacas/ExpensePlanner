import type { ReactNode } from "react";

interface BudgetIconProps {
  name: keyof typeof paths;
  className?: string;
}

const paths = {
  wallet: <><path d="M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7" /><path d="M21 13h-4a1.5 1.5 0 0 0 0 3h4" /></>,
  download: <><path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4" /></>,
  upload: <path d="M12 15V3m-4 4 4-4 4 4M5 16v4h14v-4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  income: <path d="M7 7h10v10M17 7 7 17" />,
  expense: <path d="M7 7l10 10M7 17h10V7" />,
  saving: <><rect x="4" y="9" width="16" height="11" rx="2" /><path d="M8 9V7a4 4 0 0 1 8 0v2m-4 4v3" /></>,
  list: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6m-6 4h6m-6 4h4" /></>,
  edit: <path d="m15 5 4 4M5 19l4.5-1 10-10a2.8 2.8 0 0 0-4-4l-10 10L5 19Z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
} satisfies Record<string, ReactNode>;

export function BudgetIcon({ name, className }: BudgetIconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths[name]}
    </svg>
  );
}
