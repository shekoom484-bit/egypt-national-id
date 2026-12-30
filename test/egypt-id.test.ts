import { describe, expect, it } from 'vitest';
import {
  GOVERNORATES,
  formatEgyptianId,
  generateId,
  governorate,
  isValidEgyptianId,
  maskEgyptianId,
  normalizeId,
  parseEgyptianId,
} from '../src/index.js';

const asOf = new Date('2026-12-30T00:00:00Z');

describe('structure', () => {
  it('reads the birth date, gender and governorate', () => {
    const id = generateId({ gender: 'male', birthDate: { year: 1995, month: 7, day: 14 }, governorate: '21' });
    const info = parseEgyptianId(id, asOf);
    expect(info.valid).toBe(true);
    expect(info.birthDate).toEqual({ year: 1995, month: 7, day: 14 });
    expect(info.gender).toBe('male');
    expect(info.governorate?.code).toBe('21');
    expect(info.governorate?.nameEn).toBe('Giza');
    expect(info.age).toBe(31);
    expect(info.errors).toEqual([]);
  });

  it('reads a 2000s birth with the century digit 3', () => {
    const id = generateId({ gender: 'female', birthDate: { year: 2004, month: 2, day: 29 }, governorate: '01' });
    const info = parseEgyptianId(id, asOf);
    expect(info.valid).toBe(true);
    expect(info.birthDate).toEqual({ year: 2004, month: 2, day: 29 });
    expect(info.gender).toBe('female');
    expect(info.age).toBe(22);
  });

  it('accepts a birth abroad code', () => {
    const id = generateId({ birthDate: { year: 1990, month: 1, day: 1 }, governorate: '88' });
    expect(parseEgyptianId(id, asOf).governorate?.name).toBe('خارج الجمهورية');
  });

  it('accepts Arabic-Indic digits', () => {
    const id = generateId({ birthDate: { year: 1988, month: 5, day: 5 }, governorate: '13' });
    const arabic = id.replace(/[0-9]/g, (digit) => String.fromCodePoint(0x0660 + Number(digit)));
    expect(normalizeId(arabic)).toBe(id);
    expect(isValidEgyptianId(arabic, asOf)).toBe(true);
  });
});

describe('rejections', () => {
  it('rejects a wrong length', () => {
    expect(parseEgyptianId('2990101123456', asOf).errors).toContain('الرقم القومي لازم يكون ١٤ رقماً');
  });

  it('rejects a century digit other than 2 or 3', () => {
    expect(isValidEgyptianId('19901011234567', asOf)).toBe(false);
    expect(parseEgyptianId('19901011234567', asOf).errors[0]).toContain('أول رقم');
  });

  it('rejects a date that does not exist', () => {
    const id = '29902301234567';
    expect(parseEgyptianId(id, asOf).valid).toBe(false);
    expect(parseEgyptianId(id, asOf).errors.join(' ')).toContain('اليوم');
  });

  it('rejects a birth date in the future', () => {
    const id = generateId({ birthDate: { year: 2030, month: 1, day: 1 } });
    expect(parseEgyptianId(id, asOf).errors).toContain('تاريخ الميلاد في المستقبل');
  });

  it('rejects an unassigned governorate code', () => {
    const id = `${generateId({ birthDate: { year: 1990, month: 1, day: 1 }, governorate: '01' }).slice(0, 7)}99${generateId().slice(9)}`;
    expect(parseEgyptianId(id, asOf).errors.join(' ')).toContain('كود المحافظة 99');
  });
});

describe('the check digit is reported, not enforced', () => {
  it('keeps the number valid whatever digit 14 is', () => {
    const base = generateId({ birthDate: { year: 1992, month: 3, day: 9 }, governorate: '12' }).slice(0, 13);
    const seen = new Set<number>();
    for (let digit = 0; digit <= 9; digit += 1) {
      const info = parseEgyptianId(`${base}${digit}`, asOf);
      expect(info.valid).toBe(true);
      seen.add(info.checkDigit!);
    }
    expect(seen.size).toBe(10);
  });
});

describe('formatting', () => {
  it('groups the fields', () => {
    expect(formatEgyptianId('29902140100115')).toBe('2 99 02 14 01 0011 5');
  });

  it('masks the birth date and the serial', () => {
    expect(maskEgyptianId('29902140100115')).toBe('2******01****5');
  });

  it('lists every governorate once', () => {
    const codes = GOVERNORATES.map((item) => item.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(governorate('88')?.nameEn).toBe('Born abroad');
    expect(governorate('05')).toBeNull();
  });
});
