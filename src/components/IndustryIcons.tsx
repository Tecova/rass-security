// Line icons for "Industries we serve". Each is drawn on a 24×24 grid with rounded strokes.
import type { ReactNode } from 'react';

const ICONS: Record<string, ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9v12h14V9" /><path d="M10 21v-6h4v6" /></>,
  office: <><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" /><path d="M16 9h2a2 2 0 0 1 2 2v10" /><path d="M2 21h20" /><path d="M8 7h1M11 7h1M8 11h1M11 11h1M8 15h1M11 15h1" /></>,
  bank: <><path d="M3 9 12 4l9 5" /><path d="M4 9h16" /><path d="M6 9v8M10 9v8M14 9v8M18 9v8" /><path d="M3 21h18M4 17h16" /></>,
  school: <><path d="M2 9.5 12 5l10 4.5L12 14 2 9.5Z" /><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5" /><path d="M22 9.5V15" /></>,
  hospital: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M12 7v6M9 10h6" /><path d="M10 21v-4h4v4" /></>,
  factory: <><path d="M2 21V11l6 3.5V11l6 3.5V7h3l1 3v11" /><path d="M2 21h20" /><path d="M6 18h2M11 18h2M16 18h2" /></>,
  retail: <><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /><path d="M9 12a3 3 0 0 0 6 0" /></>,
  construction: <><path d="M3 16a9 9 0 0 1 18 0" /><path d="M2 16h20v2H2z" /><path d="M10 7.3V12M14 7.3V12" /></>,
  hotel: <><path d="M3 18V6" /><path d="M3 14h18v4" /><path d="M21 14v-2a3 3 0 0 0-3-3h-7v5" /><circle cx="7" cy="11" r="2" /><path d="M3 18v2M21 18v2" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" /></>,
  farm: <><path d="M12 21V8" /><path d="M12 12c-2.8 0-5-2-5-5 2.8 0 5 2 5 5ZM12 12c2.8 0 5-2 5-5-2.8 0-5 2-5 5Z" /><path d="M12 17c-2.8 0-5-2-5-5 2.8 0 5 2 5 5ZM12 17c2.8 0 5-2 5-5-2.8 0-5 2-5 5Z" /><path d="M12 8c-1.2-1-1.2-3 0-5 1.2 2 1.2 4 0 5Z" /></>,
  worship: <><path d="M12 2v4M10 4h4" /><path d="M6 21V11l6-5 6 5v10" /><path d="M3 21h18" /><path d="M10 21v-4a2 2 0 0 1 4 0v4" /><path d="M12 10.5v.5" /></>,
  shield: <><path d="M12 3 4 6v6c0 4.6 3.3 8.3 8 9 4.7-.7 8-4.4 8-9V6l-8-3Z" /><path d="m9 12 2 2 4-4" /></>,
};

export const INDUSTRY_ICONS = Object.keys(ICONS);

// Picks an icon from the name when none is chosen in the editor
const GUESS: [RegExp, string][] = [
  [/home|resid|estate|apartment/i, 'home'], [/office|corporate|business/i, 'office'], [/bank|sacco|finance/i, 'bank'],
  [/school|college|universit|educat/i, 'school'], [/hospital|clinic|health|medic/i, 'hospital'],
  [/industr|warehouse|factory|manufact/i, 'factory'], [/retail|mall|shop|supermarket/i, 'retail'],
  [/construct|site/i, 'construction'], [/hotel|lodg|resort/i, 'hotel'], [/ngo|embass|diplomat|international/i, 'globe'],
  [/farm|agri|flower/i, 'farm'], [/worship|church|mosque|temple/i, 'worship'],
];

export function IndustryIcon({ icon, name }: { icon?: string; name?: string }) {
  const key = icon && ICONS[icon] ? icon : GUESS.find(([re]) => re.test(name || ''))?.[1] || 'shield';
  return (
    <svg className="ind-ico" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[key]}
    </svg>
  );
}
