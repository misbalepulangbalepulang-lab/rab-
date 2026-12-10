import React, { useState } from 'react';
import { Calculator, Download, RefreshCw, Shield, Upload } from 'lucide-react';
import type { ProjectWorkspace, UserRole } from '../types.ts';
import { exportProjectJsonBackup } from '../lib/excel.ts';
import { formatNumber, round2 } from '../lib/terbilang.ts';

interface CalculatorAndSettingsViewProps {
  mode: 'kalkulator' | 'pengaturan';
  workspace: ProjectWorkspace;
  currentRole: UserRole;
  isCloudSignedIn: boolean;
  userEmail: string | null;
  onChangeRole: (role: UserRole) => void;
  onRestoreBackup: (ws: ProjectWorkspace) => void;
  onResetDemo: () => void;
  onSyncToCloud: () => Promise<void>;
}

export const CalculatorAndSettingsView: React.FC<CalculatorAndSettingsViewProps> = ({
  mode,
  workspace,
  currentRole,
  isCloudSignedIn,
  userEmail,
  onChangeRole,
  onRestoreBackup,
  onResetDemo,
  onSyncToCloud,
}) => {
  // Calculator state
  const [p, setP] = useState(7);
  const [l, setL] = useState(8);
  const [t, setT] = useState(3.5);
  const [tebalCor, setTebalCor] = useState(0.12);
  const [syncMsg, setSyncMsg] = useState('');

  if (mode === 'kalkulator') {
    const luas = round2(p * l);
    const volumeRuang = round2(p * l * t);
    const keliling = round2(2 * (p + l));
    const luasDinding = round2(keliling * t);
    const luasAtap = round2(luas * 1.25); // kemiringan atap ~25-30 deg
    const volBeton = round2(luas * tebalCor);

    // Kebutuhan material cepat
    const bataMerah = Math.ceil(luasDinding * 70);
    const keramik = round2(luas * 1.05);
    const catKg = round2((luasDinding + luas) * 0.26);
    const gypsumLembar = Math.ceil(luas / 2.88);
    const bajaRingan = round2(luasAtap * 1.05);
    const paving = round2(luas * 1.03);
    const besiBatang = Math.ceil(volBeton * 14);
    const pasirM3 = round2(luasDinding * 0.04 + volBeton * 0.54);
    const semenZak = Math.ceil(luasDinding * 0.12 + volBeton * 6.5);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Kalkulator Bangunan Cepat</h1>
          <p className="text-xs text-slate-500">
            Masukkan panjang, lebar, tinggi, dan tebal cor untuk estimasi instan luas, volume, serta kebutuhan bahan bangunan.
          </p>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Panjang (m)</label>
              <input type="number" min={0} step="0.1" value={p} onChange={(e) => setP(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Lebar (m)</label>
              <input type="number" min={0} step="0.1" value={l} onChange={(e) => setL(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tinggi Dinding (m)</label>
              <input type="number" min={0} step="0.1" value={t} onChange={(e) => setT(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tebal Beton / Cor (m)</label>
              <input type="number" min={0} step="0.01" value={tebalCor} onChange={(e) => setTebalCor(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: 'Luas Lantai', val: `${formatNumber(luas)} m²` },
            { label: 'Volume Ruang', val: `${formatNumber(volumeRuang)} m³` },
            { label: 'Luas Dinding', val: `${formatNumber(luasDinding)} m²` },
            { label: 'Luas Atap (1.25x)', val: `${formatNumber(luasAtap)} m²` },
            { label: 'Volume Beton', val: `${formatNumber(volBeton)} m³` },
            { label: 'Bata Merah', val: `${formatNumber(bataMerah, 0)} bh` },
            { label: 'Keramik (+5%)', val: `${formatNumber(keramik)} m²` },
            { label: 'Cat (2 Lapis)', val: `${formatNumber(catKg)} kg` },
            { label: 'Plafond Gypsum', val: `${formatNumber(gypsumLembar, 0)} lbr` },
            { label: 'Baja Ringan', val: `${formatNumber(bajaRingan)} m²` },
            { label: 'Paving Block', val: `${formatNumber(paving)} m²` },
            { label: 'Besi Beton Ø10', val: `${formatNumber(besiBatang, 0)} btg` },
            { label: 'Pasir Pasang/Cor', val: `${formatNumber(pasirM3)} m³` },
            { label: 'Semen 50 kg', val: `${formatNumber(semenZak, 0)} zak` },
          ].map((c) => (
            <div key={c.label} className="rounded-lg border border-slate-200 bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Calculator className="h-3 w-3 text-emerald-700" />
                <span>{c.label}</span>
              </div>
              <div className="mt-1.5 tabular-nums text-sm font-bold text-slate-900">{c.val}</div>
            </div>
          ))}
        </section>
      </div>
    );
  }

  // mode === 'pengaturan'
  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ProjectWorkspace;
      if (parsed && parsed.project && Array.isArray(parsed.rabItems)) {
        onRestoreBackup(parsed);
        setSyncMsg('Backup proyek berhasil dipulihkan.');
      } else {
        setSyncMsg('Format file backup JSON tidak valid.');
      }
    } catch {
      setSyncMsg('Gagal membaca file backup JSON.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Pengaturan, Hak Akses, Backup &amp; Riwayat Perubahan
        </h1>
        <p className="text-xs text-slate-500">
          Kelola peran pengguna (RBAC), sinkronisasi Cloud Database, backup/restore JSON, dan audit log perubahan data.
        </p>
      </div>

      {/* Role Management & Cloud Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-slate-900">Manajemen Akses &amp; Peran Pengguna</h2>
          </div>
          <div className="text-xs text-slate-600">
            Akun aktif: <span className="font-semibold text-slate-900">{userEmail || 'Mode Demo Lokal (Auto-Save)'}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { role: 'ADMIN', desc: 'Semua akses penuh & pengaturan' },
                { role: 'PENGELOLA', desc: 'RAB, Survey, Material, Pembelian, Laporan' },
                { role: 'PELAKSANA', desc: 'Progres, Pemakaian Material, Dokumentasi' },
                { role: 'VIEWER', desc: 'Hanya melihat seluruh data' },
              ] as Array<{ role: UserRole; desc: string }>
            ).map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => onChangeRole(item.role)}
                className={`text-left rounded-md border p-3 transition-colors ${
                  currentRole === item.role
                    ? 'border-emerald-700 bg-emerald-50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">{item.role}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">{item.desc}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Backup Database, Restore &amp; Cloud Sync</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportProjectJsonBackup(workspace)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Backup Proyek (JSON)</span>
            </button>
            <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              <span>Restore Backup JSON</span>
              <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
            </label>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Muat Ulang Data Demo</span>
            </button>
            {isCloudSignedIn && (
              <button
                type="button"
                onClick={async () => {
                  setSyncMsg('Menyinkronkan ke Cloud Database...');
                  await onSyncToCloud();
                  setSyncMsg('Berhasil disinkronkan ke Firestore.');
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <span>Sinkronisasi ke Firestore</span>
              </button>
            )}
          </div>
          {syncMsg && <div className="text-xs font-medium text-emerald-700">{syncMsg}</div>}
        </section>
      </div>

      {/* Audit Log */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900 mb-3">
          Audit Log &amp; Riwayat Perubahan ({workspace.auditLogs.length})
        </h2>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Waktu</th>
                <th className="py-2 pr-3 font-semibold">Pengguna</th>
                <th className="py-2 pr-3 font-semibold">Aksi</th>
                <th className="py-2 pr-3 font-semibold">Entitas</th>
                <th className="py-2 pr-3 font-semibold">Nilai Sebelum</th>
                <th className="py-2 font-semibold">Nilai Sesudah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...workspace.auditLogs].reverse().map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2 pr-3 tabular-nums text-slate-500 whitespace-nowrap">
                    {log.timestamp.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="py-2 pr-3 text-slate-700">{log.userEmail}</td>
                  <td className="py-2 pr-3 font-semibold text-slate-900">{log.action}</td>
                  <td className="py-2 pr-3 text-slate-600">{log.entityType}</td>
                  <td className="py-2 pr-3 text-slate-500">{log.beforeSummary}</td>
                  <td className="py-2 text-slate-800">{log.afterSummary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
