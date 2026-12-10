import React, { useState } from 'react';
import { Building2, Plus, Save, Upload } from 'lucide-react';
import type { Project, ProjectMode, ProjectWorkspace } from '../types.ts';
import { formatRupiah, todayIso, uid } from '../lib/terbilang.ts';

interface ProjectFormViewProps {
  workspace: ProjectWorkspace;
  allProjects: Project[];
  canManage: boolean;
  onUpdateProject: (updated: Project) => void;
  onCreateProject: (project: Project) => void;
  onSwitchProject: (projectId: string) => void;
}

export const ProjectFormView: React.FC<ProjectFormViewProps> = ({
  workspace,
  allProjects,
  canManage,
  onUpdateProject,
  onCreateProject,
  onSwitchProject,
}) => {
  const [form, setForm] = useState<Project>(workspace.project);
  const [savedMsg, setSavedMsg] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjMode, setNewProjMode] = useState<ProjectMode>('REHAB');
  const [newProjSchool, setNewProjSchool] = useState('');
  const [newProjBudget, setNewProjBudget] = useState('150000000');

  React.useEffect(() => {
    setForm(workspace.project);
  }, [workspace.project]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onUpdateProject({
      ...form,
      budgetValue: Math.max(0, Number(form.budgetValue) || 0),
      workerCount: Math.max(0, Number(form.workerCount) || 0),
      updatedAt: todayIso(),
    });
    setSavedMsg('Data proyek berhasil disimpan dan disinkronkan.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const now = todayIso();
    const created: Project = {
      id: uid('proj'),
      ownerId: workspace.project.ownerId,
      name: newProjName.trim(),
      mode: newProjMode,
      projectType:
        newProjMode === 'NEW'
          ? 'Pembangunan Fasilitas Baru'
          : newProjMode === 'REHAB'
            ? 'Rehabilitasi Bangunan'
            : 'Revitalisasi Terpadu Madrasah',
      location: '',
      village: '',
      district: '',
      regency: '',
      province: '',
      schoolName: newProjSchool.trim() || 'Madrasah',
      nsm: '',
      npsn: '',
      foundation: '',
      ownerName: newProjSchool.trim() || 'Yayasan / Pemilik',
      picName: '',
      headmaster: '',
      contractor: '',
      consultant: '',
      fiscalYear: '2026',
      fundingSource: 'Dana Bantuan / Swadaya',
      budgetValue: Math.max(0, Number(newProjBudget) || 0),
      startDate: now,
      targetEndDate: now,
      workerCount: 8,
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    onCreateProject(created);
    setShowNewModal(false);
    setNewProjName('');
    setNewProjSchool('');
  };

  return (
    <div className="space-y-6">
      {/* Project Switcher & Mode Selection Header */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Data Proyek &amp; Identitas Madrasah</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih mode proyek (Pembangunan Baru, Rehabilitasi, atau Revitalisasi) dan lengkapi identitas lembaga.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={workspace.project.id}
              onChange={(e) => onSwitchProject(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
            >
              {allProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.mode})
                </option>
              ))}
            </select>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Proyek Baru</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Form */}
      <form onSubmit={handleSave} className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
        {/* Mode Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Mode Proyek
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                mode: 'NEW' as ProjectMode,
                title: 'Mode A — Pembangunan Baru',
                desc: 'Menghitung pekerjaan bangunan gedung/fasilitas baru dari awal (pondasi sampai finishing).',
              },
              {
                mode: 'REHAB' as ProjectMode,
                title: 'Mode B — Rehabilitasi',
                desc: 'Menghitung berdasarkan kondisi existing, persentase kerusakan, pembongkaran, dan perbaikan.',
              },
              {
                mode: 'REVITALIZATION' as ProjectMode,
                title: 'Mode C — Revitalisasi',
                desc: 'Menggabungkan rehabilitasi bangunan lama, pembangunan bagian baru, selasar, dan halaman.',
              },
            ].map((opt) => {
              const active = form.mode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  disabled={!canManage}
                  onClick={() => setForm({ ...form, mode: opt.mode })}
                  className={`text-left rounded-lg border p-3.5 transition-colors ${
                    active
                      ? 'border-emerald-700 bg-emerald-50/50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                  <div className="mt-1 text-xs text-slate-600 leading-relaxed">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Logo & Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border-t border-slate-100 pt-5">
          <div className="md:col-span-1 space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Logo Madrasah / Lembaga</label>
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
              {form.logoUrl ? (
                <img src={form.logoUrl} alt="Logo Madrasah" className="h-20 w-20 object-contain mb-2" />
              ) : (
                <Building2 className="h-10 w-10 text-slate-400 mb-2" />
              )}
              {canManage && (
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Unggah Logo</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              )}
            </div>
          </div>

          <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Proyek *" value={form.name} disabled={!canManage} onChange={(v) => setForm({ ...form, name: v })} />
            <Field label="Jenis Proyek" value={form.projectType} disabled={!canManage} onChange={(v) => setForm({ ...form, projectType: v })} />
            <Field label="Nama Madrasah / Sekolah" value={form.schoolName} disabled={!canManage} onChange={(v) => setForm({ ...form, schoolName: v })} />
            <Field label="Nama Yayasan" value={form.foundation} disabled={!canManage} onChange={(v) => setForm({ ...form, foundation: v })} />
            <Field label="NSM" value={form.nsm} disabled={!canManage} onChange={(v) => setForm({ ...form, nsm: v })} />
            <Field label="NPSN" value={form.npsn} disabled={!canManage} onChange={(v) => setForm({ ...form, npsn: v })} />
          </div>
        </div>

        {/* Lokasi */}
        <div className="border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Alamat &amp; Lokasi</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Alamat / Lokasi" value={form.location} disabled={!canManage} onChange={(v) => setForm({ ...form, location: v })} />
            <Field label="Desa / Kelurahan" value={form.village} disabled={!canManage} onChange={(v) => setForm({ ...form, village: v })} />
            <Field label="Kecamatan" value={form.district} disabled={!canManage} onChange={(v) => setForm({ ...form, district: v })} />
            <Field label="Kabupaten / Kota" value={form.regency} disabled={!canManage} onChange={(v) => setForm({ ...form, regency: v })} />
            <Field label="Provinsi" value={form.province} disabled={!canManage} onChange={(v) => setForm({ ...form, province: v })} />
            <Field label="Pemilik Proyek" value={form.ownerName} disabled={!canManage} onChange={(v) => setForm({ ...form, ownerName: v })} />
          </div>
        </div>

        {/* Pelaksana & Anggaran */}
        <div className="border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Penanggung Jawab &amp; Anggaran</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Kepala Madrasah" value={form.headmaster} disabled={!canManage} onChange={(v) => setForm({ ...form, headmaster: v })} />
            <Field label="Penanggung Jawab" value={form.picName} disabled={!canManage} onChange={(v) => setForm({ ...form, picName: v })} />
            <Field label="Pelaksana" value={form.contractor} disabled={!canManage} onChange={(v) => setForm({ ...form, contractor: v })} />
            <Field label="Konsultan / Tim Teknis" value={form.consultant} disabled={!canManage} onChange={(v) => setForm({ ...form, consultant: v })} />
            <Field label="Tahun Anggaran" value={form.fiscalYear} disabled={!canManage} onChange={(v) => setForm({ ...form, fiscalYear: v })} />
            <Field label="Sumber Dana" value={form.fundingSource} disabled={!canManage} onChange={(v) => setForm({ ...form, fundingSource: v })} />
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nilai Anggaran (Rp) — {formatRupiah(form.budgetValue)}
              </label>
              <input
                type="number"
                min={0}
                disabled={!canManage}
                value={form.budgetValue}
                onChange={(e) => setForm({ ...form, budgetValue: Math.max(0, Number(e.target.value)) })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal Mulai</label>
              <input
                type="date"
                disabled={!canManage}
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Target Selesai</label>
              <input
                type="date"
                disabled={!canManage}
                value={form.targetEndDate}
                onChange={(e) => setForm({ ...form, targetEndDate: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Jumlah Tenaga Kerja</label>
              <input
                type="number"
                min={0}
                disabled={!canManage}
                value={form.workerCount}
                onChange={(e) => setForm({ ...form, workerCount: Math.max(0, Number(e.target.value)) })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 disabled:bg-slate-50"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Keterangan</label>
              <input
                type="text"
                disabled={!canManage}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="text-xs font-medium text-emerald-700">{savedMsg}</div>
          {canManage && (
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Simpan Data Proyek</span>
            </button>
          )}
        </div>
      </form>

      {/* Modal New Project */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreateNew} className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Buat Proyek Baru</h3>
            <Field label="Nama Proyek *" value={newProjName} onChange={setNewProjName} />
            <Field label="Nama Madrasah / Sekolah" value={newProjSchool} onChange={setNewProjSchool} />
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mode Proyek</label>
              <select
                value={newProjMode}
                onChange={(e) => setNewProjMode(e.target.value as ProjectMode)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900"
              >
                <option value="NEW">Mode A — Pembangunan Baru</option>
                <option value="REHAB">Mode B — Rehabilitasi</option>
                <option value="REVITALIZATION">Mode C — Revitalisasi</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nilai Anggaran (Rp)</label>
              <input
                type="number"
                min={0}
                value={newProjBudget}
                onChange={(e) => setNewProjBudget(e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Buat Proyek
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}> = ({ label, value, onChange, disabled }) => (
  <div>
    <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
    <input
      type="text"
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50"
    />
  </div>
);
