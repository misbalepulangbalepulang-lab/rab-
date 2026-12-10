import React, { useMemo, useState } from 'react';
import { Copy, Plus, Printer, Trash2 } from 'lucide-react';
import type {
  Invoice,
  InvoiceItem,
  MaterialUsage,
  ProjectWorkspace,
  Purchase,
  PurchaseItem,
} from '../types.ts';
import { getMaterialPriceMap, getMaterialStockSummaries } from '../lib/calculations.ts';
import { formatNumber, formatRupiah, todayIso, uid } from '../lib/terbilang.ts';

interface ProcurementAndStockViewProps {
  mode: 'pembelian' | 'nota' | 'stok';
  workspace: ProjectWorkspace;
  canManage: boolean;
  canEditStock: boolean;
  onSavePurchase: (purchase: Purchase, items: PurchaseItem[]) => void;
  onDeletePurchase: (id: string) => void;
  onSaveInvoice: (inv: Invoice, items: InvoiceItem[]) => void;
  onDeleteInvoice: (id: string) => void;
  onSaveMaterialUsage: (u: MaterialUsage) => void;
}

export const ProcurementAndStockView: React.FC<ProcurementAndStockViewProps> = ({
  mode,
  workspace,
  canManage,
  canEditStock,
  onSavePurchase,
  onDeletePurchase,
  onSaveInvoice,
  onDeleteInvoice,
  onSaveMaterialUsage,
}) => {
  const priceMap = useMemo(() => getMaterialPriceMap(workspace), [workspace]);
  const stockSummaries = useMemo(() => getMaterialStockSummaries(workspace), [workspace]);

  // Purchase form state
  const [showPurModal, setShowPurModal] = useState(false);
  const [purDate, setPurDate] = useState(todayIso());
  const [purInvoiceNo, setPurInvoiceNo] = useState('');
  const [purSupplierId, setPurSupplierId] = useState(workspace.suppliers[0]?.id || '');
  const [purMatId, setPurMatId] = useState(workspace.materials[0]?.id || '');
  const [purQty, setPurQty] = useState(10);
  const [purPrice, setPurPrice] = useState(workspace.materials[0]?.defaultPrice || 0);
  const [purMethod, setPurMethod] = useState('Transfer Bank');
  const [purProof, setPurProof] = useState('');
  const [purNotes, setPurNotes] = useState('');
  const [purError, setPurError] = useState('');
  const [overLimitConfirmed, setOverLimitConfirmed] = useState(false);

  // Invoice selected / edit state
  const [selectedInvId, setSelectedInvId] = useState(workspace.invoices[0]?.id || '');
  const [editInv, setEditInv] = useState<Invoice | null>(null);
  const [editInvItems, setEditInvItems] = useState<InvoiceItem[]>([]);

  // Material usage state
  const [showUsageModal, setShowUsageModal] = useState(false);
  const [usageDate, setUsageDate] = useState(todayIso());
  const [usageMatId, setUsageMatId] = useState(workspace.materials[0]?.id || '');
  const [usageRoomId, setUsageRoomId] = useState(workspace.rooms[0]?.id || '');
  const [usageQty, setUsageQty] = useState(1);
  const [usageNotes, setUsageNotes] = useState('');

  if (mode === 'pembelian') {
    const supMap = new Map(workspace.suppliers.map((s) => [s.id, s.name]));
    const matMap = new Map(workspace.materials.map((m) => [m.id, m]));

    const handlePurchaseSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setPurError('');
      const invNo = purInvoiceNo.trim();
      if (!invNo) {
        setPurError('Nomor nota wajib diisi.');
        return;
      }
      if (workspace.purchases.some((p) => p.invoiceNumber.toLowerCase() === invNo.toLowerCase())) {
        setPurError('Nomor nota sudah terdaftar (duplikasi tidak diperbolehkan).');
        return;
      }
      if (purQty <= 0 || purPrice < 0) {
        setPurError('Jumlah dan harga harus valid (> 0).');
        return;
      }

      const stock = stockSummaries.find((s) => s.materialId === purMatId);
      if (stock && purQty > stock.shortageQty && stock.shortageQty > 0 && !overLimitConfirmed) {
        setPurError(
          `Jumlah pembelian (${purQty}) melebihi sisa kekurangan kebutuhan (${formatNumber(stock.shortageQty)} ${stock.unit}). Centang konfirmasi di bawah untuk melanjutkan.`,
        );
        return;
      }

      const mat = matMap.get(purMatId);
      if (!mat) return;
      const pId = uid('pur');
      const total = Math.round(purQty * purPrice);

      onSavePurchase(
        {
          id: pId,
          projectId: workspace.project.id,
          date: purDate,
          invoiceNumber: invNo,
          supplierId: purSupplierId,
          paymentMethod: purMethod,
          totalAmount: total,
          proofRef: purProof || invNo,
          photoUrl: '',
          notes: purNotes || `Pembelian ${mat.name}`,
          updatedAt: todayIso(),
        },
        [
          {
            id: uid('pi'),
            projectId: workspace.project.id,
            purchaseId: pId,
            materialId: mat.id,
            qty: purQty,
            unit: mat.unit,
            unitPrice: purPrice,
            totalPrice: total,
          },
        ],
      );
      setShowPurModal(false);
      setPurInvoiceNo('');
      setPurNotes('');
      setOverLimitConfirmed(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Pencatatan Pembelian Material</h1>
            <p className="text-xs text-slate-500">
              Setiap pembelian yang disimpan otomatis memperbarui stok material dan realisasi anggaran proyek.
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                const m = workspace.materials[0];
                if (m) setPurPrice(priceMap.get(m.id) ?? m.defaultPrice);
                setPurError('');
                setOverLimitConfirmed(false);
                setShowPurModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat Pembelian Baru</span>
            </button>
          )}
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Tanggal</th>
                  <th className="py-2 pr-3 font-semibold">Nomor Nota</th>
                  <th className="py-2 pr-3 font-semibold">Supplier</th>
                  <th className="py-2 pr-3 font-semibold">Rincian Material</th>
                  <th className="py-2 pr-3 font-semibold">Pembayaran</th>
                  <th className="py-2 pr-3 text-right font-semibold">Total (Rp)</th>
                  <th className="py-2 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workspace.purchases.map((p) => {
                  const items = workspace.purchaseItems.filter((pi) => pi.purchaseId === p.id);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 tabular-nums text-slate-600">{p.date}</td>
                      <td className="py-2.5 pr-3 tabular-nums font-semibold text-slate-900">{p.invoiceNumber}</td>
                      <td className="py-2.5 pr-3 text-slate-700">{supMap.get(p.supplierId) || '-'}</td>
                      <td className="py-2.5 pr-3 text-slate-700">
                        {items.map((it) => {
                          const m = matMap.get(it.materialId);
                          return (
                            <div key={it.id}>
                              {m?.name || it.materialId}: {formatNumber(it.qty)} {it.unit}
                            </div>
                          );
                        })}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">{p.paymentMethod}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums font-bold text-slate-900">
                        {formatRupiah(p.totalAmount)}
                      </td>
                      <td className="py-2.5 text-right">
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => onDeletePurchase(p.id)}
                            className="p-1 text-slate-400 hover:text-red-700"
                            title="Hapus Pembelian"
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
        </section>

        {showPurModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form onSubmit={handlePurchaseSubmit} className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
              <h3 className="text-base font-bold text-slate-900">Catat Pembelian Material</h3>
              {purError && (
                <div className="rounded-md bg-red-50 border border-red-200 p-3 text-xs text-red-700">
                  {purError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                  <input type="date" required value={purDate} onChange={(e) => setPurDate(e.target.value)} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nomor Nota *</label>
                  <input type="text" required value={purInvoiceNo} onChange={(e) => setPurInvoiceNo(e.target.value)} placeholder="INV-2026-..." className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Supplier</label>
                  <select value={purSupplierId} onChange={(e) => setPurSupplierId(e.target.value)} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm">
                    {workspace.suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Metode Pembayaran</label>
                  <select value={purMethod} onChange={(e) => setPurMethod(e.target.value)} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm">
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="Tunai">Tunai</option>
                    <option value="Tempo / Kredit">Tempo / Kredit</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Material</label>
                <select
                  value={purMatId}
                  onChange={(e) => {
                    setPurMatId(e.target.value);
                    const m = workspace.materials.find((x) => x.id === e.target.value);
                    if (m) setPurPrice(priceMap.get(m.id) ?? m.defaultPrice);
                  }}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                >
                  {workspace.materials.map((m) => (
                    <option key={m.id} value={m.id}>{m.code} — {m.name} ({m.unit})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Jumlah Beli</label>
                  <input type="number" min="0.01" step="0.01" required value={purQty} onChange={(e) => setPurQty(Math.max(0, Number(e.target.value)))} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Harga Satuan (Rp)</label>
                  <input type="number" min="0" required value={purPrice} onChange={(e) => setPurPrice(Math.max(0, Number(e.target.value)))} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm tabular-nums" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Ref. Bukti Bayar</label>
                  <input type="text" value={purProof} onChange={(e) => setPurProof(e.target.value)} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Total Harga</label>
                  <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2 text-sm tabular-nums font-bold text-emerald-700">
                    {formatRupiah(Math.round(purQty * purPrice))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Keterangan</label>
                <input type="text" value={purNotes} onChange={(e) => setPurNotes(e.target.value)} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
              </div>
              {purError.includes('konfirmasi') && (
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={overLimitConfirmed} onChange={(e) => setOverLimitConfirmed(e.target.checked)} className="h-4 w-4 accent-emerald-700" />
                  <span>Konfirmasi pembelian melebihi rencana kebutuhan (stok cadangan).</span>
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowPurModal(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
                <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Simpan Pembelian</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'nota') {
    const activeInv = workspace.invoices.find((i) => i.id === selectedInvId) || workspace.invoices[0];
    const activeItems = activeInv
      ? workspace.invoiceItems.filter((ii) => ii.invoiceId === activeInv.id)
      : [];

    const openEdit = (inv: Invoice) => {
      setEditInv(inv);
      setEditInvItems(workspace.invoiceItems.filter((ii) => ii.invoiceId === inv.id));
    };

    const handleDuplicate = (inv: Invoice) => {
      const newId = uid('inv');
      const items = workspace.invoiceItems
        .filter((ii) => ii.invoiceId === inv.id)
        .map((ii) => ({ ...ii, id: uid('ii'), invoiceId: newId }));
      onSaveInvoice(
        {
          ...inv,
          id: newId,
          invoiceNumber: `${inv.invoiceNumber}-COPY`,
          status: 'Draft',
          updatedAt: todayIso(),
        },
        items,
      );
      setSelectedInvId(newId);
    };

    const handleNewInvoice = () => {
      const newId = uid('inv');
      const firstMat = workspace.materials[0];
      const inv: Invoice = {
        id: newId,
        projectId: workspace.project.id,
        invoiceNumber: `NOTA-${String(workspace.invoices.length + 1).padStart(3, '0')}/2026`,
        date: todayIso(),
        storeName: workspace.suppliers[0]?.name || 'Toko Bangunan',
        storeAddress: workspace.suppliers[0]?.address || '',
        buyerName: workspace.project.schoolName || workspace.project.name,
        subtotal: firstMat ? firstMat.defaultPrice : 0,
        discount: 0,
        shipping: 0,
        tax: 0,
        grandTotal: firstMat ? firstMat.defaultPrice : 0,
        status: 'Draft',
        supplierRep: 'Kasir / Supplier',
        receiverRep: workspace.project.picName || 'Pelaksana',
        notes: '',
        updatedAt: todayIso(),
      };
      const items: InvoiceItem[] = firstMat
        ? [
            {
              id: uid('ii'),
              projectId: workspace.project.id,
              invoiceId: newId,
              materialId: firstMat.id,
              materialName: firstMat.name,
              qty: 1,
              unit: firstMat.unit,
              unitPrice: firstMat.defaultPrice,
              totalPrice: firstMat.defaultPrice,
            },
          ]
        : [];
      openEdit(inv);
      setEditInv(inv);
      setEditInvItems(items);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Generator Nota &amp; Faktur Pembelian</h1>
            <p className="text-xs text-slate-500">
              Buat, edit, duplikasi, rekap status, dan cetak nota/faktur resmi proyek.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canManage && (
              <button
                type="button"
                onClick={handleNewInvoice}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Nota Baru</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / PDF Nota</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Invoice List */}
          <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-4 space-y-2 no-print">
            <h2 className="text-xs font-semibold text-slate-500 mb-2">
              Daftar Nota / Faktur ({workspace.invoices.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {workspace.invoices.map((inv) => {
                const active = activeInv?.id === inv.id;
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => setSelectedInvId(inv.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-md transition-colors ${
                      active ? 'bg-emerald-50 text-emerald-900' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="tabular-nums">{inv.invoiceNumber}</span>
                      <span className="tabular-nums">{formatRupiah(inv.grandTotal)}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {inv.storeName} · {inv.date} · {inv.status}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Printable Invoice Document */}
          <div className="lg:col-span-8">
            {activeInv ? (
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-6 print-container">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 no-print">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500">Status Rekap:</span>
                    <select
                      disabled={!canManage}
                      value={activeInv.status}
                      onChange={(e) =>
                        onSaveInvoice(
                          { ...activeInv, status: e.target.value as Invoice['status'], updatedAt: todayIso() },
                          activeItems,
                        )
                      }
                      className="rounded border border-slate-200 px-2 py-1 text-xs font-medium"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Belum Direkap">Belum Direkap</option>
                      <option value="Sudah Direkap">Sudah Direkap</option>
                    </select>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(activeInv)}
                        className="rounded border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit Nota
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(activeInv)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Duplikasi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteInvoice(activeInv.id)}
                        className="rounded border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>

                {/* Printable Invoice Content */}
                <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                  <div>
                    <div className="text-lg font-bold text-slate-900">{activeInv.storeName}</div>
                    <div className="text-xs text-slate-600">{activeInv.storeAddress}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">NOTA / FAKTUR PEMBELIAN</div>
                    <div className="tabular-nums text-xs font-semibold text-emerald-700">
                      No: {activeInv.invoiceNumber}
                    </div>
                    <div className="text-xs text-slate-500">Tanggal: {activeInv.date}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="text-slate-500">Proyek:</div>
                    <div className="font-semibold text-slate-900">{workspace.project.name}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Pembeli / Lembaga:</div>
                    <div className="font-semibold text-slate-900">{activeInv.buyerName}</div>
                  </div>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className="border-y border-slate-300 bg-slate-50">
                    <tr>
                      <th className="py-2 px-2">No</th>
                      <th className="py-2 px-2">Material</th>
                      <th className="py-2 px-2 text-right">Qty</th>
                      <th className="py-2 px-2">Satuan</th>
                      <th className="py-2 px-2 text-right">Harga</th>
                      <th className="py-2 px-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {activeItems.map((it, idx) => (
                      <tr key={it.id}>
                        <td className="py-2 px-2 tabular-nums">{idx + 1}</td>
                        <td className="py-2 px-2 font-medium text-slate-900">{it.materialName}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(it.qty)}</td>
                        <td className="py-2 px-2">{it.unit}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatRupiah(it.unitPrice)}</td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold">{formatRupiah(it.totalPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex justify-end">
                  <div className="w-64 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="tabular-nums font-medium">{formatRupiah(activeInv.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Diskon</span>
                      <span className="tabular-nums">- {formatRupiah(activeInv.discount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Ongkos Kirim</span>
                      <span className="tabular-nums">{formatRupiah(activeInv.shipping)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Pajak</span>
                      <span className="tabular-nums">{formatRupiah(activeInv.tax)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-900 pt-1.5 text-sm font-bold text-slate-900">
                      <span>GRAND TOTAL</span>
                      <span className="tabular-nums text-emerald-700">{formatRupiah(activeInv.grandTotal)}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs">
                  <div>
                    <div className="text-slate-500 mb-14">Penerima / Pelaksana Proyek,</div>
                    <div className="font-semibold text-slate-900 underline">{activeInv.receiverRep}</div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-14">Hormat Kami / Supplier,</div>
                    <div className="font-semibold text-slate-900 underline">{activeInv.supplierRep}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
                Belum ada nota. Klik "Buat Nota Baru" untuk memulai.
              </div>
            )}
          </div>
        </div>

        {/* Edit Invoice Modal */}
        {editInv && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editInv.invoiceNumber.trim()) return;
                const subtotal = editInvItems.reduce((a, b) => a + b.totalPrice, 0);
                const grandTotal = Math.max(0, subtotal - editInv.discount + editInv.shipping + editInv.tax);
                onSaveInvoice({ ...editInv, subtotal, grandTotal, updatedAt: todayIso() }, editInvItems);
                setSelectedInvId(editInv.id);
                setEditInv(null);
              }}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
            >
              <h3 className="text-base font-bold text-slate-900">Editor Nota / Faktur</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nomor Nota *</label>
                  <input type="text" required value={editInv.invoiceNumber} onChange={(e) => setEditInv({ ...editInv, invoiceNumber: e.target.value })} className="w-full rounded border border-slate-200 px-3 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
                  <input type="date" value={editInv.date} onChange={(e) => setEditInv({ ...editInv, date: e.target.value })} className="w-full rounded border border-slate-200 px-3 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nama Toko / Supplier</label>
                  <input type="text" value={editInv.storeName} onChange={(e) => setEditInv({ ...editInv, storeName: e.target.value })} className="w-full rounded border border-slate-200 px-3 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Alamat Toko</label>
                  <input type="text" value={editInv.storeAddress} onChange={(e) => setEditInv({ ...editInv, storeAddress: e.target.value })} className="w-full rounded border border-slate-200 px-3 py-1.5 text-sm" />
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Item Nota</span>
                  <button
                    type="button"
                    onClick={() => {
                      const m = workspace.materials[0];
                      setEditInvItems([
                        ...editInvItems,
                        {
                          id: uid('ii'),
                          projectId: workspace.project.id,
                          invoiceId: editInv.id,
                          materialId: m?.id || '',
                          materialName: m?.name || 'Material',
                          qty: 1,
                          unit: m?.unit || 'unit',
                          unitPrice: m?.defaultPrice || 0,
                          totalPrice: m?.defaultPrice || 0,
                        },
                      ]);
                    }}
                    className="text-xs font-medium text-emerald-700"
                  >
                    + Tambah Baris
                  </button>
                </div>
                {editInvItems.map((it, idx) => (
                  <div key={it.id} className="grid grid-cols-12 gap-2 items-center text-xs">
                    <input
                      type="text"
                      value={it.materialName}
                      onChange={(e) => {
                        const copy = [...editInvItems];
                        copy[idx] = { ...it, materialName: e.target.value };
                        setEditInvItems(copy);
                      }}
                      className="col-span-5 rounded border border-slate-200 px-2 py-1"
                    />
                    <input
                      type="number"
                      min={0.01}
                      step="0.01"
                      value={it.qty}
                      onChange={(e) => {
                        const q = Math.max(0, Number(e.target.value));
                        const copy = [...editInvItems];
                        copy[idx] = { ...it, qty: q, totalPrice: Math.round(q * it.unitPrice) };
                        setEditInvItems(copy);
                      }}
                      className="col-span-2 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      value={it.unitPrice}
                      onChange={(e) => {
                        const p = Math.max(0, Number(e.target.value));
                        const copy = [...editInvItems];
                        copy[idx] = { ...it, unitPrice: p, totalPrice: Math.round(it.qty * p) };
                        setEditInvItems(copy);
                      }}
                      className="col-span-3 rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setEditInvItems(editInvItems.filter((x) => x.id !== it.id))}
                      className="col-span-2 text-red-600 text-right"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Diskon (Rp)</label>
                  <input type="number" min={0} value={editInv.discount} onChange={(e) => setEditInv({ ...editInv, discount: Math.max(0, Number(e.target.value)) })} className="w-full rounded border border-slate-200 px-2 py-1.5 text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Ongkos Kirim (Rp)</label>
                  <input type="number" min={0} value={editInv.shipping} onChange={(e) => setEditInv({ ...editInv, shipping: Math.max(0, Number(e.target.value)) })} className="w-full rounded border border-slate-200 px-2 py-1.5 text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Pajak (Rp)</label>
                  <input type="number" min={0} value={editInv.tax} onChange={(e) => setEditInv({ ...editInv, tax: Math.max(0, Number(e.target.value)) })} className="w-full rounded border border-slate-200 px-2 py-1.5 text-sm tabular-nums" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditInv(null)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
                <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Simpan Nota</button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // mode === 'stok'
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Stok &amp; Pemakaian Material Proyek</h1>
          <p className="text-xs text-slate-500">
            Pantau perbandingan kebutuhan RAB, jumlah dibeli, pemakaian di lapangan, sisa stok gudang, dan kekurangan.
          </p>
        </div>
        {canEditStock && (
          <button
            type="button"
            onClick={() => setShowUsageModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Catat Pemakaian Lapangan</span>
          </button>
        )}
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-semibold">Material</th>
                <th className="py-2 pr-3 font-semibold">Satuan</th>
                <th className="py-2 pr-3 text-right font-semibold">Kebutuhan RAB</th>
                <th className="py-2 pr-3 text-right font-semibold">Sudah Dibeli</th>
                <th className="py-2 pr-3 text-right font-semibold">Sudah Digunakan</th>
                <th className="py-2 pr-3 text-right font-semibold">Sisa Stok</th>
                <th className="py-2 text-right font-semibold">Kekurangan Beli</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stockSummaries.map((s) => (
                <tr key={s.materialId} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3">
                    <div className="font-semibold text-slate-900">{s.name}</div>
                    <div className="text-[11px] text-slate-500">{s.code} · {s.category}</div>
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">{s.unit}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums">{formatNumber(s.requiredQty)}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-emerald-700 font-medium">{formatNumber(s.purchasedQty)}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-slate-700">{formatNumber(s.usedQty)}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums font-semibold text-slate-900">{formatNumber(s.remainingStock)}</td>
                  <td className={`py-2.5 text-right tabular-nums font-bold ${s.shortageQty > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                    {s.shortageQty > 0 ? formatNumber(s.shortageQty) : 'Terpenuhi'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {showUsageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (usageQty <= 0) return;
              onSaveMaterialUsage({
                id: uid('mu'),
                projectId: workspace.project.id,
                date: usageDate,
                materialId: usageMatId,
                roomId: usageRoomId,
                qty: usageQty,
                notes: usageNotes,
              });
              setShowUsageModal(false);
              setUsageNotes('');
            }}
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-900">Catat Pemakaian Material Lapangan</h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
              <input type="date" value={usageDate} onChange={(e) => setUsageDate(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Material</label>
              <select value={usageMatId} onChange={(e) => setUsageMatId(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm">
                {workspace.materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Ruang / Lokasi Pemakaian</label>
              <select value={usageRoomId} onChange={(e) => setUsageRoomId(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm">
                {workspace.rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Jumlah Dipakai</label>
              <input type="number" min="0.01" step="0.01" value={usageQty} onChange={(e) => setUsageQty(Math.max(0, Number(e.target.value)))} className="w-full rounded border border-slate-200 px-3 py-2 text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
              <input type="text" value={usageNotes} onChange={(e) => setUsageNotes(e.target.value)} className="w-full rounded border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowUsageModal(false)} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700">Batal</button>
              <button type="submit" className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Simpan Pemakaian</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
