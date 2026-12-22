import { ComparedMedicine } from '@/lib/types';

export type MedicineForm = 'syrup' | 'drops' | 'injection' | 'inhaler' | 'topical' | 'tablet';

export function detectMedicineForm(med: Pick<ComparedMedicine, 'name' | 'dosage'>): MedicineForm {
  const name = (med.name || '').toLowerCase();
  const dosage = (med.dosage || '').toLowerCase();
  const text = `${name} ${dosage}`;

  // 1. Check explicit form keywords first (specific before generic units like "ml")
  if (/\b(inj|injection|injectable|vial|amp|ampoule|syringe|insulin|i\.?v\.?|i\.?m\.?|subcut)\b/.test(text)) {
    return 'injection';
  }
  if (/\b(drop|drops|drp|ophthalmic|otic|nasal|e\/d)\b/.test(text)) {
    return 'drops';
  }
  if (/\b(inhaler|inh|puff|nebulizer|neb|rotacap|respule|mdi|dpi)\b/.test(text)) {
    return 'inhaler';
  }
  if (/\b(oint|ointm|ointment|cream|crm|gel|lotion|balm|spray|paste|liniment|topical|emulgel)\b/.test(text)) {
    return 'topical';
  }
  if (/\b(syrup|syp|syr|susp|suspension|liquid|solution|soln|tonic|elixir|mixt|mixture|tsp|tbsp|oral\s+liq)\b/.test(text)) {
    return 'syrup';
  }
  if (/\b(tab|tablet|cap|capsule|pill|dragee|chewable|lozenge)\b/.test(text)) {
    return 'tablet';
  }

  // 2. Fallback to dosage unit only when no explicit form keyword is present
  if (/\d+\s*ml\b|\bml\b/.test(dosage)) {
    return 'syrup';
  }

  return 'tablet';
}

interface MedicineTypeIconProps {
  medicine: Pick<ComparedMedicine, 'name' | 'dosage'>;
  size?: number;
  className?: string;
}

export default function MedicineTypeIcon({ medicine, size = 18, className }: MedicineTypeIconProps) {
  const form = detectMedicineForm(medicine);

  switch (form) {
    case 'syrup':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#0EA5E9"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-label="Syrup"
        >
          <path d="M9 3h6" />
          <path d="M10 3v3l-4 5a4 4 0 0 0-.8 2.4V19a2 2 0 0 0 2 2h9.6a2 2 0 0 0 2-2v-5.6A4 4 0 0 0 18 11l-4-5V3" />
          <path d="M5.5 15h13" />
        </svg>
      );
    case 'drops':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#06B6D4"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-label="Drops"
        >
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
      );
    case 'injection':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#EF4444"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-label="Injection"
        >
          <path d="m18 2 4 4" />
          <path d="m17 7 3-3" />
          <path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5" />
          <path d="m9 11 4 4" />
          <path d="m5 19-3 3" />
          <path d="m14 4 6 6" />
        </svg>
      );
    case 'inhaler':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-label="Inhaler"
        >
          <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
          <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
          <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
        </svg>
      );
    case 'topical':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-label="Ointment"
        >
          {/* Tapered ointment/cream tube: flat crimped top, body, and bottom cap */}
          <path d="M5 3h14" />
          <path d="M6.5 3 8.5 16.5h7L17.5 3" />
          <path d="M6 6.5h12" />
          <rect x="9.5" y="16.5" width="5" height="4.5" rx="1" />
        </svg>
      );
    case 'tablet':
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#4F46E5"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-label="Tablet"
        >
          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
          <path d="m8.5 8.5 7 7" />
        </svg>
      );
  }
}
