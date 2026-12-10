import React, { useState } from 'react';
import { Camera, Plus, Printer, Trash2, Pencil } from 'lucide-react';
import type { Building, FacilityType, PhotoRecord, PhotoStage, ProjectWorkspace, Room } from '../types.ts';
import { formatNumber, todayIso, uid } from '../lib/terbilang.ts';

interface SurveyViewProps {
  workspace: ProjectWorkspace;
  canManage: boolean;
  canEditDocs: boolean;
  onSaveBuilding: (b: Building) => void;
  onDeleteBuilding: (id: string) => void;
  onSaveRoom: (r: Room) => void;
  onDeleteRoom: (id: string) => void;
  onSavePhoto: (p: PhotoRecord) => void;
  onDeletePhoto: (id: string) => void;
}

const FACILITY_TYPES: FacilityType[] = [
  'Gedung',
  'Ruang kelas',
  'Ruang guru',
  'Ruang kepala',
  'Perpustakaan',
  'UKS',
  'Kantor',
  'Toilet',
  'Gudang',
  'Selasar',
  'Atap',
  'Halaman',
  'Pagar',
  'Drainase',
  'Fasilitas lainnya',
];

export const SurveyView: React.FC<SurveyViewProps> = ({
  workspace,
  canManage,
  canEditDocs,
  onSaveBuilding,
  onDeleteBuilding,
  onSaveRoom,
  onDeleteRoom,
  onSavePhoto,
  onDeletePhoto,
}) => {
  const [bModal, setBModal] = useState<Building | null>(null);
  const [rModal, setRModal] = useState<Room | null>(null);
  const [pModal, setPModal] = useState<PhotoRecord | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('ALL');

  const filteredRooms =
    selectedRoomId === 'ALL'
      ? workspace.rooms
      : workspace.rooms.filter((r) => r.id === selectedRoomId);

  const openNewBuilding = () => {
    setBModal({
      id: uid('bld'),
      projectId: workspace.project.id,
      name: '',
      code: `GD-${workspace.buildings.length + 1}`,
      floors: 1,
      yearBuilt: '2015',
      notes: '',
      updatedAt: todayIso(),
    });
  };

  const openNewRoom = () => {
    setRModal({
      id: uid('rm'),
      projectId: workspace.project.id,
      buildingId: workspace.buildings[0]?.id || '',
      name: '',
      facilityType: 'Ruang kelas',
      length: 7,
      width: 8,
      height: 3.5,
      area: 56,
      volume: 196,
      generalCondition: 'Rusak Sedang',
      yearBuilt: '2015',
      notes: '',
      updatedAt: todayIso(),
    });
  };

  const openNewPhoto = (roomId?: string) => {
    setPModal({
      id: uid('ph'),
      projectId: workspace.project.id,
      roomId: roomId || workspace.rooms[0]?.id || '',
      assessmentId: '',
      stage: 'sebelum',
      docNumber: `DOK-${String(workspace.photos.length + 1).padStart(3, '0')}/2026`,
      title: '',
      photoDate: todayIso(),
      location: workspace.rooms.find((r) => r.id === roomId)?.name || '',
      notes: '',
      imageUrl: '',
      updatedAt: todayIso(),
    });
  };

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pModal) return;
    const reader = new FileReader();
    reader.onload = () => {
      // Compress via canvas so image stays lightweight for Firestore
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 640;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          setPModal({ ...pModal, imageUrl: dataUrl });
        }
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Survey Bangunan &amp; Kondisi Existing</h1>
          <p className="text-xs text-slate-500">
            Data gedung, ruang, ukuran geometris (luas &amp; volume otomatis), serta dokumentasi foto existing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak Laporan Kondisi Existing</span>
          </button>
          {canManage && (
            <>
              <button
                type="button"
                onClick={openNewBuilding}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Gedung</span>
              </button>
              <button
                type="button"
                onClick={openNewRoom}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Ruang / Fasilitas</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Print Institutional Header */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-3 mb-4">
        <div className="text-center">
          <div className="text-xs font-semibold uppercase tracking-wide">{workspace.project.foundation}</div>
          <div className="text-lg font-bold">{workspace.project.schoolName}</div>
          <div className="text-xs">{workspace.project.location} · NSM {workspace.project.nsm} · NPSN {workspace.project.npsn}</div>
          <div className="mt-2 text-sm font-bold underline">LAPORAN KONDISI EXISTING BANGUNAN</div>
          <div className="text-xs">Proyek: {workspace.project.name} ({workspace.project.fiscalYear})</div>
        </div>
      </div>

      {/* Buildings Summary */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Daftar Gedung &amp; Area ({workspace.buildings.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Kode</th>
                <th className="py-2 pr-3 font-semibold">Nama Gedung / Area</th>
                <th className="py-2 pr-3 font-semibold">Lantai</th>
                <th className="py-2 pr-3 font-semibold">Tahun</th>
                <th className="py-2 pr-3 font-semibold">Catatan</th>
                <th className="py-2 text-right font-semibold no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {workspace.buildings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3 tabular-nums font-medium text-slate-600">{b.code}</td>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900">{b.name}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{b.floors}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{b.yearBuilt}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{b.notes || '-'}</td>
                  <td className="py-2.5 text-right no-print">
                    {canManage && (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setBModal(b)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                          title="Edit Gedung"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBuilding(b.id)}
                          className="p-1 text-slate-400 hover:text-red-700"
                          title="Hapus Gedung"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rooms & Measurements Table */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Data Ruang &amp; Fasilitas ({filteredRooms.length})
          </h2>
          <select
            value={selectedRoomId}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            className="no-print rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
          >
            <option value="ALL">Semua Ruang &amp; Fasilitas</option>
            {workspace.rooms.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
        </div>

        {filteredRooms.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Belum ada data ruang. Klik "Tambah Ruang / Fasilitas" untuk memulai survey.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Nama Ruang</th>
                  <th className="py-2 pr-3 font-semibold">Jenis Fasilitas</th>
                  <th className="py-2 pr-3 text-right font-semibold">P (m)</th>
                  <th className="py-2 pr-3 text-right font-semibold">L (m)</th>
                  <th className="py-2 pr-3 text-right font-semibold">T (m)</th>
                  <th className="py-2 pr-3 text-right font-semibold">Luas (m²)</th>
                  <th className="py-2 pr-3 text-right font-semibold">Volume (m³)</th>
                  <th className="py-2 pr-3 font-semibold">Kondisi Umum</th>
                  <th className="py-2 pr-3 font-semibold">Catatan Survey</th>
                  <th className="py-2 text-right font-semibold no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRooms.map((r) => {
                  const bName = workspace.buildings.find((b) => b.id === r.buildingId)?.name || '-';
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-900">{r.name}</div>
                        <div className="text-[11px] text-slate-500">{bName} · Thn {r.yearBuilt}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">{r.facilityType}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatNumber(r.length)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatNumber(r.width)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatNumber(r.height)}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums font-semibold text-emerald-700">
                        {formatNumber(r.area)}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{formatNumber(r.volume)}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-800">{r.generalCondition}</td>
                      <td className="py-2.5 pr-3 text-slate-600 max-w-xs">{r.notes || '-'}</td>
                      <td className="py-2.5 text-right no-print">
                        <div className="inline-flex items-center gap-1">
                          {canEditDocs && (
                            <button
                              type="button"
                              onClick={() => openNewPhoto(r.id)}
                              className="p-1 text-emerald-700 hover:text-emerald-900"
                              title="Tambah Foto"
                            >
                              <Camera className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => setRModal(r)}
                                className="p-1 text-slate-500 hover:text-slate-900"
                                title="Edit Ruang"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteRoom(r.id)}
                                className="p-1 text-slate-400 hover:text-red-700"
                                title="Hapus Ruang"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Photo Documentation Section */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Dokumentasi Foto Survey &amp; Pelaksanaan ({workspace.photos.length})
            </h2>
            <p className="text-xs text-slate-500">
              Foto sebelum, detail kerusakan, proses pekerjaan, dan setelah selesai.
            </p>
          </div>
          {canEditDocs && (
            <button
              type="button"
              onClick={() => openNewPhoto()}
              className="no-print inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Tambah Dokumentasi Foto</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {workspace.photos.map((ph) => (
            <div key={ph.id} className="rounded-lg border border-slate-200 overflow-hidden bg-white">
              <div className="h-40 bg-slate-100 flex items-center justify-center overflow-hidden">
                {ph.imageUrl ? (
                  <img
                    src={ph.imageUrl}
                    alt={ph.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center px-4">
                    <Camera className="h-8 w-8 text-slate-400 mx-auto mb-1.5" />
                    <div className="text-xs font-medium text-slate-500">{ph.docNumber}</div>
                  </div>
                )}
              </div>
              <div className="p-3.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{ph.docNumber} · Tahap: {ph.stage}</span>
                  <span>{ph.photoDate}</span>
                </div>
                <div className="text-sm font-semibold text-slate-900">{ph.title}</div>
                <div className="text-xs text-slate-600">{ph.location}</div>
                <div className="text-xs text-slate-500">{ph.notes}</div>
                {canManage && (
                  <div className="pt-2 flex justify-end gap-2 no-print">
                    <button
                      type="button"
                      onClick={() => setPModal(ph)}
                      className="text-xs text-slate-600 hover:text-slate-900"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePhoto(ph.id)}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Building Modal */}
      {bModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bModal.name.trim()) return;
              onSaveBuilding(bModal);
              setBModal(null);
            }}
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-900">Data Gedung / Area</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Kode Gedung</label>
              <input
                type="text"
                value={bModal.code}
                onChange={(e) => setBModal({ ...bModal, code: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nama Gedung / Area *</label>
              <input
                type="text"
                required
                value={bModal.name}
                onChange={(e) => setBModal({ ...bModal, name: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Jumlah Lantai</label>
                <input
                  type="number"
                  min={1}
                  value={bModal.floors}
                  onChange={(e) => setBModal({ ...bModal, floors: Math.max(1, Number(e.target.value)) })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tahun Dibangun</label>
                <input
                  type="text"
                  value={bModal.yearBuilt}
                  onChange={(e) => setBModal({ ...bModal, yearBuilt: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
              <input
                type="text"
                value={bModal.notes}
                onChange={(e) => setBModal({ ...bModal, notes: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBModal(null)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">
                Batal
              </button>
              <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Room Modal */}
      {rModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rModal.name.trim()) return;
              onSaveRoom({
                ...rModal,
                area: Math.round(rModal.length * rModal.width * 100) / 100,
                volume: Math.round(rModal.length * rModal.width * rModal.height * 100) / 100,
              });
              setRModal(null);
            }}
            className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-900">Data Ruang / Fasilitas</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Gedung</label>
                <select
                  value={rModal.buildingId}
                  onChange={(e) => setRModal({ ...rModal, buildingId: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {workspace.buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Jenis Fasilitas</label>
                <select
                  value={rModal.facilityType}
                  onChange={(e) => setRModal({ ...rModal, facilityType: e.target.value as FacilityType })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {FACILITY_TYPES.map((ft) => (
                    <option key={ft} value={ft}>{ft}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Ruang / Objek *</label>
                <input
                  type="text"
                  required
                  value={rModal.name}
                  onChange={(e) => setRModal({ ...rModal, name: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Panjang (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={rModal.length}
                  onChange={(e) => setRModal({ ...rModal, length: Math.max(0, Number(e.target.value)) })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Lebar (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={rModal.width}
                  onChange={(e) => setRModal({ ...rModal, width: Math.max(0, Number(e.target.value)) })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tinggi (m)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={rModal.height}
                  onChange={(e) => setRModal({ ...rModal, height: Math.max(0, Number(e.target.value)) })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Luas &amp; Volume Otomatis</label>
                <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2 text-xs tabular-nums font-semibold text-emerald-700">
                  {formatNumber(rModal.length * rModal.width)} m² · {formatNumber(rModal.length * rModal.width * rModal.height)} m³
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kondisi Umum</label>
                <select
                  value={rModal.generalCondition}
                  onChange={(e) => setRModal({ ...rModal, generalCondition: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Baik">Baik</option>
                  <option value="Rusak Ringan">Rusak Ringan</option>
                  <option value="Rusak Sedang">Rusak Sedang</option>
                  <option value="Rusak Berat">Rusak Berat</option>
                  <option value="Pembangunan Baru">Pembangunan Baru</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tahun Bangunan</label>
                <input
                  type="text"
                  value={rModal.yearBuilt}
                  onChange={(e) => setRModal({ ...rModal, yearBuilt: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Catatan Survey</label>
                <input
                  type="text"
                  value={rModal.notes}
                  onChange={(e) => setRModal({ ...rModal, notes: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRModal(null)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">
                Batal
              </button>
              <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">
                Simpan Ruang
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Photo Modal */}
      {pModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!pModal.title.trim()) return;
              onSavePhoto(pModal);
              setPModal(null);
            }}
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-900">Dokumentasi Foto Survey / Progres</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nomor Dokumentasi</label>
                <input
                  type="text"
                  value={pModal.docNumber}
                  onChange={(e) => setPModal({ ...pModal, docNumber: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tahap</label>
                <select
                  value={pModal.stage}
                  onChange={(e) => setPModal({ ...pModal, stage: e.target.value as PhotoStage })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="sebelum">Foto Sebelum (0%)</option>
                  <option value="detail">Foto Detail Kerusakan</option>
                  <option value="proses">Foto Proses Pekerjaan</option>
                  <option value="selesai">Foto Setelah Selesai (100%)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Judul Foto *</label>
              <input
                type="text"
                required
                value={pModal.title}
                onChange={(e) => setPModal({ ...pModal, title: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={pModal.photoDate}
                  onChange={(e) => setPModal({ ...pModal, photoDate: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Lokasi / Ruang</label>
                <input
                  type="text"
                  value={pModal.location}
                  onChange={(e) => setPModal({ ...pModal, location: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Unggah File Foto</label>
              <input type="file" accept="image/*" onChange={handlePhotoFile} className="w-full text-xs text-slate-600" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Keterangan</label>
              <input
                type="text"
                value={pModal.notes}
                onChange={(e) => setPModal({ ...pModal, notes: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPModal(null)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">
                Batal
              </button>
              <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">
                Simpan Foto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
