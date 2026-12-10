import React, { useMemo, useState } from 'react';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import type { ProjectWorkspace, Receipt, SpjDocument, SpjStatus } from '../types.ts';
import {
  computeDashboardMetrics,
  computeWeeklyBreakdowns,
  getMaterialStockSummaries,
} from '../lib/calculations.ts';
import { exportRabToExcel, exportSpjAndReportToExcel } from '../lib/excel.ts';
import { formatNumber, formatRupiah, terbilangRupiah, todayIso, uid } from '../lib/terbilang.ts';

interface SpjReceiptsReportsViewProps {
  mode: 'spj' | 'laporan';
  workspace: ProjectWorkspace;
  canManage: boolean;
  onSaveSpjDoc: (doc: SpjDocument) => void;
  onSaveReceipt: (r: Receipt) => void;
  onDeleteReceipt: (id: string) => void;
}

type ReportKind =
  | 'SURVEY'
  | 'RAB'
  | 'MATERIAL'
  | 'UPAH'
  | 'MINGGUAN'
  | 'PROGRES'
  | 'REALISASI'
  | 'SPJ'
  | 'AKHIR';

export const SpjReceiptsReportsView: React.FC<SpjReceiptsReportsViewProps> = ({
  mode,
  workspace,
  canManage,
  onSaveSpjDoc,
  onSaveReceipt,
  onDeleteReceipt,
}) => {
  const [spjTab, setSpjTab] = useState<'checklist' | 'kuitansi'>('checklist');
  const [selectedReceiptId, setSelectedReceiptId] = useState(workspace.receipts[0]?.id || '');
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [rNo, setRNo] = useState(`KW/${workspace.project.fiscalYear}/${String(workspace.receipts.length + 1).padStart(3, '0')}`);
  const [rDate, setRDate] = useState(todayIso());
  const [rFrom, setRFrom] = useState(`Bendahara ${workspace.project.schoolName}`);
  const [rAmount, setRAmount] = useState(5000000);
  const [rPurpose, setRPurpose] = useState('');
  const [rReceiver, setRReceiver] = useState('');

  const [reportKind, setReportKind] = useState<ReportKind>('AKHIR');

  const metrics = useMemo(() => computeDashboardMetrics(workspace), [workspace]);
  const stocks = useMemo(() => getMaterialStockSummaries(workspace), [workspace]);
  const weekly = useMemo(() => computeWeeklyBreakdowns(workspace), [workspace]);

  if (mode === 'spj') {
    const activeReceipt =
      workspace.receipts.find((r) => r.id === selectedReceiptId) || workspace.receipts[0];
    const completeCount = workspace.spjDocuments.filter((d) => d.status === 'lengkap').length;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              SPJ Proyek &amp; Generator Kuitansi Otomatis
            </h1>
            <p className="text-xs text-slate-500">
              Kelengkapan 12 dokumen SPJ proyek ({completeCount}/{workspace.spjDocuments.length} lengkap) serta kuitansi terbilang otomatis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setSpjTab('checklist')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  spjTab === 'checklist' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Checklist SPJ (12 Dokumen)
              </button>
              <button
                type="button"
                onClick={() => setSpjTab('kuitansi')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  spjTab === 'kuitansi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Generator Kuitansi
              </button>
            </div>
            <button
              type="button"
              onClick={() => exportSpjAndReportToExcel(workspace)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export SPJ Excel</span>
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

        {spjTab === 'checklist' ? (
          <section className="rounded-lg border border-slate-200 bg-white p-5 print-container">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Kode</th>
                    <th className="py-2 pr-3 font-semibold">Nama Dokumen SPJ</th>
                    <th className="py-2 pr-3 font-semibold">Nomor Dokumen</th>
                    <th className="py-2 pr-3 font-semibold">Status Kelengkapan</th>
                    <th className="py-2 font-semibold">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workspace.spjDocuments.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 tabular-nums text-slate-500">{doc.docType}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">{doc.title}</td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="text"
                          disabled={!canManage}
                          value={doc.docNumber}
                          onChange={(e) =>
                            onSaveSpjDoc({ ...doc, docNumber: e.target.value, updatedAt: todayIso() })
                          }
                          className="w-40 rounded border border-slate-200 px-2 py-1 text-xs disabled:bg-slate-50"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          disabled={!canManage}
                          value={doc.status}
                          onChange={(e) =>
                            onSaveSpjDoc({
                              ...doc,
                              status: e.target.value as SpjStatus,
                              updatedAt: todayIso(),
                            })
                          }
                          className={`rounded border px-2 py-1 text-xs font-medium ${
                            doc.status === 'lengkap'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : doc.status === 'sebagian'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-red-200 bg-red-50 text-red-800'
                          }`}
                        >
                          <option value="belum_lengkap">Belum lengkap</option>
                          <option value="sebagian">Sebagian</option>
                          <option value="lengkap">Lengkap</option>
                        </select>
                      </td>
                      <td className="py-2.5">
                        <input
                          type="text"
                          disabled={!canManage}
                          value={doc.notes}
                          onChange={(e) =>
                            onSaveSpjDoc({ ...doc, notes: e.target.value, updatedAt: todayIso() })
                          }
                          className="w-full rounded border border-slate-200 px-2 py-1 text-xs disabled:bg-slate-50"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 no-print">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-600">
                  Daftar Kuitansi ({workspace.receipts.length})
                </h2>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setShowReceiptModal(true)}
                    className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Buat Kuitansi</span>
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100">
                {workspace.receipts.map((rcp) => (
                  <div
                    key={rcp.id}
                    className={`flex items-center justify-between py-2.5 px-2 rounded cursor-pointer ${
                      activeReceipt?.id === rcp.id ? 'bg-emerald-50' : 'hover:bg-slate-50'
                    }`}
                    onClick={() => setSelectedReceiptId(rcp.id)}
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 tabular-nums">{rcp.receiptNumber}</div>
                      <div className="text-[11px] text-slate-500">{rcp.date} · {formatRupiah(rcp.amount)}</div>
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteReceipt(rcp.id);
                        }}
                        className="text-slate-400 hover:text-red-700 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8">
              {activeReceipt ? (
                <div className="rounded-lg border-2 border-slate-800 bg-white p-7 space-y-5 print-container">
                  <div className="flex items-start justify-between border-b-2 border-slate-800 pb-3">
                    <div>
                      <div className="text-xs font-semibold uppercase text-slate-500">
                        {workspace.project.foundation}
                      </div>
                      <div className="text-base font-bold text-slate-900">
                        {workspace.project.schoolName}
                      </div>
                      <div className="text-xs text-slate-600">{workspace.project.location}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-extrabold tracking-wider text-slate-900">KUITANSI</div>
                      <div className="tabular-nums text-xs font-semibold text-slate-700">
                        No. {activeReceipt.receiptNumber}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-12 gap-2">
                      <span className="col-span-4 text-slate-600">Sudah Terima Dari</span>
                      <span className="col-span-8 font-semibold text-slate-900">
                        : {activeReceipt.receivedFrom}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <span className="col-span-4 text-slate-600">Uang Sejumlah</span>
                      <span className="col-span-8 font-bold italic text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded">
                        {activeReceipt.amountInWords}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <span className="col-span-4 text-slate-600">Untuk Pembayaran</span>
                      <span className="col-span-8 text-slate-900 leading-relaxed">
                        : {activeReceipt.purpose}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <span className="col-span-4 text-slate-600">Nama Proyek</span>
                      <span className="col-span-8 font-medium text-slate-800">
                        : {workspace.project.name}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-t border-slate-200 pt-5">
                    <div className="border-2 border-slate-800 px-5 py-2.5 bg-slate-50">
                      <div className="text-[11px] text-slate-500">Jumlah Uang</div>
                      <div className="tabular-nums text-lg font-extrabold text-slate-900">
                        {formatRupiah(activeReceipt.amount)}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-10 text-center text-xs">
                      <div>
                        <div className="text-slate-500 mb-14">Mengetahui / Pembayar,</div>
                        <div className="font-semibold text-slate-900 underline">
                          {activeReceipt.payerName}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-600 mb-1">{workspace.project.regency || 'Lokasi'}, {activeReceipt.date}</div>
                        <div className="text-slate-500 mb-12">Yang Menerima,</div>
                        <div className="font-semibold text-slate-900 underline">
                          {activeReceipt.receiverName}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
                  Belum ada kuitansi. Klik "Buat Kuitansi" untuk membuat kuitansi dengan terbilang otomatis.
                </div>
              )}
            </div>
          </div>
        )}

        {showReceiptModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!rNo.trim() || rAmount <= 0 || !rPurpose.trim()) return;
                const rec: Receipt = {
                  id: uid('rcp'),
                  projectId: workspace.project.id,
                  receiptNumber: rNo.trim(),
                  date: rDate,
                  receivedFrom: rFrom,
                  amount: rAmount,
                  amountInWords: terbilangRupiah(rAmount),
                  purpose: rPurpose.trim(),
                  receiverName: rReceiver.trim() || 'Penerima',
                  payerName: workspace.project.picName || 'Bendahara Proyek',
                  notes: '',
                };
                onSaveReceipt(rec);
                setSelectedReceiptId(rec.id);
                setShowReceiptModal(false);
                setRPurpose('');
              }}
              className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
            >
              <h3 className="text-base font-bold text-slate-900">Buat Kuitansi Otomatis</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nomor Kuitansi *</label>
                  <input type="text" required value={rNo} onChange={(e) => setRNo(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                  <input type="date" value={rDate} onChange={(e) => setRDate(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Sudah Terima Dari</label>
                <input type="text" value={rFrom} onChange={(e) => setRFrom(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nominal (Rp) *</label>
                <input type="number" min={1} required value={rAmount} onChange={(e) => setRAmount(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums" />
                <div className="mt-1 text-xs italic font-medium text-emerald-700">
                  Terbilang: {terbilangRupiah(rAmount)}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Untuk Pembayaran *</label>
                <input type="text" required value={rPurpose} onChange={(e) => setRPurpose(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Penerima</label>
                <input type="text" value={rReceiver} onChange={(e) => setRReceiver(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowReceiptModal(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
                <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Buat Kuitansi</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // mode === 'laporan'
  const reportTabs: Array<{ id: ReportKind; label: string }> = [
    { id: 'SURVEY', label: 'A. Survey Existing' },
    { id: 'RAB', label: 'B. Rekap RAB' },
    { id: 'MATERIAL', label: 'C. Material' },
    { id: 'UPAH', label: 'D. Upah' },
    { id: 'MINGGUAN', label: 'E. Mingguan' },
    { id: 'PROGRES', label: 'F. Progres' },
    { id: 'REALISASI', label: 'G. Realisasi' },
    { id: 'SPJ', label: 'H. SPJ' },
    { id: 'AKHIR', label: 'I. Laporan Akhir' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pusat Laporan Rehabilitasi &amp; Revitalisasi</h1>
          <p className="text-xs text-slate-500">
            Format dokumen resmi dengan kop madrasah/yayasan, siap cetak, PDF, dan Excel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportRabToExcel(workspace)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Excel RAB</span>
          </button>
          <button
            type="button"
            onClick={() => exportSpjAndReportToExcel(workspace)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Excel Laporan &amp; SPJ</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak / PDF Laporan</span>
          </button>
        </div>
      </div>

      {/* Report Selector */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-white p-2 no-print">
        {reportTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setReportKind(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              reportKind === t.id
                ? 'bg-emerald-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Printable Official Document */}
      <article className="rounded-lg border border-slate-200 bg-white p-8 space-y-6 print-container">
        {/* Institutional Letterhead */}
        <header className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-4">
            {workspace.project.logoUrl && (
              <img src={workspace.project.logoUrl} alt="Logo" className="h-14 w-14 object-contain" />
            )}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                {workspace.project.foundation || 'Yayasan / Pengelola Madrasah'}
              </div>
              <div className="text-lg font-bold text-slate-900">
                {workspace.project.schoolName || workspace.project.name}
              </div>
              <div className="text-xs text-slate-600">
                {workspace.project.location}, {workspace.project.regency} · NSM {workspace.project.nsm} · NPSN {workspace.project.npsn}
              </div>
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="font-bold text-slate-900">TAHUN ANGGARAN {workspace.project.fiscalYear}</div>
            <div className="text-slate-500">Tanggal Cetak: {todayIso()}</div>
          </div>
        </header>

        <div className="text-center">
          <h2 className="text-base font-bold uppercase underline text-slate-900">
            {reportTabs.find((t) => t.id === reportKind)?.label} — {workspace.project.name}
          </h2>
        </div>

        {(reportKind === 'AKHIR' || reportKind === 'REALISASI') && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border border-slate-200 rounded p-4 text-xs">
            <div>
              <div className="text-slate-500">Nilai Pagu Anggaran</div>
              <div className="tabular-nums font-bold text-slate-900">{formatRupiah(workspace.project.budgetValue)}</div>
            </div>
            <div>
              <div className="text-slate-500">Total RAB Terhitung</div>
              <div className="tabular-nums font-bold text-slate-900">{formatRupiah(metrics.totalRab)}</div>
            </div>
            <div>
              <div className="text-slate-500">Realisasi Pengeluaran</div>
              <div className="tabular-nums font-bold text-emerald-700">{formatRupiah(metrics.totalRealization)}</div>
            </div>
            <div>
              <div className="text-slate-500">Progres Fisik ({metrics.budgetStatus})</div>
              <div className="tabular-nums font-bold text-slate-900">{formatNumber(metrics.overallProgressPct, 1)}%</div>
            </div>
          </div>
        )}

        {(reportKind === 'SURVEY' || reportKind === 'AKHIR') && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase text-slate-800">Ringkasan Survey Kerusakan &amp; Volume Rehabilitasi</h3>
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-2">Komponen</th>
                  <th className="p-2">Kondisi</th>
                  <th className="p-2 text-right">Existing</th>
                  <th className="p-2 text-right">Rusak %</th>
                  <th className="p-2 text-right">Vol. Rehab</th>
                  <th className="p-2 text-right">Vol. Baru</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {workspace.damageAssessments.map((da) => (
                  <tr key={da.id}>
                    <td className="p-2">{da.componentGroup} · {da.componentName}</td>
                    <td className="p-2">{da.conditionStatus}</td>
                    <td className="p-2 text-right tabular-nums">{formatNumber(da.existingQty)} {da.unit}</td>
                    <td className="p-2 text-right tabular-nums">{da.damagePercent}%</td>
                    <td className="p-2 text-right tabular-nums">{formatNumber(da.rehabQty)} {da.unit}</td>
                    <td className="p-2 text-right tabular-nums">{formatNumber(da.newQty)} {da.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(reportKind === 'RAB' || reportKind === 'AKHIR') && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase text-slate-800">Rekapitulasi Anggaran per Kelompok Pekerjaan</h3>
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-2">Kelompok</th>
                  <th className="p-2 text-right">Material</th>
                  <th className="p-2 text-right">Upah</th>
                  <th className="p-2 text-right">Total RAB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {metrics.categoryBreakdown.map((c) => (
                  <tr key={c.code}>
                    <td className="p-2">{c.code}. {c.name}</td>
                    <td className="p-2 text-right tabular-nums">{formatRupiah(c.material)}</td>
                    <td className="p-2 text-right tabular-nums">{formatRupiah(c.labor)}</td>
                    <td className="p-2 text-right tabular-nums font-semibold">{formatRupiah(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportKind === 'MATERIAL' && (
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-2">Material</th>
                <th className="p-2 text-right">Kebutuhan</th>
                <th className="p-2 text-right">Dibeli</th>
                <th className="p-2 text-right">Dipakai</th>
                <th className="p-2 text-right">Sisa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {stocks.map((s) => (
                <tr key={s.materialId}>
                  <td className="p-2">{s.name} ({s.unit})</td>
                  <td className="p-2 text-right tabular-nums">{formatNumber(s.requiredQty)}</td>
                  <td className="p-2 text-right tabular-nums">{formatNumber(s.purchasedQty)}</td>
                  <td className="p-2 text-right tabular-nums">{formatNumber(s.usedQty)}</td>
                  <td className="p-2 text-right tabular-nums">{formatNumber(s.remainingStock)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportKind === 'UPAH' && (
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-2">Tenaga Kerja</th>
                <th className="p-2 text-right">Tarif Harian (OH)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {workspace.laborTypes.map((l) => (
                <tr key={l.id}>
                  <td className="p-2">{l.name}</td>
                  <td className="p-2 text-right tabular-nums">{formatRupiah(l.dailyRate)} / {l.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportKind === 'MINGGUAN' && (
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-2">Minggu</th>
                <th className="p-2">Periode</th>
                <th className="p-2 text-right">Material</th>
                <th className="p-2 text-right">Upah</th>
                <th className="p-2 text-right">Total Dana</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {weekly.map((w) => (
                <tr key={w.weekNumber}>
                  <td className="p-2 font-semibold">Minggu {w.weekNumber}</td>
                  <td className="p-2">{w.startDate} s/d {w.endDate}</td>
                  <td className="p-2 text-right tabular-nums">{formatRupiah(w.materialCost)}</td>
                  <td className="p-2 text-right tabular-nums">{formatRupiah(w.laborCost)}</td>
                  <td className="p-2 text-right tabular-nums font-bold">{formatRupiah(w.totalCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {reportKind === 'PROGRES' && (
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-2">Uraian Pekerjaan</th>
                <th className="p-2 text-right">Target</th>
                <th className="p-2 text-right">Realisasi</th>
                <th className="p-2 text-right">Persentase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {workspace.progressRecords.map((p) => {
                const rab = workspace.rabItems.find((r) => r.id === p.rabItemId);
                return (
                  <tr key={p.id}>
                    <td className="p-2">{rab?.name || p.rabItemId}</td>
                    <td className="p-2 text-right tabular-nums">{formatNumber(p.targetVolume)}</td>
                    <td className="p-2 text-right tabular-nums">{formatNumber(p.actualVolume)}</td>
                    <td className="p-2 text-right tabular-nums font-bold">{p.percentage}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {reportKind === 'SPJ' && (
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-2">Kode</th>
                <th className="p-2">Dokumen SPJ</th>
                <th className="p-2">Nomor</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {workspace.spjDocuments.map((d) => (
                <tr key={d.id}>
                  <td className="p-2 tabular-nums">{d.docType}</td>
                  <td className="p-2">{d.title}</td>
                  <td className="p-2">{d.docNumber || '-'}</td>
                  <td className="p-2 font-semibold">{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Institutional Signatures */}
        <footer className="grid grid-cols-2 gap-12 pt-8 text-center text-xs">
          <div>
            <div className="text-slate-600 mb-16">Mengetahui, Kepala Madrasah / Pemilik</div>
            <div className="font-bold text-slate-900 underline">
              {workspace.project.headmaster || workspace.project.ownerName}
            </div>
          </div>
          <div>
            <div className="text-slate-600 mb-16">Penanggung Jawab / Pelaksana Proyek</div>
            <div className="font-bold text-slate-900 underline">
              {workspace.project.picName || workspace.project.contractor}
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
};
