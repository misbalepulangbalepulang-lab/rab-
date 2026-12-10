import React, { useState } from 'react';
import { Plus, Trash2, ArrowRight } from 'lucide-react';
import type {
  ComponentGroup,
  DamageAssessment,
  DamageCondition,
  ProjectWorkspace,
} from '../types.ts';
import { COMPONENT_GROUPS } from '../lib/catalog.ts';
import { computeDashboardMetrics } from '../lib/calculations.ts';
import { formatNumber, round2, todayIso, uid } from '../lib/terbilang.ts';
import { HorizontalDistributionChart } from './Charts.tsx';

interface DamageAssessmentViewProps {
  workspace: ProjectWorkspace;
  canManage: boolean;
  onSaveAssessment: (da: DamageAssessment) => void;
  onDeleteAssessment: (id: string) => void;
  onGoToRab: () => void;
}

const CONDITIONS: DamageCondition[] = [
  'Baik',
  'Rusak ringan',
  'Rusak sedang',
  'Rusak berat',
  'Harus diganti',
  'Tidak ada',
  'Ditambah baru',
];

export const DamageAssessmentView: React.FC<DamageAssessmentViewProps> = ({
  workspace,
  canManage,
  onSaveAssessment,
  onDeleteAssessment,
  onGoToRab,
}) => {
  const [selectedRoomId, setSelectedRoomId] = useState<string>('ALL');
  const [selectedGroup, setSelectedGroup] = useState<ComponentGroup | 'ALL'>('ALL');
  const [showAdd, setShowAdd] = useState(false);

  const defaultRoom = workspace.rooms[0];
  const [newRoomId, setNewRoomId] = useState(defaultRoom?.id || '');
  const [newGroup, setNewGroup] = useState<ComponentGroup>('PLAFOND');
  const [newComponent, setNewComponent] = useState('Gypsum');
  const [newCondition, setNewCondition] = useState<DamageCondition>('Rusak sedang');
  const [newExisting, setNewExisting] = useState(defaultRoom?.area || 56);
  const [newPct, setNewPct] = useState(50);
  const [newQty, setNewQty] = useState(0);
  const [newDemo, setNewDemo] = useState(true);

  const metrics = computeDashboardMetrics(workspace);

  const filtered = workspace.damageAssessments.filter((da) => {
    if (selectedRoomId !== 'ALL' && da.roomId !== selectedRoomId) return false;
    if (selectedGroup !== 'ALL' && da.componentGroup !== selectedGroup) return false;
    return true;
  });

  const groupItems = COMPONENT_GROUPS.find((g) => g.group === newGroup)?.items || [];

  const handleGroupChange = (grp: ComponentGroup) => {
    setNewGroup(grp);
    const first = COMPONENT_GROUPS.find((g) => g.group === grp)?.items[0];
    if (first) setNewComponent(first.name);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const room = workspace.rooms.find((r) => r.id === newRoomId) || workspace.rooms[0];
    if (!room) return;
    const compDef = groupItems.find((i) => i.name === newComponent) || groupItems[0];
    const isNewMode = newCondition === 'Ditambah baru';
    const existingQty = isNewMode ? 0 : Math.max(0, Number(newExisting) || 0);
    const pct = isNewMode ? 0 : Math.max(0, Math.min(100, Number(newPct) || 0));

    onSaveAssessment({
      id: uid('da'),
      projectId: workspace.project.id,
      roomId: room.id,
      conditionId: '',
      componentGroup: newGroup,
      componentName: compDef?.name || newComponent,
      conditionStatus: newCondition,
      damagePercent: pct,
      existingQty,
      rehabQty: isNewMode ? 0 : round2((existingQty * pct) / 100),
      newQty: isNewMode ? Math.max(0, Number(newQty) || room.area) : 0,
      unit: compDef?.unit || 'm²',
      manualOverride: false,
      generateDemolition: newDemo && !isNewMode,
      workMode: isNewMode ? 'NEW' : 'REHAB',
      notes: '',
      updatedAt: todayIso(),
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Penilaian Kerusakan &amp; Existing vs Rencana
          </h1>
          <p className="text-xs text-slate-500">
            Masukkan luas/jumlah existing dan persentase kerusakan (%). Sistem otomatis menghitung volume rehabilitasi, pembongkaran, dan pemasangan baru ke RAB.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Komponen Survey</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToRab}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <span>Lihat Hasil RAB</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
        <select
          value={selectedRoomId}
          onChange={(e) => setSelectedRoomId(e.target.value)}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
        >
          <option value="ALL">Semua Ruang / Fasilitas</option>
          {workspace.rooms.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>

        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value as ComponentGroup | 'ALL')}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
        >
          <option value="ALL">Semua Kelompok Komponen</option>
          {COMPONENT_GROUPS.map((g) => (
            <option key={g.group} value={g.group}>{g.label}</option>
          ))}
        </select>
      </div>

      {/* Existing vs Rencana Table */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Tabel Existing vs Rencana Rehabilitasi &amp; Pembangunan Baru
          </h2>
          <p className="text-xs text-slate-500">
            Ubah langsung persentase kerusakan (%) atau volume manual; seluruh item pembongkaran &amp; pemasangan RAB diperbarui otomatis.
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Belum ada komponen dinilai pada filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Ruang / Komponen</th>
                  <th className="py-2 pr-3 font-semibold">Kondisi</th>
                  <th className="py-2 pr-3 text-right font-semibold">Existing</th>
                  <th className="py-2 pr-3 text-right font-semibold">Rusak (%)</th>
                  <th className="py-2 pr-3 text-right font-semibold">Vol. Rehabilitasi</th>
                  <th className="py-2 pr-3 text-right font-semibold">Vol. Baru</th>
                  <th className="py-2 pr-3 text-center font-semibold">Auto Bongkar</th>
                  <th className="py-2 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((da) => {
                  const roomName = workspace.rooms.find((r) => r.id === da.roomId)?.name || '-';
                  return (
                    <tr key={da.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900">
                          {da.componentGroup} · {da.componentName}
                        </div>
                        <div className="text-[11px] text-slate-500">{roomName}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          disabled={!canManage}
                          value={da.conditionStatus}
                          onChange={(e) => {
                            const status = e.target.value as DamageCondition;
                            onSaveAssessment({
                              ...da,
                              conditionStatus: status,
                              workMode: status === 'Ditambah baru' ? 'NEW' : 'REHAB',
                              updatedAt: todayIso(),
                            });
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          {CONDITIONS.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            disabled={!canManage}
                            value={da.existingQty}
                            onChange={(e) =>
                              onSaveAssessment({
                                ...da,
                                existingQty: Math.max(0, Number(e.target.value)),
                                manualOverride: false,
                                updatedAt: todayIso(),
                              })
                            }
                            className="w-20 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                          />
                          <span className="text-slate-500 w-8 text-left">{da.unit}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="1"
                          disabled={!canManage || da.workMode === 'NEW'}
                          value={da.damagePercent}
                          onChange={(e) =>
                            onSaveAssessment({
                              ...da,
                              damagePercent: Math.max(0, Math.min(100, Number(e.target.value))),
                              manualOverride: false,
                              updatedAt: todayIso(),
                            })
                          }
                          className="w-16 rounded border border-slate-200 px-2 py-1 text-right tabular-nums disabled:bg-slate-50"
                        />
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            disabled={!canManage}
                            value={da.rehabQty}
                            onChange={(e) =>
                              onSaveAssessment({
                                ...da,
                                rehabQty: Math.max(0, Number(e.target.value)),
                                manualOverride: true,
                                updatedAt: todayIso(),
                              })
                            }
                            className="w-20 rounded border border-emerald-200 bg-emerald-50/40 px-2 py-1 text-right tabular-nums font-semibold text-emerald-800"
                          />
                          <span className="text-slate-500 w-8 text-left">{da.unit}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          disabled={!canManage}
                          value={da.newQty}
                          onChange={(e) =>
                            onSaveAssessment({
                              ...da,
                              newQty: Math.max(0, Number(e.target.value)),
                              updatedAt: todayIso(),
                            })
                          }
                          className="w-20 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 pr-3 text-center">
                        <input
                          type="checkbox"
                          disabled={!canManage || da.workMode === 'NEW'}
                          checked={da.generateDemolition}
                          onChange={(e) =>
                            onSaveAssessment({
                              ...da,
                              generateDemolition: e.target.checked,
                              updatedAt: todayIso(),
                            })
                          }
                          className="h-4 w-4 accent-emerald-700"
                        />
                      </td>
                      <td className="py-2.5 text-right">
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => onDeleteAssessment(da.id)}
                            className="p-1 text-slate-400 hover:text-red-700"
                            title="Hapus"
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
        )}
      </section>

      {/* Building Condition Chart */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Grafik Kondisi Komponen Bangunan
        </h2>
        <HorizontalDistributionChart
          items={metrics.conditionDistribution.map((c) => ({
            label: c.label,
            value: c.count,
            formattedValue: `${formatNumber(c.count, 0)} komponen`,
            color:
              c.label === 'Rusak berat' || c.label === 'Harus diganti'
                ? '#dc2626'
                : c.label === 'Rusak sedang'
                  ? '#d97706'
                  : '#047857',
          }))}
        />
      </section>

      {/* Add Component Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleAdd} className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Tambah Penilaian Komponen Bangunan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Pilih Ruang / Fasilitas</label>
                <select
                  value={newRoomId}
                  onChange={(e) => setNewRoomId(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {workspace.rooms.map((r) => (
                    <option key={r.id} value={r.id}>{r.name} ({formatNumber(r.area)} m²)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kelompok Komponen</label>
                <select
                  value={newGroup}
                  onChange={(e) => handleGroupChange(e.target.value as ComponentGroup)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {COMPONENT_GROUPS.map((g) => (
                    <option key={g.group} value={g.group}>{g.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Komponen</label>
                <select
                  value={newComponent}
                  onChange={(e) => setNewComponent(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {groupItems.map((i) => (
                    <option key={i.name} value={i.name}>{i.name} ({i.unit})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Status Kondisi</label>
                <select
                  value={newCondition}
                  onChange={(e) => setNewCondition(e.target.value as DamageCondition)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              {newCondition === 'Ditambah baru' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Volume Pekerjaan Baru</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={newQty}
                    onChange={(e) => setNewQty(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Volume / Luas Existing</label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={newExisting}
                      onChange={(e) => setNewExisting(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Persentase Kerusakan (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newPct}
                      onChange={(e) => setNewPct(Math.max(0, Math.min(100, Number(e.target.value))))}
                      className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      id="chkDemo"
                      type="checkbox"
                      checked={newDemo}
                      onChange={(e) => setNewDemo(e.target.checked)}
                      className="h-4 w-4 accent-emerald-700"
                    />
                    <label htmlFor="chkDemo" className="text-xs text-slate-700">
                      Buat pekerjaan pembongkaran otomatis
                    </label>
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">
                Batal
              </button>
              <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">
                Tambahkan ke Survey &amp; RAB
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
