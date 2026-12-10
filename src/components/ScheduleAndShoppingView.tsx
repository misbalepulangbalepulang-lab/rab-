import React, { useMemo, useState } from 'react';
import { CalendarDays, Plus, ReceiptText, Trash2 } from 'lucide-react';
import type { Invoice, InvoiceItem, ProjectWorkspace, WeeklyPlan } from '../types.ts';
import {
  computeWeeklyBreakdowns,
  getMaterialStockSummaries,
} from '../lib/calculations.ts';
import { formatNumber, formatRupiah, todayIso, uid } from '../lib/terbilang.ts';

interface ScheduleAndShoppingViewProps {
  mode: 'jadwal' | 'belanja';
  workspace: ProjectWorkspace;
  canManage: boolean;
  onSaveWeeklyPlan: (plan: WeeklyPlan) => void;
  onDeleteWeeklyPlan: (id: string) => void;
  onCreateInvoiceFromPlan: (inv: Invoice, items: InvoiceItem[]) => void;
}

export const ScheduleAndShoppingView: React.FC<ScheduleAndShoppingViewProps> = ({
  mode,
  workspace,
  canManage,
  onSaveWeeklyPlan,
  onDeleteWeeklyPlan,
  onCreateInvoiceFromPlan,
}) => {
  const [showAddPlan, setShowAddPlan] = useState(false);
  const [weekNumber, setWeekNumber] = useState(1);
  const [startDate, setStartDate] = useState(workspace.project.startDate || todayIso());
  const [endDate, setEndDate] = useState(todayIso());
  const [selectedRabId, setSelectedRabId] = useState(workspace.rabItems[0]?.id || '');
  const [plannedVol, setPlannedVol] = useState(workspace.rabItems[0]?.volume || 1);
  const [notes, setNotes] = useState('');

  const [groupBy, setGroupBy] = useState<'week' | 'supplier' | 'category' | 'priority'>('supplier');

  const weeklyBreakdowns = useMemo(() => computeWeeklyBreakdowns(workspace), [workspace]);
  const stockSummaries = useMemo(() => getMaterialStockSummaries(workspace), [workspace]);

  if (mode === 'jadwal') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Jadwal Pekerjaan &amp; Kebutuhan Mingguan</h1>
            <p className="text-xs text-slate-500">
              Jadwalkan item pekerjaan per minggu; sistem otomatis menghitung kebutuhan material, tenaga kerja (OH), dan dana mingguan.
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAddPlan(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Jadwalkan Pekerjaan</span>
            </button>
          )}
        </div>

        {weeklyBreakdowns.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            Belum ada jadwal mingguan. Klik "Jadwalkan Pekerjaan" untuk menyusun rencana Minggu 1, Minggu 2, dan seterusnya.
          </div>
        ) : (
          <div className="space-y-5">
            {weeklyBreakdowns.map((wb) => (
              <section key={wb.weekNumber} className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <CalendarDays className="h-4 w-4 text-emerald-700" />
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">Minggu {wb.weekNumber}</h2>
                      <div className="text-xs text-slate-500">
                        {wb.startDate} s/d {wb.endDate} · {wb.items.length} item pekerjaan
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">
                      Material {formatRupiah(wb.materialCost)} · Upah {formatRupiah(wb.laborCost)}
                    </div>
                    <div className="tabular-nums text-base font-bold text-emerald-700">
                      Kebutuhan Dana: {formatRupiah(wb.totalCost)}
                    </div>
                  </div>
                </div>

                {/* Work Items in Week */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-1.5 pr-3">Kode</th>
                        <th className="py-1.5 pr-3">Pekerjaan Terjadwal</th>
                        <th className="py-1.5 pr-3 text-right">Volume Rencana</th>
                        <th className="py-1.5 pr-3 text-right">Total Biaya</th>
                        <th className="py-1.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {wb.items.map((it) => (
                        <tr key={it.planId}>
                          <td className="py-2 pr-3 tabular-nums text-slate-500">{it.code}</td>
                          <td className="py-2 pr-3 font-medium text-slate-900">{it.name}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">
                            {formatNumber(it.plannedVolume)} {it.unit}
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums font-semibold">
                            {formatRupiah(it.totalPrice)}
                          </td>
                          <td className="py-2 text-right">
                            {canManage && (
                              <button
                                type="button"
                                onClick={() => onDeleteWeeklyPlan(it.planId)}
                                className="text-slate-400 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Auto-calculated Material & Labor Needs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-700 mb-2">
                      Kebutuhan Material Minggu {wb.weekNumber}
                    </h3>
                    <div className="divide-y divide-slate-100 text-xs">
                      {wb.materials.map((m) => (
                        <div key={m.materialId} className="flex justify-between py-1.5">
                          <span className="text-slate-700">{m.name}</span>
                          <span className="tabular-nums font-medium text-slate-900">
                            {formatNumber(m.qty)} {m.unit} ({formatRupiah(m.totalPrice)})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-slate-700 mb-2">
                      Kebutuhan Tenaga Kerja Minggu {wb.weekNumber}
                    </h3>
                    <div className="divide-y divide-slate-100 text-xs">
                      {wb.labors.map((l) => (
                        <div key={l.laborId} className="flex justify-between py-1.5">
                          <span className="text-slate-700">{l.name}</span>
                          <span className="tabular-nums font-medium text-slate-900">
                            {formatNumber(l.oh)} OH ({formatRupiah(l.totalPrice)})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Add Weekly Plan Modal */}
        {showAddPlan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedRabId) return;
                onSaveWeeklyPlan({
                  id: uid('wp'),
                  projectId: workspace.project.id,
                  weekNumber: Math.max(1, weekNumber),
                  startDate,
                  endDate,
                  rabItemId: selectedRabId,
                  plannedVolume: Math.max(0, plannedVol),
                  notes,
                });
                setShowAddPlan(false);
              }}
              className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
            >
              <h3 className="text-base font-bold text-slate-900">Jadwalkan Pekerjaan Mingguan</h3>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Minggu Ke-</label>
                  <input
                    type="number"
                    min={1}
                    value={weekNumber}
                    onChange={(e) => setWeekNumber(Math.max(1, Number(e.target.value)))}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Mulai</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-md border border-slate-200 px-2 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Selesai</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-md border border-slate-200 px-2 py-2 text-xs" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Item Pekerjaan RAB</label>
                <select
                  value={selectedRabId}
                  onChange={(e) => {
                    setSelectedRabId(e.target.value);
                    const found = workspace.rabItems.find((r) => r.id === e.target.value);
                    if (found) setPlannedVol(found.volume);
                  }}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {workspace.rabItems.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.name} ({formatNumber(r.volume)} {r.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Volume Target Minggu Ini</label>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  value={plannedVol}
                  onChange={(e) => setPlannedVol(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
                <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddPlan(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
                <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Simpan Jadwal</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // mode === 'belanja'
  const groupedShopping = (() => {
    const map = new Map<string, { title: string; supplierId?: string; items: typeof stockSummaries }>();
    for (const s of stockSummaries) {
      const req = workspace.materialRequirements.find((r) => r.materialId === s.materialId);
      let key = s.supplierName;
      let title = `Supplier: ${s.supplierName}`;
      if (groupBy === 'week') {
        const wk = req?.weekNumber ?? 1;
        key = `W${wk}`;
        title = `Kebutuhan Minggu ${wk}`;
      } else if (groupBy === 'category') {
        key = s.category;
        title = `Kategori: ${s.category}`;
      } else if (groupBy === 'priority') {
        key = s.priority;
        title = `Prioritas: ${s.priority}`;
      }
      const grp = map.get(key) || { title, supplierId: s.supplierId, items: [] };
      grp.items.push(s);
      map.set(key, grp);
    }
    return Array.from(map.values());
  })();

  const handleGenerateInvoice = (groupTitle: string, supplierId: string | undefined, items: typeof stockSummaries) => {
    const sup = workspace.suppliers.find((s) => s.id === supplierId);
    const invId = uid('inv');
    const now = todayIso();
    const invItems: InvoiceItem[] = items
      .filter((it) => it.shortageQty > 0 || it.requiredQty > 0)
      .map((it) => {
        const qty = it.shortageQty > 0 ? it.shortageQty : it.requiredQty;
        return {
          id: uid('ii'),
          projectId: workspace.project.id,
          invoiceId: invId,
          materialId: it.materialId,
          materialName: it.name,
          qty,
          unit: it.unit,
          unitPrice: it.unitPrice,
          totalPrice: Math.round(qty * it.unitPrice),
        };
      });
    const subtotal = invItems.reduce((a, b) => a + b.totalPrice, 0);
    const inv: Invoice = {
      id: invId,
      projectId: workspace.project.id,
      invoiceNumber: `INV-${String(workspace.invoices.length + 1).padStart(3, '0')}/${now.slice(0, 4)}`,
      date: now,
      storeName: sup?.name || 'Toko Material Bangunan',
      storeAddress: sup?.address || workspace.project.location,
      buyerName: workspace.project.schoolName || workspace.project.name,
      subtotal,
      discount: 0,
      shipping: 0,
      tax: 0,
      grandTotal: subtotal,
      status: 'Belum Direkap',
      supplierRep: sup?.name || 'Supplier',
      receiverRep: workspace.project.picName || 'Pelaksana',
      notes: `Dibuat otomatis dari Rencana Belanja (${groupTitle})`,
      updatedAt: now,
    };
    onCreateInvoiceFromPlan(inv, invItems);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Rencana Belanja Material Proyek</h1>
          <p className="text-xs text-slate-500">
            Rekap otomatis seluruh material RAB yang belum dibeli atau perlu dipesan, dikelompokkan berdasarkan minggu, supplier, kategori, atau prioritas.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'supplier', label: 'Supplier' },
            { id: 'week', label: 'Minggu' },
            { id: 'category', label: 'Kategori' },
            { id: 'priority', label: 'Prioritas' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGroupBy(tab.id as typeof groupBy)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                groupBy === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {groupedShopping.map((grp) => {
          const groupTotal = grp.items.reduce(
            (acc, it) => acc + Math.round((it.shortageQty > 0 ? it.shortageQty : it.requiredQty) * it.unitPrice),
            0,
          );
          return (
            <section key={grp.title} className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{grp.title}</h2>
                  <div className="text-xs text-slate-500">
                    {grp.items.length} jenis material · Estimasi belanja sisa kebutuhan: {formatRupiah(groupTotal)}
                  </div>
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleGenerateInvoice(grp.title, grp.supplierId, grp.items)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                  >
                    <ReceiptText className="h-3.5 w-3.5" />
                    <span>Buat Nota / Faktur</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-3 font-semibold">Material</th>
                      <th className="py-2 pr-3 text-right font-semibold">Kebutuhan Total</th>
                      <th className="py-2 pr-3 text-right font-semibold">Sisa Perlu Dibeli</th>
                      <th className="py-2 pr-3 font-semibold">Satuan</th>
                      <th className="py-2 pr-3 text-right font-semibold">Harga Satuan</th>
                      <th className="py-2 text-right font-semibold">Estimasi Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {grp.items.map((it) => {
                      const toBuy = it.shortageQty > 0 ? it.shortageQty : it.requiredQty;
                      return (
                        <tr key={it.materialId}>
                          <td className="py-2 pr-3 font-medium text-slate-900">{it.name}</td>
                          <td className="py-2 pr-3 text-right tabular-nums text-slate-600">{formatNumber(it.requiredQty)}</td>
                          <td className="py-2 pr-3 text-right tabular-nums font-semibold text-amber-700">{formatNumber(it.shortageQty)}</td>
                          <td className="py-2 pr-3 text-slate-600">{it.unit}</td>
                          <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(it.unitPrice)}</td>
                          <td className="py-2 text-right tabular-nums font-semibold text-slate-900">
                            {formatRupiah(Math.round(toBuy * it.unitPrice))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
