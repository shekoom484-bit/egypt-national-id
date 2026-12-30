import { formatEgyptianId, generateId, parseEgyptianId } from '../dist/index.js';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const input = $<HTMLInputElement>('id');
const status = $('status');
const errors = $('errors');
const facts = $('facts');
const arabic = (value: string | number) =>
  String(value).replace(/[0-9]/g, (digit) => String.fromCodePoint(0x0660 + Number(digit)));

function render(): void {
  const info = parseEgyptianId(input.value);
  if (!info.valid) {
    status.textContent = info.errors.length > 0 ? 'غير صالح' : 'اكتب الرقم';
    status.className = 'status bad';
    errors.innerHTML = info.errors.map((reason) => `<li>${reason}</li>`).join('');
    facts.innerHTML = '';
    return;
  }

  status.textContent = 'رقم قومي صالح البنية';
  status.className = 'status ok';
  errors.innerHTML = '';

  const { year, month, day } = info.birthDate!;
  const items = [
    `<span class="fact">الميلاد: <b>${arabic(day)}/${arabic(month)}/${arabic(year)}</b></span>`,
    `<span class="fact">العمر: <b>${arabic(info.age!)} سنة</b></span>`,
    `<span class="fact">النوع: <b>${info.gender === 'male' ? 'ذكر' : 'أنثى'}</b></span>`,
    `<span class="fact">المحافظة: <b>${info.governorate!.name}</b> (${arabic(info.governorate!.code)})</span>`,
    `<span class="fact">بالصيغة: <b dir="ltr">${formatEgyptianId(input.value)}</b></span>`,
    `<span class="fact">رقم التحقق: <b>${arabic(info.checkDigit!)}</b> <span class="muted">(غير مُتحقق منه)</span></span>`,
  ];
  facts.innerHTML = items.join('');
}

$('sample').addEventListener('click', () => {
  input.value = generateId();
  render();
});

input.addEventListener('input', render);
render();
