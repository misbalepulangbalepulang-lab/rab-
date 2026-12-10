export type UserRole = 'ADMIN' | 'PENGELOLA' | 'PELAKSANA' | 'VIEWER';

export type ProjectMode = 'NEW' | 'REHAB' | 'REVITALIZATION';

export type DamageCondition =
  | 'Baik'
  | 'Rusak ringan'
  | 'Rusak sedang'
  | 'Rusak berat'
  | 'Harus diganti'
  | 'Tidak ada'
  | 'Ditambah baru';

export type ComponentGroup =
  | 'STRUKTUR'
  | 'DINDING'
  | 'LANTAI'
  | 'ATAP'
  | 'PLAFOND'
  | 'KUSEN'
  | 'SANITASI'
  | 'LISTRIK'
  | 'SELASAR'
  | 'HALAMAN';

export type FacilityType =
  | 'Gedung'
  | 'Ruang kelas'
  | 'Ruang guru'
  | 'Ruang kepala'
  | 'Perpustakaan'
  | 'UKS'
  | 'Kantor'
  | 'Toilet'
  | 'Gudang'
  | 'Selasar'
  | 'Atap'
  | 'Halaman'
  | 'Pagar'
  | 'Drainase'
  | 'Fasilitas lainnya';

export type PhotoStage = 'sebelum' | 'detail' | 'proses' | 'selesai';

export type SpjStatus = 'belum_lengkap' | 'sebagian' | 'lengkap';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  updatedAt: string;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  mode: ProjectMode;
  projectType: string;
  location: string;
  village: string;
  district: string;
  regency: string;
  province: string;
  schoolName: string;
  nsm: string;
  npsn: string;
  foundation: string;
  ownerName: string;
  picName: string;
  headmaster: string;
  contractor: string;
  consultant: string;
  fiscalYear: string;
  fundingSource: string;
  budgetValue: number;
  startDate: string;
  targetEndDate: string;
  workerCount: number;
  notes: string;
  logoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Building {
  id: string;
  projectId: string;
  name: string;
  code: string;
  floors: number;
  yearBuilt: string;
  notes: string;
  updatedAt: string;
}

export interface Room {
  id: string;
  projectId: string;
  buildingId: string;
  name: string;
  facilityType: FacilityType;
  length: number;
  width: number;
  height: number;
  area: number;
  volume: number;
  generalCondition: string;
  yearBuilt: string;
  notes: string;
  updatedAt: string;
}

export interface ExistingCondition {
  id: string;
  projectId: string;
  buildingId: string;
  roomId: string;
  summary: string;
  conditionRating: string;
  inspectionDate: string;
  inspector: string;
  notes: string;
  updatedAt: string;
}

export interface DamageAssessment {
  id: string;
  projectId: string;
  roomId: string;
  conditionId: string;
  componentGroup: ComponentGroup;
  componentName: string;
  conditionStatus: DamageCondition;
  damagePercent: number;
  existingQty: number;
  rehabQty: number;
  newQty: number;
  unit: string;
  manualOverride: boolean;
  generateDemolition: boolean;
  workMode: 'REHAB' | 'NEW';
  notes: string;
  updatedAt: string;
}

export interface PhotoRecord {
  id: string;
  projectId: string;
  roomId: string;
  assessmentId: string;
  stage: PhotoStage;
  docNumber: string;
  title: string;
  photoDate: string;
  location: string;
  notes: string;
  imageUrl: string;
  updatedAt: string;
}

export interface WorkCategory {
  id: string;
  projectId: string;
  code: string;
  name: string;
  sortOrder: number;
}

export interface WorkItem {
  id: string;
  projectId: string;
  categoryId: string;
  categoryCode: string;
  code: string;
  name: string;
  unit: string;
  isDemolition: boolean;
  isCustom: boolean;
  notes: string;
  updatedAt: string;
}

export interface WorkCoefficient {
  id: string;
  projectId: string;
  workItemId: string;
  resourceType: 'material' | 'labor';
  resourceId: string;
  coefficient: number;
}

export interface Material {
  id: string;
  projectId: string;
  code: string;
  name: string;
  category: string;
  spec: string;
  unit: string;
  defaultPrice: number;
  supplierId: string;
  priceDate: string;
  notes: string;
  updatedAt: string;
}

export interface MaterialPrice {
  id: string;
  projectId: string;
  materialId: string;
  supplierId: string;
  price: number;
  priceDate: string;
  notes: string;
}

export interface LaborType {
  id: string;
  projectId: string;
  code: string;
  name: string;
  unit: string;
  dailyRate: number;
}

export interface Supplier {
  id: string;
  projectId: string;
  name: string;
  address: string;
  phone: string;
  category: string;
  notes: string;
}

export interface RabItem {
  id: string;
  projectId: string;
  buildingId: string;
  roomId: string;
  assessmentId: string;
  workItemId: string;
  categoryCode: string;
  code: string;
  name: string;
  workType: 'REHAB' | 'NEW';
  isDemolition: boolean;
  volume: number;
  unit: string;
  materialUnitCost: number;
  laborUnitCost: number;
  unitPrice: number;
  totalPrice: number;
  manualVolume: boolean;
  notes: string;
  updatedAt: string;
}

export interface WeeklyPlan {
  id: string;
  projectId: string;
  weekNumber: number;
  startDate: string;
  endDate: string;
  rabItemId: string;
  plannedVolume: number;
  notes: string;
}

export interface MaterialRequirement {
  id: string;
  projectId: string;
  materialId: string;
  weekNumber: number;
  requiredQty: number;
  purchasedQty: number;
  usedQty: number;
  priority: 'Tinggi' | 'Sedang' | 'Rendah';
  supplierId: string;
}

export interface Purchase {
  id: string;
  projectId: string;
  date: string;
  invoiceNumber: string;
  supplierId: string;
  paymentMethod: string;
  totalAmount: number;
  proofRef: string;
  photoUrl: string;
  notes: string;
  updatedAt: string;
}

export interface PurchaseItem {
  id: string;
  projectId: string;
  purchaseId: string;
  materialId: string;
  qty: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
}

export interface Invoice {
  id: string;
  projectId: string;
  invoiceNumber: string;
  date: string;
  storeName: string;
  storeAddress: string;
  buyerName: string;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  grandTotal: number;
  status: 'Draft' | 'Belum Direkap' | 'Sudah Direkap';
  supplierRep: string;
  receiverRep: string;
  notes: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  projectId: string;
  invoiceId: string;
  materialId: string;
  materialName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
}

export interface MaterialUsage {
  id: string;
  projectId: string;
  date: string;
  materialId: string;
  roomId: string;
  qty: number;
  notes: string;
}

export interface ProgressRecord {
  id: string;
  projectId: string;
  rabItemId: string;
  date: string;
  targetVolume: number;
  actualVolume: number;
  percentage: number;
  photoRef: string;
  notes: string;
}

export interface Expense {
  id: string;
  projectId: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  paymentMethod: string;
  invoiceNumber: string;
  rabItemId: string;
  notes: string;
}

export interface Receipt {
  id: string;
  projectId: string;
  receiptNumber: string;
  date: string;
  receivedFrom: string;
  amount: number;
  amountInWords: string;
  purpose: string;
  receiverName: string;
  payerName: string;
  notes: string;
}

export interface SpjDocument {
  id: string;
  projectId: string;
  docType: string;
  title: string;
  docNumber: string;
  status: SpjStatus;
  notes: string;
  updatedAt: string;
}

export interface ProjectReport {
  id: string;
  projectId: string;
  reportType: string;
  title: string;
  generatedAt: string;
  createdBy: string;
  notes: string;
}

export interface AuditLog {
  id: string;
  projectId: string;
  userId: string;
  userEmail: string;
  entityType: string;
  entityId: string;
  action: string;
  beforeSummary: string;
  afterSummary: string;
  timestamp: string;
}

export interface ProjectMember {
  uid: string;
  email: string;
  role: UserRole;
  addedAt: string;
}

export interface ProjectWorkspace {
  project: Project;
  buildings: Building[];
  rooms: Room[];
  existingConditions: ExistingCondition[];
  damageAssessments: DamageAssessment[];
  photos: PhotoRecord[];
  workCategories: WorkCategory[];
  workItems: WorkItem[];
  workCoefficients: WorkCoefficient[];
  materials: Material[];
  materialPrices: MaterialPrice[];
  laborTypes: LaborType[];
  suppliers: Supplier[];
  rabItems: RabItem[];
  weeklyPlans: WeeklyPlan[];
  materialRequirements: MaterialRequirement[];
  purchases: Purchase[];
  purchaseItems: PurchaseItem[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  materialUsages: MaterialUsage[];
  progressRecords: ProgressRecord[];
  expenses: Expense[];
  receipts: Receipt[];
  spjDocuments: SpjDocument[];
  projectReports: ProjectReport[];
  auditLogs: AuditLog[];
  members: ProjectMember[];
}
