import * as XLSX from 'xlsx';
import type { Material, ProjectWorkspace, RabItem, WorkItem } from '../types.ts';
import { computeDashboardMetrics, getMaterialStockSummaries } from './calculations.ts';
import { todayIso, uid } from './terbilang.ts';

export function exportRabToExcel(ws: ProjectWorkspace) {
  const wb = XLSX.utils.book_new();
  const catMap = new Map(ws.workCategories.map((c) => [c.code, c.name]));
  const roomMap = new Map(ws.rooms.map((r) => [r.id, r.name]));

  const rabRows = ws.rabItems.map((item, idx) => ({
    No: idx + 1,
    Kode: item.code,
    Kelompok: `${item.categoryCode}. ${catMap.get(item.categoryCode) || item.categoryCode}`,
    Jenis: item.workType === 'NEW' ? 'Pembangunan Baru' : 'Rehabilitasi',
    Ruang: roomMap.get(item.roomId) || 'Umum',
    Uraian_Pekerjaan: item.name,
    Volume: item.volume,
    Satuan: item.unit,
    Harga_Material_Satuan: item.materialUnitCost,
    Harga_Upah_Satuan: item.laborUnitCost,
    Harga_Satuan: item.unitPrice,
    Jumlah_Harga: item.totalPrice,
  }));

  const metrics = computeDashboardMetrics(ws);
  const rekapRows = metrics.categoryBreakdown.map((c, idx) => ({
    No: idx + 1,
    Kode: c.code,
    Kelompok_Pekerjaan: c.name,
    Total_Material: c.material,
    Total_Upah: c.labor,
    Total_RAB: c.total,
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rabRows), 'RAB Lengkap');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rekapRows), 'Rekapitulasi RAB');
  XLSX.writeFile(wb, `RAB_${ws.project.name.replace(/\s+/g, '_')}_${todayIso()}.xlsx`);
}

export function exportMaterialsToExcel(ws: ProjectWorkspace) {
  const wb = XLSX.utils.book_new();
  const stockRows = getMaterialStockSummaries(ws).map((s, idx) => ({
    No: idx + 1,
    Kode: s.code,
    Nama_Material: s.name,
    Kategori: s.category,
    Spesifikasi: s.spec,
    Satuan: s.unit,
    Harga_Satuan: s.unitPrice,
    Supplier: s.supplierName,
    Kebutuhan: s.requiredQty,
    Sudah_Dibeli: s.purchasedQty,
    Sudah_Digunakan: s.usedQty,
    Sisa_Stok: s.remainingStock,
    Kekurangan: s.shortageQty,
    Estimasi_Total: s.estimatedTotalCost,
  }));

  const catalogRows = ws.materials.map((m, idx) => ({
    No: idx + 1,
    Kode: m.code,
    Nama_Material: m.name,
    Kategori: m.category,
    Spesifikasi: m.spec,
    Satuan: m.unit,
    Harga: m.defaultPrice,
    Tanggal_Harga: m.priceDate,
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stockRows), 'Kebutuhan & Stok');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(catalogRows), 'Database Material');
  XLSX.writeFile(wb, `Material_${ws.project.name.replace(/\s+/g, '_')}_${todayIso()}.xlsx`);
}

export function exportSpjAndReportToExcel(ws: ProjectWorkspace) {
  const wb = XLSX.utils.book_new();
  const spjRows = ws.spjDocuments.map((d, idx) => ({
    No: idx + 1,
    Kode: d.docType,
    Dokumen: d.title,
    Nomor_Dokumen: d.docNumber,
    Status: d.status,
    Catatan: d.notes,
  }));
  const expRows = [
    ...ws.purchases.map((p) => ({
      Tanggal: p.date,
      Jenis: 'Pembelian Material',
      Nomor_Bukti: p.invoiceNumber,
      Uraian: p.notes,
      Metode: p.paymentMethod,
      Jumlah: p.totalAmount,
    })),
    ...ws.expenses.map((e) => ({
      Tanggal: e.date,
      Jenis: e.category,
      Nomor_Bukti: e.invoiceNumber,
      Uraian: e.description,
      Metode: e.paymentMethod,
      Jumlah: e.amount,
    })),
  ];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(spjRows), 'Checklist SPJ');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expRows), 'Realisasi Pengeluaran');
  XLSX.writeFile(wb, `SPJ_Laporan_${ws.project.name.replace(/\s+/g, '_')}_${todayIso()}.xlsx`);
}

export async function parseMaterialExcel(
  file: File,
  projectId: string,
): Promise<Partial<Material>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  const now = todayIso();

  return rows
    .map((r, idx) => {
      const name = String(r['Nama_Material'] || r['Nama'] || r['name'] || '').trim();
      if (!name) return null;
      const code = String(r['Kode'] || r['code'] || `IMP-${idx + 1}`).trim();
      const unit = String(r['Satuan'] || r['unit'] || 'unit').trim();
      const price = Number(r['Harga'] || r['Harga_Satuan'] || r['price'] || 0);
      return {
        id: uid('mat'),
        projectId,
        code,
        name,
        category: String(r['Kategori'] || r['category'] || 'Umum').trim(),
        spec: String(r['Spesifikasi'] || r['spec'] || '-').trim(),
        unit,
        defaultPrice: Number.isFinite(price) && price >= 0 ? price : 0,
        supplierId: 'sup_1',
        priceDate: now,
        notes: 'Hasil import Excel',
        updatedAt: now,
      };
    })
    .filter((x): x is Material => x !== null);
}

export async function parseWorkItemsExcel(
  file: File,
  projectId: string,
): Promise<WorkItem[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  const now = todayIso();

  return rows
    .map((r, idx) => {
      const name = String(r['Uraian_Pekerjaan'] || r['Uraian'] || r['name'] || '').trim();
      if (!name) return null;
      const code = String(r['Kode'] || r['code'] || `P.${idx + 1}`).trim();
      const catCode = code.split('.')[0]?.toUpperCase() || 'P';
      const unit = String(r['Satuan'] || r['unit'] || 'ls').trim();
      return {
        id: uid('w'),
        projectId,
        categoryId: `cat_${catCode}`,
        categoryCode: catCode,
        code,
        name,
        unit,
        isDemolition: name.toLowerCase().includes('bongkar'),
        isCustom: true,
        notes: 'Import Excel',
        updatedAt: now,
      };
    })
    .filter((x): x is WorkItem => x !== null);
}

export async function parseRabExcel(
  file: File,
  ws: ProjectWorkspace,
): Promise<RabItem[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
  const now = todayIso();
  const defaultRoomId = ws.rooms[0]?.id || '';
  const defaultBuildingId = ws.buildings[0]?.id || '';

  return rows
    .map<RabItem | null>((r, idx) => {
      const name = String(r['Uraian_Pekerjaan'] || r['Uraian'] || r['name'] || '').trim();
      if (!name) return null;
      const volume = Math.max(0, Number(r['Volume'] || r['volume'] || 0));
      const unitPrice = Math.max(0, Number(r['Harga_Satuan'] || r['unitPrice'] || 0));
      const unit = String(r['Satuan'] || r['unit'] || 'ls').trim();
      const code = String(r['Kode'] || r['code'] || `P.${idx + 1}`).trim();
      const catCode = code.split('.')[0]?.toUpperCase() || 'P';
      return {
        id: uid('rab_imp'),
        projectId: ws.project.id,
        buildingId: defaultBuildingId,
        roomId: defaultRoomId,
        assessmentId: '',
        workItemId: '',
        categoryCode: catCode,
        code,
        name,
        workType: 'REHAB',
        isDemolition: name.toLowerCase().includes('bongkar'),
        volume,
        unit,
        materialUnitCost: Math.round(unitPrice * 0.7),
        laborUnitCost: Math.round(unitPrice * 0.3),
        unitPrice,
        totalPrice: Math.round(volume * unitPrice),
        manualVolume: true,
        notes: 'Import Excel RAB',
        updatedAt: now,
      };
    })
    .filter((x): x is RabItem => x !== null);
}

export function exportProjectJsonBackup(ws: ProjectWorkspace) {
  const blob = new Blob([JSON.stringify(ws, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Backup_${ws.project.name.replace(/\s+/g, '_')}_${todayIso()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
