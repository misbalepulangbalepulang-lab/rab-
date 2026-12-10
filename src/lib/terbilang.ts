const UNITS = [
  '',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'delapan',
  'sembilan',
  'sepuluh',
  'sebelas',
];

function terbilangRecursive(n: number): string {
  const num = Math.floor(Math.abs(n));
  if (num < 12) return UNITS[num];
  if (num < 20) return `${terbilangRecursive(num - 10)} belas`;
  if (num < 100) {
    const puluh = Math.floor(num / 10);
    const sisa = num % 10;
    return `${terbilangRecursive(puluh)} puluh${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
  }
  if (num < 200) {
    const sisa = num - 100;
    return `seratus${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
  }
  if (num < 1000) {
    const ratus = Math.floor(num / 100);
    const sisa = num % 100;
    return `${terbilangRecursive(ratus)} ratus${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
  }
  if (num < 2000) {
    const sisa = num - 1000;
    return `seribu${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
  }
  if (num < 1_000_000) {
    const ribu = Math.floor(num / 1000);
    const sisa = num % 1000;
    return `${terbilangRecursive(ribu)} ribu${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
  }
  if (num < 1_000_000_000) {
    const juta = Math.floor(num / 1_000_000);
    const sisa = num % 1_000_000;
    return `${terbilangRecursive(juta)} juta${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
  }
  if (num < 1_000_000_000_000) {
    const miliar = Math.floor(num / 1_000_000_000);
    const sisa = num % 1_000_000_000;
    return `${terbilangRecursive(miliar)} miliar${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
  }
  const triliun = Math.floor(num / 1_000_000_000_000);
  const sisa = num % 1_000_000_000_000;
  return `${terbilangRecursive(triliun)} triliun${sisa ? ` ${terbilangRecursive(sisa)}` : ''}`;
}

export function terbilangRupiah(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Nol rupiah';
  const words = terbilangRecursive(Math.round(amount)).replace(/\s+/g, ' ').trim();
  if (!words) return 'Nol rupiah';
  return words.charAt(0).toUpperCase() + words.slice(1) + ' rupiah';
}

export function formatRupiah(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
}

export function formatNumber(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function round2(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}

export function uid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
