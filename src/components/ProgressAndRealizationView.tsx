import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Expense, ProgressRecord, ProjectWorkspace } from '../types.ts';
import { computeDashboardMetrics } from '../lib/calculations.ts';
import { formatNumber, formatRupiah, round2, todayIso, uid } from '../lib/terbilang.ts';

interface ProgressAndRealizationViewProps {
  mode: 'progres' | 'realisasi';
  workspace: ProjectWorkspace;
  canManage: boolean;
  canEditProgress: boolean;
  onSaveProgress: (p: ProgressRecord) => void;
  onSaveExpense: (e: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

export const ProgressAndRealizationView: React.FC<ProgressAndRealizationViewProps> = ({
  mode,
  workspace,
  canManage,
  canEditProgress,
  onSaveProgress,
  onSaveExpense,
  onDeleteExpense,
}) => {
  const metrics = useMemo(() => computeDashboardMetrics(workspace), [workspace]);

  // Progress modal
  const [progModal, setProgModal] = useState<{
    rabItemId: string;
    name: string;
    unit: string;
    targetVolume: number;
    actualVolume: number;
    date: string;
    photoRef: string;
    notes: string;
    existingId?: string;
  } | null>(null);

  // Expense modal
  const [showExpModal, setShowExpModal] = useState(false);
  const [expDate, setExpDate] = useState(todayIso());
  const [expCat, setExpCat] = useState('Upah Tenaga Kerja');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState(0);
  const [expMethod, setExpMethod] = useState('Tunai');
  const [expInv, setExpInv] = useState('');
  const [expNotes, setExpNotes] = useState('');

  if (mode === 'progres') {
    const progMap = new Map<string, ProgressRecord>();
    for (const p of workspace.progressRecords) {
      progMap.set(p.rabItemId, p);
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Progres Pelaksanaan Pekerjaan</h1>
            <p className="text-xs text-slate-500">
              Catat realisasi volume fisik untuk setiap item RAB dan pantau persentase capaian proyek.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-right">
            <div className="text-[11px] text-slate-500">Progres Fisik Total</div>
            <div className="tabular-nums text-lg font-bold text-emerald-700">
              {formatNumber(metrics.overallProgressPct, 1)}%
            </div>
          </div>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Kode &amp; Uraian Pekerjaan</th>
                  <th className="py-2 pr-3 text-right font-semibold">Target Vol.</th>
                  <th className="py-2 pr-3 text-right font-semibold">Realisasi Vol.</th>
                  <th className="py-2 pr-3 font-semibold w-44">Progress Bar</th>
                  <th className="py-2 pr-3 font-semibold">Tanggal Update</th>
                  <th className="py-2 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workspace.rabItems.map((rab) => {
                  const pr = progMap.get(rab.id);
                  const actual = pr?.actualVolume ?? 0;
                  const pct = rab.volume > 0 ? Math.min(100, round2((actual / rab.volume) * 100)) : 0;
                  return (
                    <tr key={rab.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900">
                          <span className="tabular-nums text-slate-500 mr-1.5">{rab.code}</span>
                          {rab.name}
                        </div>
                        <div className="text-[11px] text-slate-500">{pr?.notes || 'Belum ada catatan progres'}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">
                        {formatNumber(rab.volume)} {rab.unit}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums font-semibold text-emerald-700">
                        {formatNumber(actual)} {rab.unit}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 rounded-xs bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full transition-all ${pct >= 100 ? 'bg-emerald-700' : 'bg-slate-700'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="tabular-nums text-[11px] font-bold w-11 text-right">
                            {formatNumber(pct, 0)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-slate-500">{pr?.date || '-'}</td>
                      <td className="py-2.5 text-right">
                        {canEditProgress && (
                          <button
                            type="button"
                            onClick={() =>
                              setProgModal({
                                rabItemId: rab.id,
                                name: rab.name,
                                unit: rab.unit,
                                targetVolume: rab.volume,
                                actualVolume: actual,
                                date: pr?.date || todayIso(),
                                photoRef: pr?.photoRef || '',
                                notes: pr?.notes || '',
                                existingId: pr?.id,
                              })
                            }
                            className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Update
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {progModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const actual = Math.max(0, progModal.actualVolume);
                const pct =
                  progModal.targetVolume > 0
                    ? Math.min(100, round2((actual / progModal.targetVolume) * 100))
                    : 0;
                onSaveProgress({
                  id: progModal.existingId || uid('prg'),
                  projectId: workspace.project.id,
                  rabItemId: progModal.rabItemId,
                  date: progModal.date,
                  targetVolume: progModal.targetVolume,
                  actualVolume: actual,
                  percentage: pct,
                  photoRef: progModal.photoRef,
                  notes: progModal.notes,
                });
                setProgModal(null);
              }}
              className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
            >
              <h3 className="text-base font-bold text-slate-900">Update Progres Pekerjaan</h3>
              <div className="text-xs font-medium text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                {progModal.name} (Target: {formatNumber(progModal.targetVolume)} {progModal.unit})
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Realisasi Volume ({progModal.unit})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={progModal.actualVolume}
                    onChange={(e) =>
                      setProgModal({ ...progModal, actualVolume: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={progModal.date}
                    onChange={(e) => setProgModal({ ...progModal, date: e.target.value })}
                    className="w-full rounded border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nomor Ref. Foto Dokumentasi</label>
                <input
                  type="text"
                  value={progModal.photoRef}
                  onChange={(e) => setProgModal({ ...progModal, photoRef: e.target.value })}
                  placeholder="DOK-004/PR/2026"
                  className="w-full rounded border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Keterangan Lapangan</label>
                <input
                  type="text"
                  value={progModal.notes}
                  onChange={(e) => setProgModal({ ...progModal, notes: e.target.value })}
                  className="w-full rounded border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setProgModal(null)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
                <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Simpan Progres</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // mode === 'realisasi'
  const refBudget =
    workspace.project.budgetValue > 0 ? workspace.project.budgetValue : metrics.totalRab;
  const pctUsed = refBudget > 0 ? round2((metrics.totalRealization / refBudget) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Realisasi Anggaran &amp; Pengeluaran</h1>
          <p className="text-xs text-slate-500">
            Perbandingan rencana anggaran (RAB/Pagu) dengan realisasi pembelian material dan pengeluaran upah/operasional.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setShowExpModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Catat Pengeluaran Upah / Ops</span>
          </button>
        )}
      </div>

      {/* Budget Realization Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Rencana (Pagu / RAB)</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">{formatRupiah(refBudget)}</div>
          <div className="text-[11px] text-slate-500">RAB Terhitung: {formatRupiah(metrics.totalRab)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Total Realisasi</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">{formatRupiah(metrics.totalRealization)}</div>
          <div className="text-[11px] text-slate-500">{formatNumber(pctUsed, 1)}% dari pagu</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Selisih / Sisa Dana</div>
          <div className={`mt-1 tabular-nums text-lg font-bold ${metrics.remainingBudget < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
            {formatRupiah(metrics.remainingBudget)}
          </div>
          <div className="text-[11px] text-slate-500">Sisa alokasi tersedia</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Status Anggaran</div>
          <div
            className={`mt-1 text-lg font-bold ${
              metrics.budgetStatus === 'OVER BUDGET'
                ? 'text-red-700'
                : metrics.budgetStatus === 'ON BUDGET'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {metrics.budgetStatus}
          </div>
          <div className="text-[11px] text-slate-500">Evaluasi otomatis real-time</div>
        </div>
      </div>

      {/* Combined Ledger Table */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Rincian Pengeluaran Upah &amp; Operasional ({workspace.expenses.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Tanggal</th>
                <th className="py-2 pr-3 font-semibold">Kategori</th>
                <th className="py-2 pr-3 font-semibold">Uraian Pengeluaran</th>
                <th className="py-2 pr-3 font-semibold">No. Bukti</th>
                <th className="py-2 pr-3 font-semibold">Metode</th>
                <th className="py-2 pr-3 text-right font-semibold">Jumlah (Rp)</th>
                <th className="py-2 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workspace.expenses.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3 tabular-nums text-slate-600">{e.date}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-700">{e.category}</td>
                  <td className="py-2.5 pr-3 text-slate-900">{e.description}</td>
                  <td className="py-2.5 pr-3 tabular-nums text-slate-600">{e.invoiceNumber || '-'}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{e.paymentMethod}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums font-bold text-slate-900">
                    {formatRupiah(e.amount)}
                  </td>
                  <td className="py-2.5 text-right">
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(e.id)}
                        className="p-1 text-slate-400 hover:text-red-700"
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
      </section>

      {showExpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!expDesc.trim() || expAmount <= 0) return;
              onSaveExpense({
                id: uid('exp'),
                projectId: workspace.project.id,
                date: expDate,
                category: expCat,
                description: expDesc.trim(),
                amount: expAmount,
                paymentMethod: expMethod,
                invoiceNumber: expInv,
                rabItemId: '',
                notes: expNotes,
              });
              setShowExpModal(false);
              setExpDesc('');
              setExpAmount(0);
            }}
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-900">Catat Pengeluaran Baru</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm">
                  <option value="Upah Tenaga Kerja">Upah Tenaga Kerja</option>
                  <option value="Operasional & Transportasi">Operasional &amp; Transportasi</option>
                  <option value="Sewa Alat Kerja">Sewa Alat Kerja</option>
                  <option value="Pengeluaran Lainnya">Pengeluaran Lainnya</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Uraian Pengeluaran *</label>
              <input type="text" required value={expDesc} onChange={(e) => setExpDesc(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nominal (Rp) *</label>
                <input type="number" min={1} required value={expAmount} onChange={(e) => setExpAmount(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Metode</label>
                <select value={expMethod} onChange={(e) => setExpMethod(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm">
                  <option value="Tunai">Tunai</option>
                  <option value="Transfer Bank">Transfer Bank</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nomor Kuitansi / Bukti</label>
              <input type="text" value={expInv} onChange={(e) => setExpInv(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
              <input type="text" value={expNotes} onChange={(e) => setExpNotes(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowExpModal(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
              <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Simpan</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
