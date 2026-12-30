export type EgyptianIdGender = 'male' | 'female';

export type Governorate = {
  /** The two-digit code as it appears in digits 8–9. */
  code: string;
  name: string;
  nameEn: string;
};

export type EgyptianIdInfo = {
  valid: boolean;
  /** Birth date read from the number: century digit + YYMMDD. */
  birthDate: { year: number; month: number; day: number } | null;
  /** Whole years between the birth date and `asOf` (default: now). */
  age: number | null;
  gender: EgyptianIdGender | null;
  governorate: Governorate | null;
  /** Digits 10–13 as written. Digit 13 is the one that encodes gender. */
  serial: string | null;
  /** Digit 14. Exposed, never enforced: Egypt publishes no check-digit rule. */
  checkDigit: number | null;
  /** Everything that is wrong with the number, in Arabic. Empty means valid. */
  errors: string[];
};

export const GOVERNORATES: readonly Governorate[] = [
  { code: '01', name: 'القاهرة', nameEn: 'Cairo' },
  { code: '02', name: 'الإسكندرية', nameEn: 'Alexandria' },
  { code: '03', name: 'بورسعيد', nameEn: 'Port Said' },
  { code: '04', name: 'السويس', nameEn: 'Suez' },
  { code: '11', name: 'دمياط', nameEn: 'Damietta' },
  { code: '12', name: 'الدقهلية', nameEn: 'Dakahlia' },
  { code: '13', name: 'الشرقية', nameEn: 'Sharqia' },
  { code: '14', name: 'القليوبية', nameEn: 'Qalyubia' },
  { code: '15', name: 'كفر الشيخ', nameEn: 'Kafr El-Sheikh' },
  { code: '16', name: 'الغربية', nameEn: 'Gharbia' },
  { code: '17', name: 'المنوفية', nameEn: 'Monufia' },
  { code: '18', name: 'البحيرة', nameEn: 'Beheira' },
  { code: '19', name: 'الإسماعيلية', nameEn: 'Ismailia' },
  { code: '21', name: 'الجيزة', nameEn: 'Giza' },
  { code: '22', name: 'بني سويف', nameEn: 'Beni Suef' },
  { code: '23', name: 'الفيوم', nameEn: 'Fayoum' },
  { code: '24', name: 'المنيا', nameEn: 'Minya' },
  { code: '25', name: 'أسيوط', nameEn: 'Asyut' },
  { code: '26', name: 'سوهاج', nameEn: 'Sohag' },
  { code: '27', name: 'قنا', nameEn: 'Qena' },
  { code: '28', name: 'أسوان', nameEn: 'Aswan' },
  { code: '29', name: 'الأقصر', nameEn: 'Luxor' },
  { code: '31', name: 'البحر الأحمر', nameEn: 'Red Sea' },
  { code: '32', name: 'الوادي الجديد', nameEn: 'New Valley' },
  { code: '33', name: 'مطروح', nameEn: 'Matrouh' },
  { code: '34', name: 'شمال سيناء', nameEn: 'North Sinai' },
  { code: '35', name: 'جنوب سيناء', nameEn: 'South Sinai' },
  { code: '88', name: 'خارج الجمهورية', nameEn: 'Born abroad' },
];

const BY_CODE = new Map(GOVERNORATES.map((governorate) => [governorate.code, governorate]));

/** Normalises Arabic-Indic digits and strips spaces, dashes and bidi marks. */
export function normalizeId(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.codePointAt(0)! - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.codePointAt(0)! - 0x06f0))
    .replace(/[\s\u200f\u200e-]/g, '');
}

/** The governorate record for a two-digit code, or null when the code is not assigned. */
export function governorate(code: string): Governorate | null {
  return BY_CODE.get(code) ?? null;
}

export function isValidEgyptianId(input: string, asOf: Date = new Date()): boolean {
  return parseEgyptianId(input, asOf).valid;
}

/**
 * Reads a 14-digit Egyptian national ID.
 *
 * What it checks: the century digit, that digits 2–7 are a real calendar date
 * that is not in the future, that digits 8–9 are an assigned governorate code,
 * and that the serial digits are present. It does not check digit 14: Egypt
 * publishes no algorithm for it and the community schemes disagree, so the
 * digit is exposed as `checkDigit` and never decides validity.
 */
export function parseEgyptianId(input: string, asOf: Date = new Date()): EgyptianIdInfo {
  const id = normalizeId(input);
  const errors: string[] = [];
  const empty: EgyptianIdInfo = {
    valid: false,
    birthDate: null,
    age: null,
    gender: null,
    governorate: null,
    serial: null,
    checkDigit: null,
    errors,
  };

  if (!/^\d{14}$/.test(id)) {
    errors.push('الرقم القومي لازم يكون ١٤ رقماً');
    return empty;
  }

  const centuryDigit = Number(id[0]);
  let century: number | null = null;
  if (centuryDigit === 2) century = 1900;
  else if (centuryDigit === 3) century = 2000;
  else errors.push('أول رقم لازم يكون ٢ (مواليد ١٩٠٠–١٩٩٩) أو ٣ (مواليد ٢٠٠٠–٢٠٩٩)');

  const year = century === null ? null : century + Number(id.slice(1, 3));
  const month = Number(id.slice(3, 5));
  const day = Number(id.slice(5, 7));

  let birthDate: EgyptianIdInfo['birthDate'] = null;
  if (year !== null) {
    if (month < 1 || month > 12) {
      errors.push('الشهر في الأرقام ٤–٥ مش بين ١ و١٢');
    } else if (day < 1 || day > daysInMonth(year, month)) {
      errors.push(`اليوم في الأرقام ٦–٧ مش موجود في الشهر ${month} سنة ${year}`);
    } else {
      const candidate = { year, month, day };
      if (isAfter(candidate, asOf)) {
        errors.push('تاريخ الميلاد في المستقبل');
      } else {
        birthDate = candidate;
      }
    }
  }

  const governorateCode = id.slice(7, 9);
  const governorateRecord = governorate(governorateCode);
  if (!governorateRecord) errors.push(`كود المحافظة ${governorateCode} غير معروف`);

  const serial = id.slice(9, 13);
  const genderDigit = Number(id[12]);

  if (errors.length > 0) {
    return {
      ...empty,
      birthDate,
      age: birthDate === null ? null : ageFrom(birthDate, asOf),
      governorate: governorateRecord,
      serial,
      checkDigit: Number(id[13]),
    };
  }

  return {
    valid: true,
    birthDate,
    age: birthDate === null ? null : ageFrom(birthDate, asOf),
    gender: genderDigit % 2 === 1 ? 'male' : 'female',
    governorate: governorateRecord,
    serial,
    checkDigit: Number(id[13]),
    errors: [],
  };
}

/** Groups as 2 99 02 14 01 001 5, the way the fields are read out. */
export function formatEgyptianId(input: string): string {
  const id = normalizeId(input);
  if (id.length !== 14) return id;
  return [id.slice(0, 1), id.slice(1, 3), id.slice(3, 5), id.slice(5, 7), id.slice(7, 9), id.slice(9, 13), id.slice(13)].join(' ');
}

/** Hides the birth date and the serial: 2 99 02 14 **** *** 5 → 2 99 **** **** 01 *** 5 style mask. */
export function maskEgyptianId(input: string): string {
  const id = normalizeId(input);
  if (id.length !== 14) return id;
  return `${id.slice(0, 1)}${'*'.repeat(6)}${id.slice(7, 9)}${'*'.repeat(4)}${id[13]}`;
}

/** Builds a structurally valid number. It has no meaning beyond passing these checks. */
export function generateId(options: { gender?: EgyptianIdGender; birthDate?: { year: number; month: number; day: number }; governorate?: string; checkDigit?: number } = {}): string {
  const gender = options.gender ?? (Math.random() < 0.5 ? 'male' : 'female');
  const date = options.birthDate ?? {
    year: 1960 + Math.floor(Math.random() * 60),
    month: 1 + Math.floor(Math.random() * 12),
    day: 1 + Math.floor(Math.random() * 28),
  };
  const code = options.governorate ?? GOVERNORATES[Math.floor(Math.random() * (GOVERNORATES.length - 1))]!.code;
  const century = date.year >= 2000 ? 3 : 2;
  const serialBase = Math.floor(Math.random() * 500) * 2;
  const serial = serialBase + (gender === 'male' ? 1 : 0);
  const check = options.checkDigit ?? Math.floor(Math.random() * 10);
  return `${century}${String(date.year % 100).padStart(2, '0')}${String(date.month).padStart(2, '0')}${String(date.day).padStart(2, '0')}${code}${String(serial).padStart(4, '0')}${check}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function isAfter(date: { year: number; month: number; day: number }, asOf: Date): boolean {
  const value = Date.UTC(date.year, date.month - 1, date.day);
  const today = Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), asOf.getUTCDate());
  return value > today;
}

function ageFrom(birthDate: { year: number; month: number; day: number }, asOf: Date): number {
  let age = asOf.getUTCFullYear() - birthDate.year;
  const monthNow = asOf.getUTCMonth() + 1;
  if (monthNow < birthDate.month || (monthNow === birthDate.month && asOf.getUTCDate() < birthDate.day)) {
    age -= 1;
  }
  return age;
}
