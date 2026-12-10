import React, { useMemo, useState } from 'react';
import { Download, Plus, Printer, Trash2, Upload } from 'lucide-react';
import type { ProjectWorkspace, RabItem } from '../types.ts';
import { computeDashboardMetrics, computeWorkUnitPrice } from '../lib/calculations.ts';
import { exportRabToExcel, parseRabExcel } from '../lib/excel.ts';
import { formatNumber, formatRupiah, todayIso, uid } from '../lib/terbilang.ts';

interface RabViewProps {
  workspace: ProjectWorkspace;
  canManage: boolean;
  onSaveRabItem: (item: RabItem) => void;
  onDeleteRabItem: (id: string) => void;
  onImportRabItems: (items: RabItem[]) => void;
}

export const RabView: React.FC<RabViewProps> = ({
  workspace,
  canManage,
  onSaveRabItem,
  onDeleteRabItem,
  onImportRabItems,
}) => {
  const [viewMode, setViewMode] = useState<'detail' | 'rekap' | 'ruang'>('detail');
  const [workTypeFilter, setWorkTypeFilter] = useState<'ALL' | 'REHAB' | 'NEW'>('ALL');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const [newWorkId, setNewWorkId] = useState(workspace.workItems[0]?.id || '');
  const [newRoomId, setNewRoomId] = useState(workspace.rooms[0]?.id || '');
  const [newVolume, setNewVolume] = useState(1);
  const [newWorkType, setNewWorkType] = useState<'REHAB' | 'NEW'>('REHAB');
  const [newNotes, setNewNotes] = useState('');

  const catMap = useMemo(
    () => new Map(workspace.workCategories.map((c) => [c.code, c.name])),
    [workspace.workCategories],
  );
  const roomMap = useMemo(
    () => new Map(workspace.rooms.map((r) => [r.id, r])),
    [workspace.rooms],
  );
  const buildingMap = useMemo(
    () => new Map(workspace.buildings.map((b) => [b.id, b])),
    [workspace.buildings],
  );

  const filteredItems = useMemo(() => {
    return workspace.rabItems.filter((item) => {
      if (workTypeFilter !== 'ALL' && item.workType !== workTypeFilter) return false;
      if (catFilter !== 'ALL' && item.categoryCode !== catFilter) return false;
      return true;
    });
  }, [workspace.rabItems, workTypeFilter, catFilter]);

  const totals = useMemo(() => {
    let mat = 0;
    let lab = 0;
    let grand = 0;
    for (const r of filteredItems) {
      mat += Math.round(r.volume * r.materialUnitCost);
      lab += Math.round(r.volume * r.laborUnitCost);
      grand += r.totalPrice;
    }
    return { mat, lab, grand };
  }, [filteredItems]);

  const metrics = useMemo(() => computeDashboardMetrics(workspace), [workspace]);

  // Grouped by Room/Building
  const byRoom = useMemo(() => {
    const groups = new Map<
      string,
      { roomName: string; buildingName: string; items: RabItem[]; total: number }
    >();
    for (const item of filteredItems) {
      const rm = roomMap.get(item.roomId);
      const bld = buildingMap.get(rm?.buildingId || item.buildingId);
      const key = item.roomId || 'umum';
      const entry = groups.get(key) || {
        roomName: rm?.name || 'Pekerjaan Umum / Proyek',
        buildingName: bld?.name || 'Umum',
        items: [],
        total: 0,
      };
      entry.items.push(item);
      entry.total += item.totalPrice;
      groups.set(key, entry);
    }
    return Array.from(groups.values());
  }, [filteredItems, roomMap, buildingMap]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const work = workspace.workItems.find((w) => w.id === newWorkId);
    if (!work) return;
    const vol = Math.max(0, Number(newVolume) || 0);
    if (vol <= 0) return;
    const room = roomMap.get(newRoomId);
    const bd = computeWorkUnitPrice(workspace, work.id);

    onSaveRabItem({
      id: uid('rab'),
      projectId: workspace.project.id,
      buildingId: room?.buildingId || workspace.buildings[0]?.id || '',
      roomId: room?.id || '',
      assessmentId: '',
      workItemId: work.id,
      categoryCode: work.categoryCode,
      code: work.code,
      name: `${work.name}${room ? ` (${room.name})` : ''}`,
      workType: newWorkType,
      isDemolition: work.isDemolition,
      volume: vol,
      unit: work.unit,
      materialUnitCost: bd.materialUnitCost,
      laborUnitCost: bd.laborUnitCost,
      unitPrice: bd.unitPrice,
      totalPrice: Math.round(vol * bd.unitPrice),
      manualVolume: true,
      notes: newNotes,
      updatedAt: todayIso(),
    });
    setShowAdd(false);
    setNewNotes('');
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await parseRabExcel(file, workspace);
    if (parsed.length > 0) {
      onImportRabItems(parsed);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Rencana Anggaran Biaya (RAB) Otomatis
          </h1>
          <p className="text-xs text-slate-500">
            Item pembongkaran dan pemasangan dihitung otomatis dari survey kerusakan serta analisa harga satuan (AHSP).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <>
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>Import Excel</span>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImportExcel} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Item RAB</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => exportRabToExcel(workspace)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 no-print">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'detail', label: 'RAB Lengkap' },
            { id: 'rekap', label: 'Rekapitulasi Kelompok' },
            { id: 'ruang', label: 'RAB per Ruang / Gedung' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id as typeof viewMode)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={workTypeFilter}
            onChange={(e) => setWorkTypeFilter(e.target.value as typeof workTypeFilter)}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
          >
            <option value="ALL">Semua (Rehabilitasi + Baru)</option>
            <option value="REHAB">Hanya Pekerjaan Rehabilitasi</option>
            <option value="NEW">Hanya Pembangunan Baru</option>
          </select>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
          >
            <option value="ALL">Semua Kelompok Pekerjaan</option>
            {workspace.workCategories.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}. {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Total Biaya Material</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">{formatRupiah(totals.mat)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Total Biaya Upah Tenaga</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-slate-900">{formatRupiah(totals.lab)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Total RAB ({filteredItems.length} item)</div>
          <div className="mt-1 tabular-nums text-lg font-bold text-emerald-700">{formatRupiah(totals.grand)}</div>
        </div>
      </div>

      {/* Print Institutional Header */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-3 mb-4">
        <div className="text-center">
          <div className="text-xs font-semibold uppercase">{workspace.project.foundation}</div>
          <div className="text-lg font-bold">{workspace.project.schoolName}</div>
          <div className="text-xs">{workspace.project.location} · Tahun Anggaran {workspace.project.fiscalYear}</div>
          <div className="mt-2 text-sm font-bold underline">RENCANA ANGGARAN BIAYA (RAB)</div>
          <div className="text-xs">{workspace.project.name}</div>
        </div>
      </div>

      {/* View Mode 1: Detailed RAB */}
      {viewMode === 'detail' && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 print-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-2 font-semibold">No</th>
                  <th className="py-2 pr-2 font-semibold">Kode</th>
                  <th className="py-2 pr-3 font-semibold">Uraian Pekerjaan</th>
                  <th className="py-2 pr-2 font-semibold">Jenis</th>
                  <th className="py-2 pr-3 text-right font-semibold">Volume</th>
                  <th className="py-2 pr-2 font-semibold">Sat</th>
                  <th className="py-2 pr-3 text-right font-semibold">Material / Sat</th>
                  <th className="py-2 pr-3 text-right font-semibold">Upah / Sat</th>
                  <th className="py-2 pr-3 text-right font-semibold">Harga Satuan</th>
                  <th className="py-2 pr-2 text-right font-semibold">Jumlah (Rp)</th>
                  <th className="py-2 text-right font-semibold no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2 tabular-nums text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 pr-2 tabular-nums font-medium text-slate-700">{item.code}</td>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.categoryCode}. {catMap.get(item.categoryCode) || 'Lainnya'}
                        {item.isDemolition ? ' · Pembongkaran' : ''}
                      </div>
                    </td>
                    <td className="py-2.5 pr-2 text-slate-600">
                      {item.workType === 'NEW' ? 'Baru' : 'Rehab'}
                    </td>
                    <td className="py-2.5 pr-3 text-right">
                      {canManage ? (
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={item.volume}
                          onChange={(e) => {
                            const vol = Math.max(0, Number(e.target.value));
                            onSaveRabItem({
                              ...item,
                              volume: vol,
                              manualVolume: true,
                              totalPrice: Math.round(vol * item.unitPrice),
                              updatedAt: todayIso(),
                            });
                          }}
                          className="w-20 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                        />
                      ) : (
                        <span className="tabular-nums">{formatNumber(item.volume)}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-2 text-slate-600">{item.unit}</td>
                    <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600">
                      {formatRupiah(item.materialUnitCost)}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600">
                      {formatRupiah(item.laborUnitCost)}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums font-medium text-slate-800">
                      {formatRupiah(item.unitPrice)}
                    </td>
                    <td className="py-2.5 pr-2 text-right tabular-nums font-semibold text-slate-900">
                      {formatRupiah(item.totalPrice)}
                    </td>
                    <td className="py-2.5 text-right no-print">
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => onDeleteRabItem(item.id)}
                          className="p-1 text-slate-400 hover:text-red-700"
                          title="Hapus Item RAB"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                <tr>
                  <td colSpan={9} className="py-3 pr-3 text-right text-slate-700">
                    TOTAL RENCANA ANGGARAN BIAYA (RAB)
                  </td>
                  <td className="py-3 pr-2 text-right tabular-nums text-sm font-bold text-emerald-700">
                    {formatRupiah(totals.grand)}
                  </td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {/* View Mode 2: Category Recap */}
      {viewMode === 'rekap' && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 print-container">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Rekapitulasi RAB per Kelompok Pekerjaan
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">No</th>
                  <th className="py-2 pr-3 font-semibold">Kelompok Pekerjaan</th>
                  <th className="py-2 pr-3 text-right font-semibold">Total Material</th>
                  <th className="py-2 pr-3 text-right font-semibold">Total Upah</th>
                  <th className="py-2 pr-3 text-right font-semibold">Jumlah RAB</th>
                  <th className="py-2 text-right font-semibold">Bobot (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.categoryBreakdown.map((c, idx) => {
                  const pct = metrics.totalRab > 0 ? (c.total / metrics.totalRab) * 100 : 0;
                  return (
                    <tr key={c.code} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 tabular-nums text-slate-500">{idx + 1}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {c.code}. {c.name}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatRupiah(c.material)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatRupiah(c.labor)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatRupiah(c.total)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-slate-600">
                        {formatNumber(pct, 1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                <tr>
                  <td colSpan={2} className="py-3 pr-3 text-right">GRAND TOTAL</td>
                  <td className="py-3 pr-3 text-right tabular-nums">{formatRupiah(metrics.totalMaterialRab)}</td>
                  <td className="py-3 pr-3 text-right tabular-nums">{formatRupiah(metrics.totalLaborRab)}</td>
                  <td className="py-3 pr-3 text-right tabular-nums text-emerald-700">{formatRupiah(metrics.totalRab)}</td>
                  <td className="py-3 text-right tabular-nums">100%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {/* View Mode 3: RAB by Room / Building */}
      {viewMode === 'ruang' && (
        <section className="space-y-4">
          {byRoom.map((grp) => (
            <div key={grp.roomName} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{grp.roomName}</h3>
                  <div className="text-xs text-slate-500">{grp.buildingName} · {grp.items.length} item pekerjaan</div>
                </div>
                <div className="tabular-nums text-base font-bold text-emerald-700">
                  {formatRupiah(grp.total)}
                </div>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {grp.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2 gap-4">
                    <span className="text-slate-800">
                      <span className="tabular-nums text-slate-500 mr-2">{item.code}</span>
                      {item.name}
                    </span>
                    <span className="tabular-nums shrink-0 text-slate-700">
                      {formatNumber(item.volume)} {item.unit} × {formatRupiah(item.unitPrice)} ={' '}
                      <strong className="text-slate-900">{formatRupiah(item.totalPrice)}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Add RAB Item Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleAddSubmit} className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Tambah Item Pekerjaan ke RAB</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Pilih Pekerjaan (AHSP)</label>
              <select
                value={newWorkId}
                onChange={(e) => setNewWorkId(e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              >
                {workspace.workItems.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} — {w.name} ({w.unit})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Ruang / Lokasi</label>
                <select
                  value={newRoomId}
                  onChange={(e) => setNewRoomId(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Umum / Seluruh Proyek</option>
                  {workspace.rooms.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Klasifikasi</label>
                <select
                  value={newWorkType}
                  onChange={(e) => setNewWorkType(e.target.value as 'REHAB' | 'NEW')}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="REHAB">Rehabilitasi</option>
                  <option value="NEW">Pembangunan Baru</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Volume Pekerjaan *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={newVolume}
                onChange={(e) => setNewVolume(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">
                Batal
              </button>
              <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">
                Simpan ke RAB
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
