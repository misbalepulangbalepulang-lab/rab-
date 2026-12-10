import React, { useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, Upload } from 'lucide-react';
import type { LaborType, Material, ProjectWorkspace, WorkCoefficient, WorkItem } from '../types.ts';
import { computeWorkUnitPrice, getMaterialPriceMap } from '../lib/calculations.ts';
import { exportMaterialsToExcel, parseMaterialExcel, parseWorkItemsExcel } from '../lib/excel.ts';
import { formatNumber, formatRupiah, todayIso, uid } from '../lib/terbilang.ts';

interface AnalisaMaterialLaborViewProps {
  mode: 'analisa' | 'material' | 'tenaga';
  workspace: ProjectWorkspace;
  canManage: boolean;
  onUpdateMaterialPrice: (materialId: string, newPrice: number) => void;
  onSaveMaterial: (m: Material) => void;
  onDeleteMaterial: (id: string) => void;
  onImportMaterials: (mats: Material[]) => void;
  onUpdateLaborRate: (laborId: string, dailyRate: number) => void;
  onSaveWorkItem: (w: WorkItem) => void;
  onImportWorkItems: (items: WorkItem[]) => void;
  onSaveCoefficient: (c: WorkCoefficient) => void;
  onDeleteCoefficient: (id: string) => void;
}

export const AnalisaMaterialLaborView: React.FC<AnalisaMaterialLaborViewProps> = ({
  mode,
  workspace,
  canManage,
  onUpdateMaterialPrice,
  onSaveMaterial,
  onDeleteMaterial,
  onImportMaterials,
  onUpdateLaborRate,
  onSaveWorkItem,
  onImportWorkItems,
  onSaveCoefficient,
  onDeleteCoefficient,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [selectedWorkId, setSelectedWorkId] = useState(workspace.workItems[0]?.id || '');
  const [sampleVol, setSampleVol] = useState(100);
  const [showMatModal, setShowMatModal] = useState<Material | null>(null);
  const [showWorkModal, setShowWorkModal] = useState(false);
  const [newWorkName, setNewWorkName] = useState('');
  const [newWorkCode, setNewWorkCode] = useState('P.01');
  const [newWorkUnit, setNewWorkUnit] = useState('m²');
  const [newCoeffType, setNewCoeffType] = useState<'material' | 'labor'>('material');
  const [newCoeffResId, setNewCoeffResId] = useState(workspace.materials[0]?.id || '');
  const [newCoeffVal, setNewCoeffVal] = useState(0.1);

  const priceMap = useMemo(() => getMaterialPriceMap(workspace), [workspace]);

  if (mode === 'analisa') {
    const selectedWork =
      workspace.workItems.find((w) => w.id === selectedWorkId) || workspace.workItems[0];
    const breakdown = selectedWork
      ? computeWorkUnitPrice(workspace, selectedWork.id, priceMap)
      : null;

    const filteredWorks = workspace.workItems.filter((w) => {
      if (catFilter !== 'ALL' && w.categoryCode !== catFilter) return false;
      if (search && !w.name.toLowerCase().includes(search.toLowerCase()) && !w.code.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });

    const handleWorkImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const items = await parseWorkItemsExcel(file, workspace.project.id);
      if (items.length > 0) onImportWorkItems(items);
      e.target.value = '';
    };

    const handleAddCustomWork = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newWorkName.trim()) return;
      const newItem: WorkItem = {
        id: uid('w'),
        projectId: workspace.project.id,
        categoryId: 'cat_P',
        categoryCode: 'P',
        code: newWorkCode.trim() || 'P.01',
        name: newWorkName.trim(),
        unit: newWorkUnit.trim() || 'm²',
        isDemolition: newWorkName.toLowerCase().includes('bongkar'),
        isCustom: true,
        notes: 'Pekerjaan tambahan custom',
        updatedAt: todayIso(),
      };
      onSaveWorkItem(newItem);
      setSelectedWorkId(newItem.id);
      setShowWorkModal(false);
      setNewWorkName('');
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Analisa Harga Satuan Pekerjaan (AHSP)
            </h1>
            <p className="text-xs text-slate-500">
              Setiap perubahan koefisien material/tenaga otomatis memperbarui harga satuan dan seluruh RAB.
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>Import Pekerjaan</span>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleWorkImport} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => setShowWorkModal(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Item Pekerjaan Sendiri</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Work Item List */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode/uraian pekerjaan..."
                  className="w-full rounded-md border border-slate-200 pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="rounded-md border border-slate-200 px-2 py-1.5 text-xs"
              >
                <option value="ALL">Semua</option>
                {workspace.workCategories.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}. {c.name}</option>
                ))}
              </select>
            </div>

            <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
              {filteredWorks.map((w) => {
                const bd = computeWorkUnitPrice(workspace, w.id, priceMap);
                const active = selectedWork?.id === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWorkId(w.id)}
                    className={`w-full text-left px-3 py-2.5 transition-colors flex items-center justify-between gap-2 ${
                      active ? 'bg-emerald-50 text-emerald-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        <span className="tabular-nums text-slate-500 mr-1.5">{w.code}</span>
                        {w.name}
                      </div>
                      <div className="text-[11px] text-slate-500">Satuan: {w.unit}</div>
                    </div>
                    <div className="tabular-nums text-xs font-semibold text-slate-900 shrink-0">
                      {formatRupiah(bd.unitPrice)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Breakdown & Simulator */}
          <div className="lg:col-span-7 space-y-4">
            {selectedWork && breakdown && (
              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-xs text-slate-500">
                      Kode {selectedWork.code} · Satuan {selectedWork.unit}
                    </div>
                    <h2 className="text-base font-bold text-slate-900">{selectedWork.name}</h2>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Harga Satuan Pekerjaan</div>
                    <div className="tabular-nums text-lg font-bold text-emerald-700">
                      {formatRupiah(breakdown.unitPrice)} / {selectedWork.unit}
                    </div>
                  </div>
                </div>

                {/* Volume Simulator */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-slate-50 border border-slate-200 p-3">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <span>Simulasi Kebutuhan untuk Volume:</span>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={sampleVol}
                      onChange={(e) => setSampleVol(Math.max(0, Number(e.target.value)))}
                      className="w-24 rounded border border-slate-200 bg-white px-2 py-1 text-right tabular-nums font-semibold"
                    />
                    <span className="font-medium">{selectedWork.unit}</span>
                  </div>
                  <div className="tabular-nums text-xs font-bold text-slate-900">
                    Estimasi Total: {formatRupiah(sampleVol * breakdown.unitPrice)}
                  </div>
                </div>

                {/* Material Coefficients */}
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    A. Koefisien Bahan / Material ({formatRupiah(breakdown.materialUnitCost)})
                  </h3>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-1.5 pr-2">Material</th>
                        <th className="py-1.5 pr-2 text-right">Koefisien</th>
                        <th className="py-1.5 pr-2 text-right">Kebutuhan ({sampleVol} {selectedWork.unit})</th>
                        <th className="py-1.5 pr-2 text-right">Harga Satuan</th>
                        <th className="py-1.5 pr-2 text-right">Jumlah</th>
                        <th className="py-1.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {breakdown.materials.map((m) => {
                        const coeffObj = workspace.workCoefficients.find(
                          (c) =>
                            c.workItemId === selectedWork.id &&
                            c.resourceType === 'material' &&
                            c.resourceId === m.materialId,
                        );
                        return (
                          <tr key={m.materialId}>
                            <td className="py-2 pr-2 font-medium text-slate-800">{m.name}</td>
                            <td className="py-2 pr-2 text-right">
                              {coeffObj && canManage ? (
                                <input
                                  type="number"
                                  step="0.001"
                                  min={0}
                                  value={coeffObj.coefficient}
                                  onChange={(e) =>
                                    onSaveCoefficient({
                                      ...coeffObj,
                                      coefficient: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="w-20 rounded border border-slate-200 px-2 py-0.5 text-right tabular-nums"
                                />
                              ) : (
                                <span className="tabular-nums">{m.coefficient}</span>
                              )}
                            </td>
                            <td className="py-2 pr-2 text-right tabular-nums text-emerald-700 font-medium">
                              {formatNumber(sampleVol * m.coefficient)} {m.unit}
                            </td>
                            <td className="py-2 pr-2 text-right tabular-nums">{formatRupiah(m.price)}</td>
                            <td className="py-2 pr-2 text-right tabular-nums font-semibold">
                              {formatRupiah(m.subtotal)}
                            </td>
                            <td className="py-2 text-right">
                              {coeffObj && canManage && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteCoefficient(coeffObj.id)}
                                  className="text-slate-400 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Labor Coefficients */}
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    B. Koefisien Upah Tenaga ({formatRupiah(breakdown.laborUnitCost)})
                  </h3>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-1.5 pr-2">Tenaga Kerja</th>
                        <th className="py-1.5 pr-2 text-right">Koefisien (OH)</th>
                        <th className="py-1.5 pr-2 text-right">Total OH ({sampleVol} {selectedWork.unit})</th>
                        <th className="py-1.5 pr-2 text-right">Upah / Hari</th>
                        <th className="py-1.5 pr-2 text-right">Jumlah</th>
                        <th className="py-1.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {breakdown.labors.map((l) => {
                        const coeffObj = workspace.workCoefficients.find(
                          (c) =>
                            c.workItemId === selectedWork.id &&
                            c.resourceType === 'labor' &&
                            c.resourceId === l.laborId,
                        );
                        return (
                          <tr key={l.laborId}>
                            <td className="py-2 pr-2 font-medium text-slate-800">{l.name}</td>
                            <td className="py-2 pr-2 text-right">
                              {coeffObj && canManage ? (
                                <input
                                  type="number"
                                  step="0.005"
                                  min={0}
                                  value={coeffObj.coefficient}
                                  onChange={(e) =>
                                    onSaveCoefficient({
                                      ...coeffObj,
                                      coefficient: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="w-20 rounded border border-slate-200 px-2 py-0.5 text-right tabular-nums"
                                />
                              ) : (
                                <span className="tabular-nums">{l.coefficient}</span>
                              )}
                            </td>
                            <td className="py-2 pr-2 text-right tabular-nums text-emerald-700 font-medium">
                              {formatNumber(sampleVol * l.coefficient)} OH
                            </td>
                            <td className="py-2 pr-2 text-right tabular-nums">{formatRupiah(l.dailyRate)}</td>
                            <td className="py-2 pr-2 text-right tabular-nums font-semibold">
                              {formatRupiah(l.subtotal)}
                            </td>
                            <td className="py-2 text-right">
                              {coeffObj && canManage && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteCoefficient(coeffObj.id)}
                                  className="text-slate-400 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Add Coefficient Inline Form */}
                {canManage && (
                  <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center gap-2">
                    <select
                      value={newCoeffType}
                      onChange={(e) => {
                        const t = e.target.value as 'material' | 'labor';
                        setNewCoeffType(t);
                        setNewCoeffResId(
                          t === 'material'
                            ? workspace.materials[0]?.id || ''
                            : workspace.laborTypes[0]?.id || '',
                        );
                      }}
                      className="rounded border border-slate-200 px-2 py-1.5 text-xs"
                    >
                      <option value="material">Tambah Koefisien Material</option>
                      <option value="labor">Tambah Koefisien Tenaga</option>
                    </select>
                    <select
                      value={newCoeffResId}
                      onChange={(e) => setNewCoeffResId(e.target.value)}
                      className="flex-1 min-w-[180px] rounded border border-slate-200 px-2 py-1.5 text-xs"
                    >
                      {newCoeffType === 'material'
                        ? workspace.materials.map((m) => (
                            <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                          ))
                        : workspace.laborTypes.map((l) => (
                            <option key={l.id} value={l.id}>{l.name} ({l.unit})</option>
                          ))}
                    </select>
                    <input
                      type="number"
                      step="0.005"
                      min={0}
                      value={newCoeffVal}
                      onChange={(e) => setNewCoeffVal(Math.max(0, Number(e.target.value)))}
                      className="w-24 rounded border border-slate-200 px-2 py-1.5 text-xs text-right tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newCoeffResId || newCoeffVal <= 0) return;
                        onSaveCoefficient({
                          id: uid('wc'),
                          projectId: workspace.project.id,
                          workItemId: selectedWork.id,
                          resourceType: newCoeffType,
                          resourceId: newCoeffResId,
                          coefficient: newCoeffVal,
                        });
                      }}
                      className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      + Tambah Koefisien
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Custom Work Item Modal */}
        {showWorkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form onSubmit={handleAddCustomWork} className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
              <h3 className="text-base font-bold text-slate-900">Buat Item Pekerjaan Sendiri</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kode</label>
                  <input
                    type="text"
                    value={newWorkCode}
                    onChange={(e) => setNewWorkCode(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Satuan *</label>
                  <input
                    type="text"
                    required
                    value={newWorkUnit}
                    onChange={(e) => setNewWorkUnit(e.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Uraian Pekerjaan *</label>
                <input
                  type="text"
                  required
                  value={newWorkName}
                  onChange={(e) => setNewWorkName(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowWorkModal(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">
                  Batal
                </button>
                <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">
                  Simpan Item
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'material') {
    const categories = Array.from(new Set(workspace.materials.map((m) => m.category)));
    const supMap = new Map(workspace.suppliers.map((s) => [s.id, s.name]));
    const filteredMats = workspace.materials.filter((m) => {
      if (catFilter !== 'ALL' && m.category !== catFilter) return false;
      if (search && !m.name.toLowerCase().includes(search.toLowerCase()) && !m.code.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });

    const handleImportMat = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const mats = (await parseMaterialExcel(file, workspace.project.id)) as Material[];
      if (mats.length > 0) onImportMaterials(mats);
      e.target.value = '';
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Database Material &amp; Harga Satuan</h1>
            <p className="text-xs text-slate-500">
              Harga material dapat disesuaikan per proyek dan otomatis memperbarui seluruh AHSP serta RAB.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <>
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import Harga Excel</span>
                  <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImportMat} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setShowMatModal({
                      id: uid('mat'),
                      projectId: workspace.project.id,
                      code: `M-${String(workspace.materials.length + 1).padStart(3, '0')}`,
                      name: '',
                      category: 'Umum',
                      spec: '-',
                      unit: 'unit',
                      defaultPrice: 0,
                      supplierId: workspace.suppliers[0]?.id || 'sup_1',
                      priceDate: todayIso(),
                      notes: '',
                      updatedAt: todayIso(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Material</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => exportMaterialsToExcel(workspace)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode atau nama material..."
              className="w-full rounded-md border border-slate-200 pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-xs"
          >
            <option value="ALL">Semua Kategori ({workspace.materials.length})</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Kode</th>
                  <th className="py-2 pr-3 font-semibold">Nama &amp; Spesifikasi</th>
                  <th className="py-2 pr-3 font-semibold">Kategori</th>
                  <th className="py-2 pr-3 font-semibold">Satuan</th>
                  <th className="py-2 pr-3 font-semibold">Supplier</th>
                  <th className="py-2 pr-3 text-right font-semibold">Harga Proyek (Rp)</th>
                  <th className="py-2 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMats.map((m) => {
                  const curPrice = priceMap.get(m.id) ?? m.defaultPrice;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 tabular-nums text-slate-600">{m.code}</td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900">{m.name}</div>
                        <div className="text-[11px] text-slate-500">{m.spec}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">{m.category}</td>
                      <td className="py-2.5 pr-3 text-slate-700">{m.unit}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{supMap.get(m.supplierId) || '-'}</td>
                      <td className="py-2.5 pr-3 text-right">
                        {canManage ? (
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={curPrice}
                            onChange={(e) => onUpdateMaterialPrice(m.id, Math.max(0, Number(e.target.value)))}
                            className="w-28 rounded border border-slate-200 px-2 py-1 text-right tabular-nums font-semibold"
                          />
                        ) : (
                          <span className="tabular-nums font-semibold">{formatRupiah(curPrice)}</span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        {canManage && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowMatModal(m)}
                              className="text-xs text-slate-600 hover:text-slate-900"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMaterial(m.id)}
                              className="text-slate-400 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {showMatModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!showMatModal.name.trim() || !showMatModal.unit.trim()) return;
                onSaveMaterial(showMatModal);
                setShowMatModal(null);
              }}
              className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
            >
              <h3 className="text-base font-bold text-slate-900">Data Material</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kode</label>
                  <input type="text" required value={showMatModal.code} onChange={(e) => setShowMatModal({ ...showMatModal, code: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Satuan *</label>
                  <input type="text" required value={showMatModal.unit} onChange={(e) => setShowMatModal({ ...showMatModal, unit: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Material *</label>
                <input type="text" required value={showMatModal.name} onChange={(e) => setShowMatModal({ ...showMatModal, name: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                  <input type="text" value={showMatModal.category} onChange={(e) => setShowMatModal({ ...showMatModal, category: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Harga (Rp)</label>
                  <input type="number" min={0} value={showMatModal.defaultPrice} onChange={(e) => setShowMatModal({ ...showMatModal, defaultPrice: Math.max(0, Number(e.target.value)) })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Spesifikasi</label>
                <input type="text" value={showMatModal.spec} onChange={(e) => setShowMatModal({ ...showMatModal, spec: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Supplier</label>
                <select value={showMatModal.supplierId} onChange={(e) => setShowMatModal({ ...showMatModal, supplierId: e.target.value })} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm">
                  {workspace.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowMatModal(null)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
                <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Simpan</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // mode === 'tenaga'
  const totalOhByLabor = new Map<string, number>();
  for (const rab of workspace.rabItems) {
    const coeffs = workspace.workCoefficients.filter(
      (c) => c.workItemId === rab.workItemId && c.resourceType === 'labor',
    );
    for (const c of coeffs) {
      totalOhByLabor.set(c.resourceId, (totalOhByLabor.get(c.resourceId) || 0) + rab.volume * c.coefficient);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Database Tenaga Kerja &amp; Rekap Upah</h1>
        <p className="text-xs text-slate-500">
          Ubah tarif upah harian (OH) untuk memperbarui seluruh analisa harga satuan dan RAB proyek secara otomatis.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Kode</th>
                <th className="py-2 pr-3 font-semibold">Kategori Tenaga</th>
                <th className="py-2 pr-3 font-semibold">Satuan</th>
                <th className="py-2 pr-3 text-right font-semibold">Upah / Hari (Rp)</th>
                <th className="py-2 pr-3 text-right font-semibold">Total Kebutuhan (OH)</th>
                <th className="py-2 text-right font-semibold">Total Anggaran Upah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workspace.laborTypes.map((l: LaborType) => {
                const oh = totalOhByLabor.get(l.id) || 0;
                const totalWage = Math.round(oh * l.dailyRate);
                return (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 tabular-nums text-slate-500">{l.code}</td>
                    <td className="py-3 pr-3 font-semibold text-slate-900">{l.name}</td>
                    <td className="py-3 pr-3 text-slate-600">{l.unit}</td>
                    <td className="py-3 pr-3 text-right">
                      {canManage ? (
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={l.dailyRate}
                          onChange={(e) => onUpdateLaborRate(l.id, Math.max(0, Number(e.target.value)))}
                          className="w-32 rounded border border-slate-200 px-2 py-1 text-right tabular-nums font-semibold"
                        />
                      ) : (
                        <span className="tabular-nums font-semibold">{formatRupiah(l.dailyRate)}</span>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums">{formatNumber(oh)} OH</td>
                    <td className="py-3 text-right tabular-nums font-bold text-emerald-700">
                      {formatRupiah(totalWage)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
