import React, { useMemo, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import type { ProjectWorkspace } from '../types.ts';
import { getMaterialPriceMap } from '../lib/calculations.ts';
import { formatNumber, formatRupiah } from '../lib/terbilang.ts';

export type NavTab =
  | 'dashboard'
  | 'proyek'
  | 'survey'
  | 'kerusakan'
  | 'rab'
  | 'analisa'
  | 'material'
  | 'tenaga'
  | 'jadwal'
  | 'belanja'
  | 'pembelian'
  | 'nota'
  | 'stok'
  | 'progres'
  | 'realisasi'
  | 'spj'
  | 'laporan'
  | 'kalkulator'
  | 'pengaturan';

interface SmartSearchModalProps {
  open: boolean;
  onClose: () => void;
  workspace: ProjectWorkspace;
  onNavigate: (tab: NavTab) => void;
}

export const SmartSearchModal: React.FC<SmartSearchModalProps> = ({
  open,
  onClose,
  workspace,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const priceMap = useMemo(() => getMaterialPriceMap(workspace), [workspace]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const workItems = workspace.workItems.filter(
      (w) => w.name.toLowerCase().includes(q) || w.code.toLowerCase().includes(q),
    );
    const materials = workspace.materials.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q),
    );
    const rabItems = workspace.rabItems.filter(
      (r) => r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q),
    );
    const purchases = workspace.purchases.filter(
      (p) =>
        p.notes.toLowerCase().includes(q) ||
        p.invoiceNumber.toLowerCase().includes(q) ||
        workspace.purchaseItems.some(
          (pi) =>
            pi.purchaseId === p.id &&
            workspace.materials.find((m) => m.id === pi.materialId)?.name.toLowerCase().includes(q),
        ),
    );
    const progress = workspace.progressRecords.filter((pr) => {
      const rab = workspace.rabItems.find((r) => r.id === pr.rabItemId);
      return (
        pr.notes.toLowerCase().includes(q) ||
        (rab && rab.name.toLowerCase().includes(q))
      );
    });
    const assessments = workspace.damageAssessments.filter(
      (da) =>
        da.componentName.toLowerCase().includes(q) ||
        da.componentGroup.toLowerCase().includes(q) ||
        da.notes.toLowerCase().includes(q),
    );

    return { workItems, materials, rabItems, purchases, progress, assessments };
  }, [query, workspace]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-16">
      <div className="w-full max-w-3xl rounded-lg border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pencarian cepat seluruh proyek (contoh: plafond, keramik, semen, kusen, atap)..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup pencarian"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-4 space-y-5">
          {!results ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Ketik kata kunci seperti <span className="font-semibold text-slate-700">"plafond"</span>,{' '}
              <span className="font-semibold text-slate-700">"keramik"</span>, atau{' '}
              <span className="font-semibold text-slate-700">"atap"</span> untuk menelusuri pekerjaan,
              material, harga, RAB, pembelian, dan progres sekaligus.
            </div>
          ) : (
            <>
              <SearchSection
                title="Survey & Kerusakan Komponen"
                count={results.assessments.length}
                onGo={() => {
                  onNavigate('kerusakan');
                  onClose();
                }}
              >
                {results.assessments.slice(0, 5).map((da) => (
                  <div key={da.id} className="flex items-center justify-between py-1.5 text-xs">
                    <span className="text-slate-800">
                      {da.componentGroup} · {da.componentName} ({da.conditionStatus})
                    </span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {da.damagePercent}% · {formatNumber(da.rehabQty)} {da.unit}
                    </span>
                  </div>
                ))}
              </SearchSection>

              <SearchSection
                title="Item Pekerjaan & Analisa (AHSP)"
                count={results.workItems.length}
                onGo={() => {
                  onNavigate('analisa');
                  onClose();
                }}
              >
                {results.workItems.slice(0, 5).map((w) => (
                  <div key={w.id} className="flex items-center justify-between py-1.5 text-xs">
                    <span className="text-slate-800">
                      <span className="tabular-nums text-slate-500 mr-2">{w.code}</span>
                      {w.name}
                    </span>
                    <span className="text-slate-500">{w.unit}</span>
                  </div>
                ))}
              </SearchSection>

              <SearchSection
                title="Material & Harga Satuan"
                count={results.materials.length}
                onGo={() => {
                  onNavigate('material');
                  onClose();
                }}
              >
                {results.materials.slice(0, 5).map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-1.5 text-xs">
                    <span className="text-slate-800">
                      <span className="tabular-nums text-slate-500 mr-2">{m.code}</span>
                      {m.name}
                    </span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatRupiah(priceMap.get(m.id) ?? m.defaultPrice)} / {m.unit}
                    </span>
                  </div>
                ))}
              </SearchSection>

              <SearchSection
                title="Item RAB Terkait"
                count={results.rabItems.length}
                onGo={() => {
                  onNavigate('rab');
                  onClose();
                }}
              >
                {results.rabItems.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-1.5 text-xs">
                    <span className="text-slate-800 truncate pr-4">
                      {r.code} · {r.name}
                    </span>
                    <span className="tabular-nums font-semibold text-emerald-700 shrink-0">
                      {formatNumber(r.volume)} {r.unit} · {formatRupiah(r.totalPrice)}
                    </span>
                  </div>
                ))}
              </SearchSection>

              <SearchSection
                title="Pembelian & Nota"
                count={results.purchases.length}
                onGo={() => {
                  onNavigate('pembelian');
                  onClose();
                }}
              >
                {results.purchases.slice(0, 5).map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-1.5 text-xs">
                    <span className="text-slate-800">
                      {p.invoiceNumber} · {p.notes}
                    </span>
                    <span className="tabular-nums font-medium text-slate-900">
                      {formatRupiah(p.totalAmount)}
                    </span>
                  </div>
                ))}
              </SearchSection>

              <SearchSection
                title="Progres Pelaksanaan"
                count={results.progress.length}
                onGo={() => {
                  onNavigate('progres');
                  onClose();
                }}
              >
                {results.progress.slice(0, 5).map((pr) => {
                  const rab = workspace.rabItems.find((r) => r.id === pr.rabItemId);
                  return (
                    <div key={pr.id} className="flex items-center justify-between py-1.5 text-xs">
                      <span className="text-slate-800 truncate pr-4">{rab?.name || pr.notes}</span>
                      <span className="tabular-nums font-semibold text-slate-900">{pr.percentage}%</span>
                    </div>
                  );
                })}
              </SearchSection>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const SearchSection: React.FC<{
  title: string;
  count: number;
  onGo: () => void;
  children: React.ReactNode;
}> = ({ title, count, onGo, children }) => {
  if (count === 0) return null;
  return (
    <div className="border-b border-slate-100 pb-3 last:border-b-0">
      <div className="flex items-center justify-between mb-1.5">
        <h4 className="text-xs font-semibold text-slate-500">
          {title} ({count})
        </h4>
        <button
          type="button"
          onClick={onGo}
          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
        >
          <span>Buka Modul</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
      <div className="divide-y divide-slate-100">{children}</div>
    </div>
  );
};
