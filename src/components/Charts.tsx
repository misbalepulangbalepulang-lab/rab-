import React from 'react';
import { formatRupiah, formatNumber } from '../lib/terbilang.ts';

interface BarPairDatum {
  label: string;
  a: number;
  b: number;
}

export const PairedBarChart: React.FC<{
  data: BarPairDatum[];
  labelA: string;
  labelB: string;
  colorA?: string;
  colorB?: string;
}> = ({ data, labelA, labelB, colorA = '#047857', colorB = '#0f172a' }) => {
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  if (data.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Belum ada data grafik mingguan. Tambahkan jadwal mingguan terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: colorA }} />
          <span>{labelA}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: colorB }} />
          <span>{labelB}</span>
        </div>
      </div>

      <div className="space-y-3">
        {data.map((d) => {
          const pctA = Math.min(100, Math.round((d.a / maxVal) * 100));
          const pctB = Math.min(100, Math.round((d.b / maxVal) * 100));
          return (
            <div key={d.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{d.label}</span>
                <span className="tabular-nums text-slate-600">
                  {formatRupiah(d.a)} / {formatRupiah(d.b)}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full rounded-xs bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-xs transition-all duration-300" style={{ width: `${pctA}%`, backgroundColor: colorA }} />
                </div>
                <div className="h-2 w-full rounded-xs bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-xs transition-all duration-300" style={{ width: `${pctB}%`, backgroundColor: colorB }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const HorizontalDistributionChart: React.FC<{
  items: Array<{ label: string; value: number; formattedValue: string; color?: string }>;
}> = ({ items }) => {
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  if (items.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Belum ada rincian data untuk ditampilkan.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.min(100, Math.round((item.value / maxVal) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-slate-700">{item.label}</span>
              <span className="shrink-0 tabular-nums text-slate-900 font-medium">{item.formattedValue}</span>
            </div>
            <div className="h-2 w-full rounded-xs bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-xs transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: item.color || '#047857' }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const DonutSplitChart: React.FC<{
  primaryLabel: string;
  primaryValue: number;
  secondaryLabel: string;
  secondaryValue: number;
  primaryColor?: string;
  secondaryColor?: string;
}> = ({
  primaryLabel,
  primaryValue,
  secondaryLabel,
  secondaryValue,
  primaryColor = '#047857',
  secondaryColor = '#334155',
}) => {
  const total = Math.max(1, primaryValue + secondaryValue);
  const pPct = Math.round((primaryValue / total) * 100);
  const sPct = 100 - pPct;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const primaryDash = (pPct / 100) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={secondaryColor}
            strokeWidth="18"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={primaryColor}
            strokeWidth="18"
            strokeDasharray={`${primaryDash} ${circumference}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="tabular-nums text-lg font-bold text-slate-900">{pPct}%</span>
          <span className="text-[11px] text-slate-500">Material</span>
        </div>
      </div>

      <div className="flex-1 space-y-3 w-full">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: primaryColor }} />
            <span>{primaryLabel} ({formatNumber(pPct, 0)}%)</span>
          </div>
          <span className="tabular-nums text-xs font-semibold text-slate-900">
            {formatRupiah(primaryValue)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: secondaryColor }} />
            <span>{secondaryLabel} ({formatNumber(sPct, 0)}%)</span>
          </div>
          <span className="tabular-nums text-xs font-semibold text-slate-900">
            {formatRupiah(secondaryValue)}
          </span>
        </div>
      </div>
    </div>
  );
};
