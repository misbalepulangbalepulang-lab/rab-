import type {
  ComponentGroup,
  LaborType,
  Material,
  MaterialPrice,
  Supplier,
  WorkCategory,
  WorkCoefficient,
  WorkItem,
} from '../types.ts';
import { todayIso } from './terbilang.ts';

export interface ComponentMapping {
  group: ComponentGroup;
  name: string;
  unit: string;
  installCode: string;
  demolitionCode?: string;
}

export const COMPONENT_GROUPS: { group: ComponentGroup; label: string; items: { name: string; unit: string; installCode: string; demolitionCode?: string }[] }[] = [
  {
    group: 'STRUKTUR',
    label: 'Struktur',
    items: [
      { name: 'Pondasi', unit: 'm³', installCode: 'D.01', demolitionCode: 'B.04' },
      { name: 'Sloof', unit: 'm³', installCode: 'D.03', demolitionCode: 'B.04' },
      { name: 'Kolom', unit: 'm³', installCode: 'E.01', demolitionCode: 'B.04' },
      { name: 'Balok', unit: 'm³', installCode: 'E.02', demolitionCode: 'B.04' },
      { name: 'Ring balok', unit: 'm³', installCode: 'E.03', demolitionCode: 'B.04' },
    ],
  },
  {
    group: 'DINDING',
    label: 'Dinding & Finishing',
    items: [
      { name: 'Bata', unit: 'm²', installCode: 'F.01', demolitionCode: 'B.04' },
      { name: 'Plester', unit: 'm²', installCode: 'F.04', demolitionCode: 'B.04' },
      { name: 'Acian', unit: 'm²', installCode: 'F.05' },
      { name: 'Cat', unit: 'm²', installCode: 'K.03' },
    ],
  },
  {
    group: 'LANTAI',
    label: 'Lantai',
    items: [
      { name: 'Rabat', unit: 'm²', installCode: 'G.01', demolitionCode: 'B.03' },
      { name: 'Keramik', unit: 'm²', installCode: 'G.02', demolitionCode: 'B.03' },
      { name: 'Plin', unit: 'm', installCode: 'G.05', demolitionCode: 'B.03' },
      { name: 'Permukaan lantai', unit: 'm²', installCode: 'G.02', demolitionCode: 'B.03' },
    ],
  },
  {
    group: 'ATAP',
    label: 'Atap',
    items: [
      { name: 'Rangka', unit: 'm²', installCode: 'H.01', demolitionCode: 'B.01' },
      { name: 'Genteng', unit: 'm²', installCode: 'H.03', demolitionCode: 'B.01' },
      { name: 'Spandek', unit: 'm²', installCode: 'H.04', demolitionCode: 'B.01' },
      { name: 'Nok', unit: 'm', installCode: 'H.06', demolitionCode: 'B.01' },
      { name: 'Talang', unit: 'm', installCode: 'H.07', demolitionCode: 'B.01' },
      { name: 'Lisplank', unit: 'm', installCode: 'H.08', demolitionCode: 'B.01' },
    ],
  },
  {
    group: 'PLAFOND',
    label: 'Plafond',
    items: [
      { name: 'Rangka', unit: 'm²', installCode: 'I.04', demolitionCode: 'B.02' },
      { name: 'Gypsum', unit: 'm²', installCode: 'I.01', demolitionCode: 'B.02' },
      { name: 'GRC', unit: 'm²', installCode: 'I.02', demolitionCode: 'B.02' },
      { name: 'PVC', unit: 'm²', installCode: 'I.03', demolitionCode: 'B.02' },
      { name: 'Lis', unit: 'm', installCode: 'I.06', demolitionCode: 'B.02' },
    ],
  },
  {
    group: 'KUSEN',
    label: 'Kusen, Pintu & Jendela',
    items: [
      { name: 'Kusen pintu', unit: 'unit', installCode: 'J.01', demolitionCode: 'B.05' },
      { name: 'Kusen jendela', unit: 'unit', installCode: 'J.02', demolitionCode: 'B.05' },
      { name: 'Daun pintu', unit: 'unit', installCode: 'J.04', demolitionCode: 'B.05' },
      { name: 'Daun jendela', unit: 'unit', installCode: 'J.05', demolitionCode: 'B.05' },
      { name: 'Kaca', unit: 'm²', installCode: 'J.06', demolitionCode: 'B.05' },
      { name: 'Engsel', unit: 'set', installCode: 'J.07' },
      { name: 'Handle', unit: 'set', installCode: 'J.08' },
      { name: 'Kunci', unit: 'set', installCode: 'J.09' },
    ],
  },
  {
    group: 'SANITASI',
    label: 'Sanitasi & Plumbing',
    items: [
      { name: 'Closet', unit: 'unit', installCode: 'L.01', demolitionCode: 'B.06' },
      { name: 'Wastafel', unit: 'unit', installCode: 'L.02', demolitionCode: 'B.06' },
      { name: 'Kran', unit: 'unit', installCode: 'L.03', demolitionCode: 'B.06' },
      { name: 'Pipa', unit: 'm', installCode: 'L.04', demolitionCode: 'B.06' },
      { name: 'Floor drain', unit: 'unit', installCode: 'L.05', demolitionCode: 'B.06' },
      { name: 'Septic tank', unit: 'unit', installCode: 'L.06' },
    ],
  },
  {
    group: 'LISTRIK',
    label: 'Instalasi Listrik',
    items: [
      { name: 'Kabel', unit: 'm', installCode: 'M.01', demolitionCode: 'B.07' },
      { name: 'Lampu', unit: 'titik', installCode: 'M.03', demolitionCode: 'B.07' },
      { name: 'Saklar', unit: 'unit', installCode: 'M.04', demolitionCode: 'B.07' },
      { name: 'Stop kontak', unit: 'unit', installCode: 'M.05', demolitionCode: 'B.07' },
      { name: 'MCB', unit: 'unit', installCode: 'M.06', demolitionCode: 'B.07' },
      { name: 'Panel', unit: 'unit', installCode: 'M.07', demolitionCode: 'B.07' },
    ],
  },
  {
    group: 'SELASAR',
    label: 'Selasar',
    items: [
      { name: 'Tiang', unit: 'unit', installCode: 'N.03', demolitionCode: 'B.04' },
      { name: 'Atap', unit: 'm²', installCode: 'N.01', demolitionCode: 'B.01' },
      { name: 'Lantai', unit: 'm²', installCode: 'N.04', demolitionCode: 'B.03' },
      { name: 'Plafond', unit: 'm²', installCode: 'N.05', demolitionCode: 'B.02' },
      { name: 'Pengecatan', unit: 'm²', installCode: 'N.06' },
      { name: 'Talang', unit: 'm', installCode: 'N.07', demolitionCode: 'B.01' },
    ],
  },
  {
    group: 'HALAMAN',
    label: 'Halaman & Lingkungan',
    items: [
      { name: 'Paving', unit: 'm²', installCode: 'O.01', demolitionCode: 'B.08' },
      { name: 'Beton', unit: 'm²', installCode: 'O.02', demolitionCode: 'B.08' },
      { name: 'Drainase', unit: 'm', installCode: 'O.03', demolitionCode: 'B.08' },
      { name: 'Pagar', unit: 'm', installCode: 'O.04', demolitionCode: 'B.04' },
      { name: 'Taman', unit: 'm²', installCode: 'O.06' },
    ],
  },
];

export function findComponentMapping(group: ComponentGroup, name: string): ComponentMapping | undefined {
  const grp = COMPONENT_GROUPS.find((g) => g.group === group);
  if (!grp) return undefined;
  const item = grp.items.find((i) => i.name.toLowerCase() === name.toLowerCase());
  if (!item) return undefined;
  return { group, ...item };
}

export function buildDefaultCatalog(projectId: string): {
  workCategories: WorkCategory[];
  suppliers: Supplier[];
  laborTypes: LaborType[];
  materials: Material[];
  materialPrices: MaterialPrice[];
  workItems: WorkItem[];
  workCoefficients: WorkCoefficient[];
} {
  const now = todayIso();

  const workCategories: WorkCategory[] = [
    { id: 'cat_A', projectId, code: 'A', name: 'Persiapan', sortOrder: 1 },
    { id: 'cat_B', projectId, code: 'B', name: 'Pembongkaran', sortOrder: 2 },
    { id: 'cat_C', projectId, code: 'C', name: 'Tanah', sortOrder: 3 },
    { id: 'cat_D', projectId, code: 'D', name: 'Pondasi', sortOrder: 4 },
    { id: 'cat_E', projectId, code: 'E', name: 'Struktur', sortOrder: 5 },
    { id: 'cat_F', projectId, code: 'F', name: 'Dinding', sortOrder: 6 },
    { id: 'cat_G', projectId, code: 'G', name: 'Lantai', sortOrder: 7 },
    { id: 'cat_H', projectId, code: 'H', name: 'Atap', sortOrder: 8 },
    { id: 'cat_I', projectId, code: 'I', name: 'Plafond', sortOrder: 9 },
    { id: 'cat_J', projectId, code: 'J', name: 'Kusen', sortOrder: 10 },
    { id: 'cat_K', projectId, code: 'K', name: 'Pengecatan', sortOrder: 11 },
    { id: 'cat_L', projectId, code: 'L', name: 'Sanitasi', sortOrder: 12 },
    { id: 'cat_M', projectId, code: 'M', name: 'Listrik', sortOrder: 13 },
    { id: 'cat_N', projectId, code: 'N', name: 'Selasar', sortOrder: 14 },
    { id: 'cat_O', projectId, code: 'O', name: 'Halaman', sortOrder: 15 },
    { id: 'cat_P', projectId, code: 'P', name: 'Pekerjaan Tambahan', sortOrder: 16 },
  ];

  const suppliers: Supplier[] = [
    { id: 'sup_1', projectId, name: 'TB. Berkah Jaya Bangunan', address: 'Jl. Raya Balepulang No. 45', phone: '0812-3456-7890', category: 'Material Umum & Semen', notes: 'Supplier utama bahan struktur dan finishing' },
    { id: 'sup_2', projectId, name: 'CV. Baja Atap Nusantara', address: 'Jl. Ahmad Yani Km. 4', phone: '0813-9876-5432', category: 'Baja Ringan & Plafond', notes: 'Rangka hollow, gypsum, GRC, genteng metal' },
    { id: 'sup_3', projectId, name: 'UD. Kayu & Kusen Lestari', address: 'Jl. Diponegoro No. 18', phone: '0857-2233-4455', category: 'Kusen, Pintu & Cat', notes: 'Kusen kayu kamper/aluminium & kaca' },
    { id: 'sup_4', projectId, name: 'Toko Listrik & Sanitasi Mandiri', address: 'Komplek Pasar Baru Blok B-12', phone: '0821-7788-9900', category: 'Sanitasi & Listrik', notes: 'Pipa, closet, kabel, lampu LED, MCB' },
  ];

  const laborTypes: LaborType[] = [
    { id: 'lab_pekerja', projectId, code: 'L.01', name: 'Pekerja', unit: 'OH', dailyRate: 110000 },
    { id: 'lab_tukang', projectId, code: 'L.02', name: 'Tukang', unit: 'OH', dailyRate: 140000 },
    { id: 'lab_kepala', projectId, code: 'L.03', name: 'Kepala Tukang', unit: 'OH', dailyRate: 165000 },
    { id: 'lab_mandor', projectId, code: 'L.04', name: 'Mandor', unit: 'OH', dailyRate: 185000 },
    { id: 'lab_teknisi', projectId, code: 'L.05', name: 'Teknisi', unit: 'OH', dailyRate: 160000 },
  ];

  const rawMaterials: Array<[string, string, string, string, string, number, string]> = [
    ['M-001', 'Semen Portland 50 kg', 'Perekat & Struktur', 'SNI 50 kg/zak', 'zak', 68000, 'sup_1'],
    ['M-002', 'Pasir Pasang', 'Agregat', 'Pasir kali ayak m³', 'm³', 265000, 'sup_1'],
    ['M-003', 'Pasir Beton', 'Agregat', 'Pasir beton kasar m³', 'm³', 290000, 'sup_1'],
    ['M-004', 'Pasir Urug', 'Tanah & Urugan', 'Pasir urug padat m³', 'm³', 195000, 'sup_1'],
    ['M-005', 'Batu Kali Belah', 'Pondasi', 'Batu belah 15/20 cm', 'm³', 275000, 'sup_1'],
    ['M-006', 'Batu Split / Kerikil 2/3', 'Struktur', 'Batu pecah mesin', 'm³', 310000, 'sup_1'],
    ['M-007', 'Bata Merah Press', 'Dinding', 'Ukuran 20x10x5 cm', 'buah', 950, 'sup_1'],
    ['M-008', 'Bata Ringan Hebel 10 cm', 'Dinding', '60x20x10 cm', 'buah', 9500, 'sup_1'],
    ['M-009', 'Batako Press', 'Dinding', '40x20x10 cm', 'buah', 4200, 'sup_1'],
    ['M-010', 'Besi Beton Polos Ø10 mm', 'Struktur', 'Panjang 12 m SNI', 'btg', 78000, 'sup_1'],
    ['M-011', 'Besi Beton Ø6 mm (Begel)', 'Struktur', 'Panjang 12 m SNI', 'btg', 34000, 'sup_1'],
    ['M-012', 'Kawat Bendrat', 'Struktur', 'Kawat ikat beton', 'kg', 24000, 'sup_1'],
    ['M-013', 'Papan Bekisting Meranti', 'Struktur', '2x20x400 cm', 'lbr', 45000, 'sup_1'],
    ['M-014', 'Keramik Lantai 40x40 cm', 'Lantai', 'KW 1 Anti Slip', 'm²', 72000, 'sup_1'],
    ['M-015', 'Granit Lantai 60x60 cm', 'Lantai', 'Polished / Matte', 'm²', 145000, 'sup_1'],
    ['M-016', 'Nat Keramik (Semen Warna)', 'Lantai', 'Kemasan 1 kg', 'kg', 18000, 'sup_1'],
    ['M-017', 'Rangka Atap Baja Ringan C75', 'Atap', 'Canal C 0.75 mm', 'm²', 135000, 'sup_2'],
    ['M-018', 'Genteng Metal Berpasir', 'Atap', 'Tebal 0.30 mm', 'm²', 82000, 'sup_2'],
    ['M-019', 'Atap Spandek Galvalum', 'Atap', 'Tebal 0.35 mm', 'm²', 74000, 'sup_2'],
    ['M-020', 'Nok / Bubungan Metal', 'Atap', 'Panjang 1 m', 'm', 48000, 'sup_2'],
    ['M-021', 'Talang Galvalum U', 'Atap', 'Lebar 30 cm', 'm', 58000, 'sup_2'],
    ['M-022', 'Lisplank GRC 20 cm', 'Atap', 'Panjang 2.44 m', 'm', 34000, 'sup_2'],
    ['M-023', 'Papan Gypsum 9 mm', 'Plafond', '120x240 cm (2.88 m²)', 'lbr', 72000, 'sup_2'],
    ['M-024', 'Papan GRC Board 4 mm', 'Plafond', '120x240 cm', 'lbr', 66000, 'sup_2'],
    ['M-025', 'Plafond PVC Motif Kayu/Putih', 'Plafond', 'Tebal 8 mm', 'm²', 85000, 'sup_2'],
    ['M-026', 'Rangka Hollow Galvalum 2x4 & 4x4', 'Plafond', 'Batang 4 m', 'btg', 32000, 'sup_2'],
    ['M-027', 'Sekrup Gypsum / Drilling', 'Plafond', 'Dus isi 500 pcs', 'dus', 42000, 'sup_2'],
    ['M-028', 'Compound & Textile Tape Gypsum', 'Plafond', 'Zak 20 kg + tape', 'kg', 9500, 'sup_2'],
    ['M-029', 'Lis Plafond Gypsum / PVC', 'Plafond', 'Profil 8 cm', 'm', 22000, 'sup_2'],
    ['M-030', 'Kusen Pintu Aluminium 4" / Kayu', 'Kusen & Pintu', 'Set lengkap terpasang', 'unit', 1250000, 'sup_3'],
    ['M-031', 'Kusen Jendela Aluminium / Kayu', 'Kusen & Pintu', 'Set jendela kelas', 'unit', 850000, 'sup_3'],
    ['M-032', 'Daun Pintu Panel Kayu / UPVC', 'Kusen & Pintu', '80x210 cm', 'unit', 950000, 'sup_3'],
    ['M-033', 'Daun Jendela Kaca Frame', 'Kusen & Pintu', '60x140 cm', 'unit', 480000, 'sup_3'],
    ['M-034', 'Kaca Bening 5 mm', 'Kusen & Pintu', 'Potongan terpasang', 'm²', 165000, 'sup_3'],
    ['M-035', 'Engsel Pintu/Jendela Stainless', 'Kusen & Pintu', 'Set 4 inch', 'set', 45000, 'sup_3'],
    ['M-036', 'Handle & Kunci Pintu Lengkap', 'Kusen & Pintu', 'Silinder kuningan', 'set', 165000, 'sup_3'],
    ['M-037', 'Plamir Tembok', 'Pengecatan', 'Galon 5 kg', 'kg', 16000, 'sup_3'],
    ['M-038', 'Cat Dasar Alkali Sealer', 'Pengecatan', 'Exterior/Interior', 'kg', 38000, 'sup_3'],
    ['M-039', 'Cat Dinding Interior/Exterior', 'Pengecatan', 'Emulsi tahan cuaca', 'kg', 42000, 'sup_3'],
    ['M-040', 'Cat Plafond Putih Matte', 'Pengecatan', 'Emulsi khusus plafond', 'kg', 34000, 'sup_3'],
    ['M-041', 'Cat Kayu & Besi Sintetik', 'Pengecatan', 'Gloss finish + thinner', 'kg', 68000, 'sup_3'],
    ['M-042', 'Closet Jongkok / Duduk Keramik', 'Sanitasi', 'SNI Keramik putih', 'unit', 420000, 'sup_4'],
    ['M-043', 'Wastafel Gantung + Aksesoris', 'Sanitasi', 'Lengkap sifon', 'unit', 550000, 'sup_4'],
    ['M-044', 'Kran Air Kuningan / Stainless', 'Sanitasi', '1/2 inch', 'unit', 55000, 'sup_4'],
    ['M-045', 'Pipa PVC AW 3/4" - 3"', 'Sanitasi', 'Batang 4 m', 'm', 28000, 'sup_4'],
    ['M-046', 'Floor Drain Stainless', 'Sanitasi', 'Anti kecoa 4"', 'unit', 48000, 'sup_4'],
    ['M-047', 'Kabel NYM 2x2.5 mm² SNI', 'Listrik', 'Tembaga murni', 'm', 14500, 'sup_4'],
    ['M-048', 'Lampu LED 18 Watt + Fitting', 'Listrik', 'Cool daylight', 'unit', 52000, 'sup_4'],
    ['M-049', 'Saklar & Stop Kontak Broco', 'Listrik', 'Inbow SNI', 'unit', 26000, 'sup_4'],
    ['M-050', 'MCB & Box Panel Listrik', 'Listrik', 'Box 4 group + MCB', 'unit', 195000, 'sup_4'],
    ['M-051', 'Paving Block K-250 Tebal 6 cm', 'Halaman', 'Bata press hidrolik', 'm²', 88000, 'sup_1'],
    ['M-052', 'Karung Puing & Angkut Limbah', 'Pembongkaran', 'Karung + sewa pickup', 'ls', 12000, 'sup_1'],
    ['M-053', 'Besi Hollow Tiang Selasar 5x5', 'Selasar', 'Galvanis 1.6 mm', 'm', 62000, 'sup_2'],
    ['M-054', 'Waterproofing Coating', 'Dinding', '2 komponen anti bocor', 'kg', 54000, 'sup_1'],
    ['M-055', 'Vinyl Lantai / Karpet Roll', 'Lantai', 'Tebal 2 mm', 'm²', 115000, 'sup_3'],
    ['M-056', 'Aluminium Foil / Insulasi Atap', 'Atap', 'Bubble foil 4 mm', 'm²', 32000, 'sup_2'],
  ];

  const materials: Material[] = rawMaterials.map(([code, name, category, spec, unit, defaultPrice, supplierId], idx) => ({
    id: `mat_${idx + 1}`,
    projectId,
    code,
    name,
    category,
    spec,
    unit,
    defaultPrice,
    supplierId,
    priceDate: now,
    notes: '',
    updatedAt: now,
  }));

  const materialPrices: MaterialPrice[] = materials.map((m) => ({
    id: `mp_${m.id}`,
    projectId,
    materialId: m.id,
    supplierId: m.supplierId,
    price: m.defaultPrice,
    priceDate: now,
    notes: 'Harga dasar proyek',
  }));

  const matIdByCode = new Map(materials.map((m) => [m.code, m.id]));

  type CoeffDef = { type: 'material' | 'labor'; code: string; coeff: number };
  const workDefs: Array<{
    id: string;
    catCode: string;
    code: string;
    name: string;
    unit: string;
    isDemolition: boolean;
    coeffs: CoeffDef[];
  }> = [
    // A. PERSIAPAN
    { id: 'w_A01', catCode: 'A', code: 'A.01', name: 'Pembersihan & Persiapan Lokasi Kerja', unit: 'm²', isDemolition: false, coeffs: [{ type: 'labor', code: 'L.01', coeff: 0.1 }, { type: 'labor', code: 'L.04', coeff: 0.02 }] },
    { id: 'w_A02', catCode: 'A', code: 'A.02', name: 'Pengukuran & Pemasangan Bouwplank', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-013', coeff: 0.15 }, { type: 'labor', code: 'L.02', coeff: 0.1 }, { type: 'labor', code: 'L.01', coeff: 0.1 }] },
    { id: 'w_A03', catCode: 'A', code: 'A.03', name: 'Mobilisasi, Demobilisasi & Pengamanan Area', unit: 'ls', isDemolition: false, coeffs: [{ type: 'material', code: 'M-052', coeff: 10 }, { type: 'labor', code: 'L.01', coeff: 4 }, { type: 'labor', code: 'L.04', coeff: 1 }] },

    // B. PEMBONGKARAN
    { id: 'w_B01', catCode: 'B', code: 'B.01', name: 'Bongkar Atap Lama & Penurunan Material', unit: 'm²', isDemolition: true, coeffs: [{ type: 'material', code: 'M-052', coeff: 0.35 }, { type: 'labor', code: 'L.01', coeff: 0.25 }, { type: 'labor', code: 'L.02', coeff: 0.1 }] },
    { id: 'w_B02', catCode: 'B', code: 'B.02', name: 'Bongkar Plafond & Rangka Lama', unit: 'm²', isDemolition: true, coeffs: [{ type: 'material', code: 'M-052', coeff: 0.3 }, { type: 'labor', code: 'L.01', coeff: 0.2 }, { type: 'labor', code: 'L.02', coeff: 0.08 }] },
    { id: 'w_B03', catCode: 'B', code: 'B.03', name: 'Bongkar Lantai Keramik / Rabat Lama', unit: 'm²', isDemolition: true, coeffs: [{ type: 'material', code: 'M-052', coeff: 0.45 }, { type: 'labor', code: 'L.01', coeff: 0.35 }, { type: 'labor', code: 'L.02', coeff: 0.05 }] },
    { id: 'w_B04', catCode: 'B', code: 'B.04', name: 'Bongkar Dinding / Plesteran Rusak', unit: 'm²', isDemolition: true, coeffs: [{ type: 'material', code: 'M-052', coeff: 0.5 }, { type: 'labor', code: 'L.01', coeff: 0.35 }, { type: 'labor', code: 'L.02', coeff: 0.1 }] },
    { id: 'w_B05', catCode: 'B', code: 'B.05', name: 'Bongkar Kusen Pintu / Jendela Lama', unit: 'unit', isDemolition: true, coeffs: [{ type: 'material', code: 'M-052', coeff: 1.5 }, { type: 'labor', code: 'L.01', coeff: 0.4 }, { type: 'labor', code: 'L.02', coeff: 0.3 }] },
    { id: 'w_B06', catCode: 'B', code: 'B.06', name: 'Bongkar Sanitasi & Instalasi Pipa Lama', unit: 'unit', isDemolition: true, coeffs: [{ type: 'material', code: 'M-052', coeff: 1.0 }, { type: 'labor', code: 'L.01', coeff: 0.35 }, { type: 'labor', code: 'L.05', coeff: 0.15 }] },
    { id: 'w_B07', catCode: 'B', code: 'B.07', name: 'Bongkar Instalasi Listrik Lama', unit: 'titik', isDemolition: true, coeffs: [{ type: 'labor', code: 'L.05', coeff: 0.15 }, { type: 'labor', code: 'L.01', coeff: 0.1 }] },
    { id: 'w_B08', catCode: 'B', code: 'B.08', name: 'Pengumpulan, Pengangkutan & Pembuangan Puing', unit: 'm²', isDemolition: true, coeffs: [{ type: 'material', code: 'M-052', coeff: 0.8 }, { type: 'labor', code: 'L.01', coeff: 0.25 }] },

    // C. TANAH
    { id: 'w_C01', catCode: 'C', code: 'C.01', name: 'Galian Tanah Pondasi', unit: 'm³', isDemolition: false, coeffs: [{ type: 'labor', code: 'L.01', coeff: 0.75 }, { type: 'labor', code: 'L.04', coeff: 0.025 }] },
    { id: 'w_C02', catCode: 'C', code: 'C.02', name: 'Urugan Tanah & Pemadatan', unit: 'm³', isDemolition: false, coeffs: [{ type: 'labor', code: 'L.01', coeff: 0.35 }, { type: 'labor', code: 'L.04', coeff: 0.02 }] },
    { id: 'w_C03', catCode: 'C', code: 'C.03', name: 'Urugan Pasir Bawah Lantai / Pondasi', unit: 'm³', isDemolition: false, coeffs: [{ type: 'material', code: 'M-004', coeff: 1.2 }, { type: 'labor', code: 'L.01', coeff: 0.3 }] },

    // D. PONDASI
    { id: 'w_D01', catCode: 'D', code: 'D.01', name: 'Pasangan Pondasi Batu Kali 1:4', unit: 'm³', isDemolition: false, coeffs: [{ type: 'material', code: 'M-005', coeff: 1.2 }, { type: 'material', code: 'M-001', coeff: 3.26 }, { type: 'material', code: 'M-002', coeff: 0.52 }, { type: 'labor', code: 'L.02', coeff: 0.75 }, { type: 'labor', code: 'L.01', coeff: 1.5 }] },
    { id: 'w_D02', catCode: 'D', code: 'D.02', name: 'Lantai Kerja Beton Tumbuk', unit: 'm³', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 4.6 }, { type: 'material', code: 'M-003', coeff: 0.52 }, { type: 'material', code: 'M-006', coeff: 0.87 }, { type: 'labor', code: 'L.02', coeff: 0.275 }, { type: 'labor', code: 'L.01', coeff: 1.2 }] },
    { id: 'w_D03', catCode: 'D', code: 'D.03', name: 'Sloof Beton Bertulang 15/20', unit: 'm³', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 6.7 }, { type: 'material', code: 'M-003', coeff: 0.54 }, { type: 'material', code: 'M-006', coeff: 0.81 }, { type: 'material', code: 'M-010', coeff: 14 }, { type: 'material', code: 'M-011', coeff: 10 }, { type: 'material', code: 'M-013', coeff: 2.5 }, { type: 'labor', code: 'L.02', coeff: 1.8 }, { type: 'labor', code: 'L.01', coeff: 3.5 }] },

    // E. STRUKTUR
    { id: 'w_E01', catCode: 'E', code: 'E.01', name: 'Kolom Praktis / Struktur Beton Bertulang', unit: 'm³', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 6.7 }, { type: 'material', code: 'M-003', coeff: 0.54 }, { type: 'material', code: 'M-006', coeff: 0.81 }, { type: 'material', code: 'M-010', coeff: 16 }, { type: 'material', code: 'M-011', coeff: 11 }, { type: 'material', code: 'M-013', coeff: 3 }, { type: 'labor', code: 'L.02', coeff: 2.0 }, { type: 'labor', code: 'L.01', coeff: 3.8 }] },
    { id: 'w_E02', catCode: 'E', code: 'E.02', name: 'Balok Beton Bertulang', unit: 'm³', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 6.7 }, { type: 'material', code: 'M-003', coeff: 0.54 }, { type: 'material', code: 'M-006', coeff: 0.81 }, { type: 'material', code: 'M-010', coeff: 15 }, { type: 'material', code: 'M-011', coeff: 10 }, { type: 'material', code: 'M-013', coeff: 3 }, { type: 'labor', code: 'L.02', coeff: 1.9 }, { type: 'labor', code: 'L.01', coeff: 3.6 }] },
    { id: 'w_E03', catCode: 'E', code: 'E.03', name: 'Ring Balok Beton Bertulang 12/15', unit: 'm³', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 6.5 }, { type: 'material', code: 'M-003', coeff: 0.54 }, { type: 'material', code: 'M-006', coeff: 0.8 }, { type: 'material', code: 'M-010', coeff: 13 }, { type: 'material', code: 'M-011', coeff: 9 }, { type: 'material', code: 'M-013', coeff: 2.5 }, { type: 'labor', code: 'L.02', coeff: 1.7 }, { type: 'labor', code: 'L.01', coeff: 3.2 }] },

    // F. DINDING
    { id: 'w_F01', catCode: 'F', code: 'F.01', name: 'Pasangan Dinding Bata Merah 1:4', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-007', coeff: 70 }, { type: 'material', code: 'M-001', coeff: 0.12 }, { type: 'material', code: 'M-002', coeff: 0.04 }, { type: 'labor', code: 'L.02', coeff: 0.1 }, { type: 'labor', code: 'L.01', coeff: 0.3 }] },
    { id: 'w_F02', catCode: 'F', code: 'F.02', name: 'Pasangan Dinding Bata Ringan Hebel', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-008', coeff: 8.3 }, { type: 'material', code: 'M-001', coeff: 0.08 }, { type: 'labor', code: 'L.02', coeff: 0.08 }, { type: 'labor', code: 'L.01', coeff: 0.16 }] },
    { id: 'w_F03', catCode: 'F', code: 'F.03', name: 'Pasangan Dinding Batako Press', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-009', coeff: 12.5 }, { type: 'material', code: 'M-001', coeff: 0.1 }, { type: 'material', code: 'M-002', coeff: 0.03 }, { type: 'labor', code: 'L.02', coeff: 0.09 }, { type: 'labor', code: 'L.01', coeff: 0.22 }] },
    { id: 'w_F04', catCode: 'F', code: 'F.04', name: 'Plesteran Dinding 1:4 Tebal 15 mm', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 0.125 }, { type: 'material', code: 'M-002', coeff: 0.024 }, { type: 'labor', code: 'L.02', coeff: 0.15 }, { type: 'labor', code: 'L.01', coeff: 0.3 }] },
    { id: 'w_F05', catCode: 'F', code: 'F.05', name: 'Acian Dinding Semen Halus', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 0.065 }, { type: 'labor', code: 'L.02', coeff: 0.1 }, { type: 'labor', code: 'L.01', coeff: 0.2 }] },
    { id: 'w_F06', catCode: 'F', code: 'F.06', name: 'Waterproofing Dinding / Kamar Mandi', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-054', coeff: 0.45 }, { type: 'labor', code: 'L.02', coeff: 0.08 }, { type: 'labor', code: 'L.01', coeff: 0.12 }] },

    // G. LANTAI
    { id: 'w_G01', catCode: 'G', code: 'G.01', name: 'Cor Rabat Lantai Beton', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 0.22 }, { type: 'material', code: 'M-003', coeff: 0.04 }, { type: 'material', code: 'M-006', coeff: 0.06 }, { type: 'labor', code: 'L.02', coeff: 0.08 }, { type: 'labor', code: 'L.01', coeff: 0.25 }] },
    { id: 'w_G02', catCode: 'G', code: 'G.02', name: 'Pasang Lantai Keramik 40x40 cm', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-014', coeff: 1.05 }, { type: 'material', code: 'M-001', coeff: 0.2 }, { type: 'material', code: 'M-002', coeff: 0.045 }, { type: 'material', code: 'M-016', coeff: 0.5 }, { type: 'labor', code: 'L.02', coeff: 0.35 }, { type: 'labor', code: 'L.01', coeff: 0.7 }] },
    { id: 'w_G03', catCode: 'G', code: 'G.03', name: 'Pasang Lantai Granit 60x60 cm', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-015', coeff: 1.05 }, { type: 'material', code: 'M-001', coeff: 0.22 }, { type: 'material', code: 'M-002', coeff: 0.045 }, { type: 'material', code: 'M-016', coeff: 0.5 }, { type: 'labor', code: 'L.02', coeff: 0.4 }, { type: 'labor', code: 'L.01', coeff: 0.7 }] },
    { id: 'w_G04', catCode: 'G', code: 'G.04', name: 'Pasang Lantai Vinyl', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-055', coeff: 1.05 }, { type: 'labor', code: 'L.02', coeff: 0.15 }, { type: 'labor', code: 'L.01', coeff: 0.15 }] },
    { id: 'w_G05', catCode: 'G', code: 'G.05', name: 'Pasang Plin Keramik 10x40 cm', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-014', coeff: 0.28 }, { type: 'material', code: 'M-001', coeff: 0.03 }, { type: 'material', code: 'M-016', coeff: 0.1 }, { type: 'labor', code: 'L.02', coeff: 0.09 }, { type: 'labor', code: 'L.01', coeff: 0.09 }] },

    // H. ATAP
    { id: 'w_H01', catCode: 'H', code: 'H.01', name: 'Pasang Rangka Atap Baja Ringan C75', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-017', coeff: 1.05 }, { type: 'material', code: 'M-027', coeff: 0.08 }, { type: 'labor', code: 'L.02', coeff: 0.22 }, { type: 'labor', code: 'L.01', coeff: 0.22 }] },
    { id: 'w_H03', catCode: 'H', code: 'H.03', name: 'Pasang Penutup Atap Genteng Metal Berpasir', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-018', coeff: 1.05 }, { type: 'material', code: 'M-027', coeff: 0.04 }, { type: 'labor', code: 'L.02', coeff: 0.12 }, { type: 'labor', code: 'L.01', coeff: 0.2 }] },
    { id: 'w_H04', catCode: 'H', code: 'H.04', name: 'Pasang Penutup Atap Spandek Galvalum', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-019', coeff: 1.05 }, { type: 'material', code: 'M-027', coeff: 0.04 }, { type: 'labor', code: 'L.02', coeff: 0.1 }, { type: 'labor', code: 'L.01', coeff: 0.15 }] },
    { id: 'w_H06', catCode: 'H', code: 'H.06', name: 'Pasang Nok / Bubungan Atap', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-020', coeff: 1.05 }, { type: 'material', code: 'M-027', coeff: 0.02 }, { type: 'labor', code: 'L.02', coeff: 0.1 }, { type: 'labor', code: 'L.01', coeff: 0.15 }] },
    { id: 'w_H07', catCode: 'H', code: 'H.07', name: 'Pasang Talang Galvalum', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-021', coeff: 1.05 }, { type: 'labor', code: 'L.02', coeff: 0.12 }, { type: 'labor', code: 'L.01', coeff: 0.12 }] },
    { id: 'w_H08', catCode: 'H', code: 'H.08', name: 'Pasang Lisplank GRC Lebar 20 cm', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-022', coeff: 1.05 }, { type: 'material', code: 'M-027', coeff: 0.02 }, { type: 'labor', code: 'L.02', coeff: 0.1 }, { type: 'labor', code: 'L.01', coeff: 0.1 }] },
    { id: 'w_H09', catCode: 'H', code: 'H.09', name: 'Pasang Insulasi Atap Aluminium Foil', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-056', coeff: 1.05 }, { type: 'labor', code: 'L.01', coeff: 0.08 }] },

    // I. PLAFOND
    { id: 'w_I01', catCode: 'I', code: 'I.01', name: 'Pemasangan Plafond Gypsum 9 mm + Rangka Hollow', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-023', coeff: 0.364 }, { type: 'material', code: 'M-026', coeff: 0.75 }, { type: 'material', code: 'M-027', coeff: 0.05 }, { type: 'material', code: 'M-028', coeff: 0.45 }, { type: 'material', code: 'M-029', coeff: 0.35 }, { type: 'labor', code: 'L.02', coeff: 0.25 }, { type: 'labor', code: 'L.01', coeff: 0.25 }] },
    { id: 'w_I02', catCode: 'I', code: 'I.02', name: 'Pemasangan Plafond GRC 4 mm + Rangka Hollow', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-024', coeff: 0.364 }, { type: 'material', code: 'M-026', coeff: 0.75 }, { type: 'material', code: 'M-027', coeff: 0.05 }, { type: 'material', code: 'M-028', coeff: 0.35 }, { type: 'labor', code: 'L.02', coeff: 0.25 }, { type: 'labor', code: 'L.01', coeff: 0.25 }] },
    { id: 'w_I03', catCode: 'I', code: 'I.03', name: 'Pemasangan Plafond PVC + Rangka Hollow', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-025', coeff: 1.05 }, { type: 'material', code: 'M-026', coeff: 0.65 }, { type: 'material', code: 'M-027', coeff: 0.04 }, { type: 'labor', code: 'L.02', coeff: 0.2 }, { type: 'labor', code: 'L.01', coeff: 0.2 }] },
    { id: 'w_I04', catCode: 'I', code: 'I.04', name: 'Pemasangan Rangka Plafond Hollow Galvalum', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-026', coeff: 0.8 }, { type: 'material', code: 'M-027', coeff: 0.03 }, { type: 'labor', code: 'L.02', coeff: 0.15 }, { type: 'labor', code: 'L.01', coeff: 0.15 }] },
    { id: 'w_I06', catCode: 'I', code: 'I.06', name: 'Pemasangan Lis Plafond Profil', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-029', coeff: 1.05 }, { type: 'material', code: 'M-028', coeff: 0.15 }, { type: 'labor', code: 'L.02', coeff: 0.06 }, { type: 'labor', code: 'L.01', coeff: 0.06 }] },

    // J. KUSEN
    { id: 'w_J01', catCode: 'J', code: 'J.01', name: 'Pengadaan & Pemasangan Kusen Pintu Lengkap', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-030', coeff: 1 }, { type: 'material', code: 'M-001', coeff: 0.2 }, { type: 'material', code: 'M-035', coeff: 1 }, { type: 'material', code: 'M-036', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 1.0 }, { type: 'labor', code: 'L.01', coeff: 0.5 }] },
    { id: 'w_J02', catCode: 'J', code: 'J.02', name: 'Pengadaan & Pemasangan Kusen Jendela Kaca', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-031', coeff: 1 }, { type: 'material', code: 'M-034', coeff: 0.8 }, { type: 'material', code: 'M-035', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.75 }, { type: 'labor', code: 'L.01', coeff: 0.4 }] },
    { id: 'w_J04', catCode: 'J', code: 'J.04', name: 'Pemasangan Daun Pintu Panel', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-032', coeff: 1 }, { type: 'material', code: 'M-035', coeff: 1 }, { type: 'material', code: 'M-036', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.6 }, { type: 'labor', code: 'L.01', coeff: 0.3 }] },
    { id: 'w_J05', catCode: 'J', code: 'J.05', name: 'Pemasangan Daun Jendela Kaca', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-033', coeff: 1 }, { type: 'material', code: 'M-035', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.4 }, { type: 'labor', code: 'L.01', coeff: 0.2 }] },
    { id: 'w_J06', catCode: 'J', code: 'J.06', name: 'Pemasangan Kaca Bening 5 mm', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-034', coeff: 1.05 }, { type: 'labor', code: 'L.02', coeff: 0.15 }, { type: 'labor', code: 'L.01', coeff: 0.1 }] },
    { id: 'w_J07', catCode: 'J', code: 'J.07', name: 'Pemasangan Engsel Pintu / Jendela', unit: 'set', isDemolition: false, coeffs: [{ type: 'material', code: 'M-035', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.15 }] },
    { id: 'w_J08', catCode: 'J', code: 'J.08', name: 'Pemasangan Handle Pintu / Jendela', unit: 'set', isDemolition: false, coeffs: [{ type: 'material', code: 'M-036', coeff: 0.6 }, { type: 'labor', code: 'L.02', coeff: 0.15 }] },
    { id: 'w_J09', catCode: 'J', code: 'J.09', name: 'Pemasangan Kunci Tanam Pintu', unit: 'set', isDemolition: false, coeffs: [{ type: 'material', code: 'M-036', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.2 }] },

    // K. PENGECATAN
    { id: 'w_K01', catCode: 'K', code: 'K.01', name: 'Plamir & Cat Dasar Tembok', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-037', coeff: 0.12 }, { type: 'material', code: 'M-038', coeff: 0.1 }, { type: 'labor', code: 'L.02', coeff: 0.06 }, { type: 'labor', code: 'L.01', coeff: 0.04 }] },
    { id: 'w_K03', catCode: 'K', code: 'K.03', name: 'Pengecatan Dinding Tembok 2 Lapis', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-037', coeff: 0.1 }, { type: 'material', code: 'M-038', coeff: 0.1 }, { type: 'material', code: 'M-039', coeff: 0.26 }, { type: 'labor', code: 'L.02', coeff: 0.08 }, { type: 'labor', code: 'L.01', coeff: 0.06 }] },
    { id: 'w_K04', catCode: 'K', code: 'K.04', name: 'Pengecatan Plafond Putih', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-040', coeff: 0.26 }, { type: 'labor', code: 'L.02', coeff: 0.09 }, { type: 'labor', code: 'L.01', coeff: 0.06 }] },
    { id: 'w_K05', catCode: 'K', code: 'K.05', name: 'Pengecatan Kusen Kayu / Besi', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-041', coeff: 0.28 }, { type: 'labor', code: 'L.02', coeff: 0.12 }, { type: 'labor', code: 'L.01', coeff: 0.08 }] },

    // L. SANITASI
    { id: 'w_L01', catCode: 'L', code: 'L.01', name: 'Pemasangan Closet Keramik', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-042', coeff: 1 }, { type: 'material', code: 'M-001', coeff: 0.3 }, { type: 'material', code: 'M-002', coeff: 0.05 }, { type: 'labor', code: 'L.02', coeff: 0.8 }, { type: 'labor', code: 'L.01', coeff: 0.8 }] },
    { id: 'w_L02', catCode: 'L', code: 'L.02', name: 'Pemasangan Wastafel Keramik', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-043', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.6 }, { type: 'labor', code: 'L.01', coeff: 0.4 }] },
    { id: 'w_L03', catCode: 'L', code: 'L.03', name: 'Pemasangan Kran Air', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-044', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.1 }] },
    { id: 'w_L04', catCode: 'L', code: 'L.04', name: 'Pemasangan Pipa Air Bersih / Kotor PVC', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-045', coeff: 1.05 }, { type: 'labor', code: 'L.02', coeff: 0.08 }, { type: 'labor', code: 'L.01', coeff: 0.08 }] },
    { id: 'w_L05', catCode: 'L', code: 'L.05', name: 'Pemasangan Floor Drain Stainless', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-046', coeff: 1 }, { type: 'labor', code: 'L.02', coeff: 0.1 }] },
    { id: 'w_L06', catCode: 'L', code: 'L.06', name: 'Pembuatan Septic Tank & Resapan', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-007', coeff: 650 }, { type: 'material', code: 'M-001', coeff: 10 }, { type: 'material', code: 'M-002', coeff: 1.5 }, { type: 'material', code: 'M-045', coeff: 12 }, { type: 'labor', code: 'L.02', coeff: 4 }, { type: 'labor', code: 'L.01', coeff: 8 }] },

    // M. LISTRIK
    { id: 'w_M01', catCode: 'M', code: 'M.01', name: 'Instalasi Kabel Listrik NYM + Conduit', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-047', coeff: 1.05 }, { type: 'labor', code: 'L.05', coeff: 0.05 }, { type: 'labor', code: 'L.01', coeff: 0.03 }] },
    { id: 'w_M03', catCode: 'M', code: 'M.03', name: 'Pemasangan Titik Lampu LED 18W', unit: 'titik', isDemolition: false, coeffs: [{ type: 'material', code: 'M-048', coeff: 1 }, { type: 'material', code: 'M-047', coeff: 8 }, { type: 'labor', code: 'L.05', coeff: 0.25 }] },
    { id: 'w_M04', catCode: 'M', code: 'M.04', name: 'Pemasangan Saklar Tunggal/Ganda', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-049', coeff: 1 }, { type: 'labor', code: 'L.05', coeff: 0.15 }] },
    { id: 'w_M05', catCode: 'M', code: 'M.05', name: 'Pemasangan Stop Kontak', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-049', coeff: 1 }, { type: 'material', code: 'M-047', coeff: 4 }, { type: 'labor', code: 'L.05', coeff: 0.2 }] },
    { id: 'w_M06', catCode: 'M', code: 'M.06', name: 'Pemasangan MCB Pengaman', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-050', coeff: 0.5 }, { type: 'labor', code: 'L.05', coeff: 0.2 }] },
    { id: 'w_M07', catCode: 'M', code: 'M.07', name: 'Pemasangan Box Panel Listrik Lengkap', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-050', coeff: 1 }, { type: 'labor', code: 'L.05', coeff: 0.5 }] },

    // N. SELASAR
    { id: 'w_N01', catCode: 'N', code: 'N.01', name: 'Atap & Rangka Kanopi Selasar', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-017', coeff: 0.9 }, { type: 'material', code: 'M-019', coeff: 1.05 }, { type: 'labor', code: 'L.02', coeff: 0.2 }, { type: 'labor', code: 'L.01', coeff: 0.2 }] },
    { id: 'w_N03', catCode: 'N', code: 'N.03', name: 'Pemasangan Tiang Selasar Besi Hollow', unit: 'unit', isDemolition: false, coeffs: [{ type: 'material', code: 'M-053', coeff: 3.5 }, { type: 'material', code: 'M-001', coeff: 0.3 }, { type: 'labor', code: 'L.02', coeff: 0.4 }, { type: 'labor', code: 'L.01', coeff: 0.4 }] },
    { id: 'w_N04', catCode: 'N', code: 'N.04', name: 'Lantai Keramik Selasar Anti Slip', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-014', coeff: 1.05 }, { type: 'material', code: 'M-001', coeff: 0.2 }, { type: 'material', code: 'M-002', coeff: 0.04 }, { type: 'labor', code: 'L.02', coeff: 0.32 }, { type: 'labor', code: 'L.01', coeff: 0.6 }] },
    { id: 'w_N05', catCode: 'N', code: 'N.05', name: 'Plafond Selasar GRC / PVC', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-024', coeff: 0.364 }, { type: 'material', code: 'M-026', coeff: 0.7 }, { type: 'labor', code: 'L.02', coeff: 0.22 }, { type: 'labor', code: 'L.01', coeff: 0.22 }] },
    { id: 'w_N06', catCode: 'N', code: 'N.06', name: 'Pengecatan Selasar & Tiang', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-039', coeff: 0.24 }, { type: 'material', code: 'M-041', coeff: 0.1 }, { type: 'labor', code: 'L.02', coeff: 0.08 }, { type: 'labor', code: 'L.01', coeff: 0.06 }] },
    { id: 'w_N07', catCode: 'N', code: 'N.07', name: 'Talang Air Hujan Selasar', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-021', coeff: 1.05 }, { type: 'labor', code: 'L.02', coeff: 0.12 }, { type: 'labor', code: 'L.01', coeff: 0.12 }] },

    // O. HALAMAN
    { id: 'w_O01', catCode: 'O', code: 'O.01', name: 'Pemasangan Paving Block Halaman', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-051', coeff: 1.03 }, { type: 'material', code: 'M-004', coeff: 0.06 }, { type: 'labor', code: 'L.02', coeff: 0.15 }, { type: 'labor', code: 'L.01', coeff: 0.3 }] },
    { id: 'w_O02', catCode: 'O', code: 'O.02', name: 'Pengecoran Beton Halaman / Lapangan', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-001', coeff: 0.35 }, { type: 'material', code: 'M-003', coeff: 0.05 }, { type: 'material', code: 'M-006', coeff: 0.08 }, { type: 'labor', code: 'L.02', coeff: 0.1 }, { type: 'labor', code: 'L.01', coeff: 0.3 }] },
    { id: 'w_O03', catCode: 'O', code: 'O.03', name: 'Saluran Drainase Terbuka / Pasangan Bata', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-007', coeff: 45 }, { type: 'material', code: 'M-001', coeff: 0.15 }, { type: 'material', code: 'M-002', coeff: 0.04 }, { type: 'labor', code: 'L.02', coeff: 0.2 }, { type: 'labor', code: 'L.01', coeff: 0.4 }] },
    { id: 'w_O04', catCode: 'O', code: 'O.04', name: 'Pembangunan / Perbaikan Pagar Madrasah', unit: 'm', isDemolition: false, coeffs: [{ type: 'material', code: 'M-007', coeff: 95 }, { type: 'material', code: 'M-001', coeff: 0.35 }, { type: 'material', code: 'M-002', coeff: 0.08 }, { type: 'material', code: 'M-039', coeff: 0.4 }, { type: 'labor', code: 'L.02', coeff: 0.35 }, { type: 'labor', code: 'L.01', coeff: 0.65 }] },
    { id: 'w_O06', catCode: 'O', code: 'O.06', name: 'Penataan Taman & Penghijauan Madrasah', unit: 'm²', isDemolition: false, coeffs: [{ type: 'material', code: 'M-004', coeff: 0.08 }, { type: 'labor', code: 'L.01', coeff: 0.25 }] },
  ];

  const catIdByCode = new Map(workCategories.map((c) => [c.code, c.id]));
  const labIdByCode = new Map(laborTypes.map((l) => [l.code, l.id]));

  const workItems: WorkItem[] = workDefs.map((w) => ({
    id: w.id,
    projectId,
    categoryId: catIdByCode.get(w.catCode) || 'cat_P',
    categoryCode: w.catCode,
    code: w.code,
    name: w.name,
    unit: w.unit,
    isDemolition: w.isDemolition,
    isCustom: false,
    notes: '',
    updatedAt: now,
  }));

  const workCoefficients: WorkCoefficient[] = [];
  workDefs.forEach((w) => {
    w.coeffs.forEach((c, idx) => {
      const resourceId =
        c.type === 'material' ? matIdByCode.get(c.code) : labIdByCode.get(c.code);
      if (resourceId) {
        workCoefficients.push({
          id: `wc_${w.id}_${idx + 1}`,
          projectId,
          workItemId: w.id,
          resourceType: c.type,
          resourceId,
          coefficient: c.coeff,
        });
      }
    });
  });

  return {
    workCategories,
    suppliers,
    laborTypes,
    materials,
    materialPrices,
    workItems,
    workCoefficients,
  };
}
