import type {
  DamageAssessment,
  MaterialRequirement,
  ProjectWorkspace,
  RabItem,
  WorkItem,
} from '../types.ts';
import { findComponentMapping } from './catalog.ts';
import { round2, todayIso } from './terbilang.ts';

export interface WorkUnitPriceBreakdown {
  workItemId: string;
  materialUnitCost: number;
  laborUnitCost: number;
  unitPrice: number;
  materials: Array<{
    materialId: string;
    code: string;
    name: string;
    unit: string;
    coefficient: number;
    price: number;
    subtotal: number;
  }>;
  labors: Array<{
    laborId: string;
    code: string;
    name: string;
    unit: string;
    coefficient: number;
    dailyRate: number;
    subtotal: number;
  }>;
}

export interface MaterialStockSummary {
  materialId: string;
  code: string;
  name: string;
  category: string;
  spec: string;
  unit: string;
  unitPrice: number;
  supplierId: string;
  supplierName: string;
  requiredQty: number;
  purchasedQty: number;
  usedQty: number;
  remainingStock: number;
  shortageQty: number;
  estimatedTotalCost: number;
  priority: 'Tinggi' | 'Sedang' | 'Rendah';
}

export interface WeeklyBreakdown {
  weekNumber: number;
  startDate: string;
  endDate: string;
  totalCost: number;
  materialCost: number;
  laborCost: number;
  items: Array<{
    planId: string;
    rabItemId: string;
    code: string;
    name: string;
    unit: string;
    plannedVolume: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  materials: Array<{
    materialId: string;
    name: string;
    unit: string;
    qty: number;
    unitPrice: number;
    totalPrice: number;
    supplierId: string;
  }>;
  labors: Array<{
    laborId: string;
    name: string;
    oh: number;
    dailyRate: number;
    totalPrice: number;
  }>;
}

export interface DashboardMetrics {
  totalRab: number;
  totalMaterialRab: number;
  totalLaborRab: number;
  totalRehabRab: number;
  totalNewRab: number;
  totalPurchases: number;
  totalDirectExpenses: number;
  totalRealization: number;
  remainingBudget: number;
  budgetStatus: 'UNDER BUDGET' | 'ON BUDGET' | 'OVER BUDGET';
  overallProgressPct: number;
  totalWorkCount: number;
  completedWorkCount: number;
  unrecappedInvoicesCount: number;
  incompleteSpjCount: number;
  currentWeekMaterialCount: number;
  categoryBreakdown: Array<{ code: string; name: string; total: number; material: number; labor: number }>;
  weeklySpending: Array<{ week: string; planned: number; actual: number }>;
  conditionDistribution: Array<{ label: string; count: number }>;
}

export function getMaterialPriceMap(ws: ProjectWorkspace): Map<string, number> {
  const map = new Map<string, number>();
  for (const m of ws.materials) {
    map.set(m.id, m.defaultPrice);
  }
  for (const p of ws.materialPrices) {
    map.set(p.materialId, p.price);
  }
  return map;
}

export function computeWorkUnitPrice(
  ws: ProjectWorkspace,
  workItemId: string,
  priceMap?: Map<string, number>,
): WorkUnitPriceBreakdown {
  const prices = priceMap ?? getMaterialPriceMap(ws);
  const coeffs = ws.workCoefficients.filter((c) => c.workItemId === workItemId);
  const matMap = new Map(ws.materials.map((m) => [m.id, m]));
  const labMap = new Map(ws.laborTypes.map((l) => [l.id, l]));

  const materials: WorkUnitPriceBreakdown['materials'] = [];
  const labors: WorkUnitPriceBreakdown['labors'] = [];
  let materialUnitCost = 0;
  let laborUnitCost = 0;

  for (const c of coeffs) {
    if (c.resourceType === 'material') {
      const m = matMap.get(c.resourceId);
      if (m) {
        const price = prices.get(m.id) ?? m.defaultPrice;
        const subtotal = round2(c.coefficient * price);
        materialUnitCost += subtotal;
        materials.push({
          materialId: m.id,
          code: m.code,
          name: m.name,
          unit: m.unit,
          coefficient: c.coefficient,
          price,
          subtotal,
        });
      }
    } else {
      const l = labMap.get(c.resourceId);
      if (l) {
        const subtotal = round2(c.coefficient * l.dailyRate);
        laborUnitCost += subtotal;
        labors.push({
          laborId: l.id,
          code: l.code,
          name: l.name,
          unit: l.unit,
          coefficient: c.coefficient,
          dailyRate: l.dailyRate,
          subtotal,
        });
      }
    }
  }

  materialUnitCost = Math.round(materialUnitCost);
  laborUnitCost = Math.round(laborUnitCost);

  return {
    workItemId,
    materialUnitCost,
    laborUnitCost,
    unitPrice: materialUnitCost + laborUnitCost,
    materials,
    labors,
  };
}

/**
 * Core cascade:
 * 1. Recomputes Room area & volume from length, width, height
 * 2. Recomputes DamageAssessment rehabQty = existingQty * (damagePercent / 100) unless manualOverride
 * 3. Synchronizes auto-generated RAB items (both Demolition and New Installation) from DamageAssessments
 * 4. Recalculates all RAB items' unit prices & totals from current AHSP coefficients, material prices & labor rates
 * 5. Recalculates aggregated MaterialRequirements
 */
export function recalculateWorkspace(input: ProjectWorkspace): ProjectWorkspace {
  const now = todayIso();
  const priceMap = getMaterialPriceMap(input);

  // 1. Rooms area & volume
  const rooms = input.rooms.map((r) => ({
    ...r,
    area: round2(Math.max(0, r.length) * Math.max(0, r.width)),
    volume: round2(Math.max(0, r.length) * Math.max(0, r.width) * Math.max(0, r.height)),
  }));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  // 2. Damage assessments rehabQty
  const damageAssessments: DamageAssessment[] = input.damageAssessments.map((da) => {
    const pct = Math.max(0, Math.min(100, da.damagePercent));
    const existing = Math.max(0, da.existingQty);
    const rehabQty = da.manualOverride ? Math.max(0, da.rehabQty) : round2((existing * pct) / 100);
    return {
      ...da,
      damagePercent: pct,
      existingQty: existing,
      rehabQty,
      newQty: Math.max(0, da.newQty),
    };
  });

  // Lookup helpers for work items
  const workByCode = new Map<string, WorkItem>(input.workItems.map((w) => [w.code, w]));
  const workById = new Map<string, WorkItem>(input.workItems.map((w) => [w.id, w]));
  const existingRabById = new Map<string, RabItem>(input.rabItems.map((r) => [r.id, r]));

  // Preserve custom/standalone RAB items (assessmentId === '' or manual standalone)
  const customRabItems = input.rabItems.filter((r) => !r.assessmentId);

  const generatedRabItems: RabItem[] = [];
  for (const da of damageAssessments) {
    const room = roomMap.get(da.roomId);
    if (!room) continue;
    const mapping = findComponentMapping(da.componentGroup, da.componentName);
    if (!mapping) continue;

    // Rehabilitation work
    if (da.rehabQty > 0 && da.conditionStatus !== 'Baik' && da.conditionStatus !== 'Tidak ada') {
      // Optional automatic demolition item
      if (da.generateDemolition && mapping.demolitionCode) {
        const demoWork = workByCode.get(mapping.demolitionCode);
        if (demoWork) {
          const demoId = `rab_demo_${da.id}`;
          const prev = existingRabById.get(demoId);
          const volume = prev?.manualVolume ? prev.volume : da.rehabQty;
          const bd = computeWorkUnitPrice(input, demoWork.id, priceMap);
          generatedRabItems.push({
            id: demoId,
            projectId: input.project.id,
            buildingId: room.buildingId,
            roomId: room.id,
            assessmentId: da.id,
            workItemId: demoWork.id,
            categoryCode: demoWork.categoryCode,
            code: demoWork.code,
            name: `${demoWork.name} — ${da.componentName} (${room.name})`,
            workType: 'REHAB',
            isDemolition: true,
            volume,
            unit: demoWork.unit,
            materialUnitCost: bd.materialUnitCost,
            laborUnitCost: bd.laborUnitCost,
            unitPrice: bd.unitPrice,
            totalPrice: Math.round(volume * bd.unitPrice),
            manualVolume: prev?.manualVolume ?? false,
            notes: `Otomatis dari kerusakan ${da.componentName} ${da.damagePercent}%`,
            updatedAt: now,
          });
        }
      }

      // Replacement / Repair installation work
      const installWork = workByCode.get(mapping.installCode);
      if (installWork) {
        const instId = `rab_rehab_${da.id}`;
        const prev = existingRabById.get(instId);
        const volume = prev?.manualVolume ? prev.volume : da.rehabQty;
        const bd = computeWorkUnitPrice(input, installWork.id, priceMap);
        generatedRabItems.push({
          id: instId,
          projectId: input.project.id,
          buildingId: room.buildingId,
          roomId: room.id,
          assessmentId: da.id,
          workItemId: installWork.id,
          categoryCode: installWork.categoryCode,
          code: installWork.code,
          name: `${installWork.name} (${room.name})`,
          workType: 'REHAB',
          isDemolition: false,
          volume,
          unit: installWork.unit,
          materialUnitCost: bd.materialUnitCost,
          laborUnitCost: bd.laborUnitCost,
          unitPrice: bd.unitPrice,
          totalPrice: Math.round(volume * bd.unitPrice),
          manualVolume: prev?.manualVolume ?? false,
          notes: `Rehabilitasi ${da.componentName} (${da.conditionStatus})`,
          updatedAt: now,
        });
      }
    }

    // New addition work (Ditambah baru / Pembangunan baru)
    if (da.newQty > 0 || da.workMode === 'NEW') {
      const qty = da.newQty > 0 ? da.newQty : da.existingQty;
      const installWork = workByCode.get(mapping.installCode);
      if (installWork && qty > 0) {
        const newId = `rab_new_${da.id}`;
        const prev = existingRabById.get(newId);
        const volume = prev?.manualVolume ? prev.volume : qty;
        const bd = computeWorkUnitPrice(input, installWork.id, priceMap);
        generatedRabItems.push({
          id: newId,
          projectId: input.project.id,
          buildingId: room.buildingId,
          roomId: room.id,
          assessmentId: da.id,
          workItemId: installWork.id,
          categoryCode: installWork.categoryCode,
          code: installWork.code,
          name: `${installWork.name} — Baru (${room.name})`,
          workType: 'NEW',
          isDemolition: false,
          volume,
          unit: installWork.unit,
          materialUnitCost: bd.materialUnitCost,
          laborUnitCost: bd.laborUnitCost,
          unitPrice: bd.unitPrice,
          totalPrice: Math.round(volume * bd.unitPrice),
          manualVolume: prev?.manualVolume ?? false,
          notes: `Pembangunan baru ${da.componentName}`,
          updatedAt: now,
        });
      }
    }
  }

  // Recompute unit costs for custom/standalone RAB items
  const updatedCustomRabItems = customRabItems.map((r) => {
    const work = workById.get(r.workItemId);
    if (!work) return r;
    const bd = computeWorkUnitPrice(input, work.id, priceMap);
    return {
      ...r,
      categoryCode: work.categoryCode,
      code: work.code,
      unit: r.unit || work.unit,
      isDemolition: work.isDemolition,
      materialUnitCost: bd.materialUnitCost,
      laborUnitCost: bd.laborUnitCost,
      unitPrice: bd.unitPrice,
      totalPrice: Math.round(r.volume * bd.unitPrice),
    };
  });

  const rabItems = [...updatedCustomRabItems, ...generatedRabItems];

  // Recompute material_requirements aggregated by materialId
  const reqByMat = new Map<string, number>();
  for (const rab of rabItems) {
    const coeffs = input.workCoefficients.filter(
      (c) => c.workItemId === rab.workItemId && c.resourceType === 'material',
    );
    for (const c of coeffs) {
      const qty = rab.volume * c.coefficient;
      reqByMat.set(c.resourceId, (reqByMat.get(c.resourceId) || 0) + qty);
    }
  }

  const purchasedByMat = new Map<string, number>();
  for (const pi of input.purchaseItems) {
    purchasedByMat.set(pi.materialId, (purchasedByMat.get(pi.materialId) || 0) + pi.qty);
  }
  const usedByMat = new Map<string, number>();
  for (const u of input.materialUsages) {
    usedByMat.set(u.materialId, (usedByMat.get(u.materialId) || 0) + u.qty);
  }

  // Determine earliest planned week per material
  const earliestWeekByMat = new Map<string, number>();
  for (const plan of input.weeklyPlans) {
    const rab = rabItems.find((r) => r.id === plan.rabItemId);
    if (!rab) continue;
    const coeffs = input.workCoefficients.filter(
      (c) => c.workItemId === rab.workItemId && c.resourceType === 'material',
    );
    for (const c of coeffs) {
      const cur = earliestWeekByMat.get(c.resourceId);
      if (cur === undefined || plan.weekNumber < cur) {
        earliestWeekByMat.set(c.resourceId, plan.weekNumber);
      }
    }
  }

  const matMap = new Map(input.materials.map((m) => [m.id, m]));
  const materialRequirements: MaterialRequirement[] = [];
  reqByMat.forEach((requiredQty, materialId) => {
    const m = matMap.get(materialId);
    if (!m || requiredQty <= 0) return;
    const weekNumber = earliestWeekByMat.get(materialId) ?? 1;
    const purchasedQty = round2(purchasedByMat.get(materialId) || 0);
    const usedQty = round2(usedByMat.get(materialId) || 0);
    materialRequirements.push({
      id: `mr_${materialId}`,
      projectId: input.project.id,
      materialId,
      weekNumber,
      requiredQty: round2(requiredQty),
      purchasedQty,
      usedQty,
      priority: weekNumber === 1 ? 'Tinggi' : weekNumber === 2 ? 'Sedang' : 'Rendah',
      supplierId: m.supplierId,
    });
  });

  // Update progress percentages cleanly
  const rabMap = new Map(rabItems.map((r) => [r.id, r]));
  const progressRecords = input.progressRecords.map((pr) => {
    const rab = rabMap.get(pr.rabItemId);
    const target = rab ? rab.volume : pr.targetVolume;
    const pct = target > 0 ? Math.min(100, round2((pr.actualVolume / target) * 100)) : 0;
    return {
      ...pr,
      targetVolume: target,
      percentage: pct,
    };
  });

  return {
    ...input,
    rooms,
    damageAssessments,
    rabItems,
    materialRequirements,
    progressRecords,
  };
}

export function getMaterialStockSummaries(ws: ProjectWorkspace): MaterialStockSummary[] {
  const priceMap = getMaterialPriceMap(ws);
  const supMap = new Map(ws.suppliers.map((s) => [s.id, s.name]));
  const reqMap = new Map(ws.materialRequirements.map((r) => [r.materialId, r]));

  const purchasedByMat = new Map<string, number>();
  for (const pi of ws.purchaseItems) {
    purchasedByMat.set(pi.materialId, (purchasedByMat.get(pi.materialId) || 0) + pi.qty);
  }
  const usedByMat = new Map<string, number>();
  for (const u of ws.materialUsages) {
    usedByMat.set(u.materialId, (usedByMat.get(u.materialId) || 0) + u.qty);
  }

  const summaries: MaterialStockSummary[] = [];
  for (const m of ws.materials) {
    const req = reqMap.get(m.id);
    const requiredQty = round2(req?.requiredQty ?? 0);
    const purchasedQty = round2(purchasedByMat.get(m.id) ?? 0);
    const usedQty = round2(usedByMat.get(m.id) ?? 0);

    if (requiredQty === 0 && purchasedQty === 0 && usedQty === 0) continue;

    const unitPrice = priceMap.get(m.id) ?? m.defaultPrice;
    const remainingStock = round2(Math.max(0, purchasedQty - usedQty));
    const shortageQty = round2(Math.max(0, requiredQty - purchasedQty));

    summaries.push({
      materialId: m.id,
      code: m.code,
      name: m.name,
      category: m.category,
      spec: m.spec,
      unit: m.unit,
      unitPrice,
      supplierId: m.supplierId,
      supplierName: supMap.get(m.supplierId) || 'Umum',
      requiredQty,
      purchasedQty,
      usedQty,
      remainingStock,
      shortageQty,
      estimatedTotalCost: Math.round(requiredQty * unitPrice),
      priority: req?.priority ?? 'Sedang',
    });
  }

  return summaries.sort((a, b) => b.shortageQty - a.shortageQty);
}

export function computeWeeklyBreakdowns(ws: ProjectWorkspace): WeeklyBreakdown[] {
  const priceMap = getMaterialPriceMap(ws);
  const rabMap = new Map(ws.rabItems.map((r) => [r.id, r]));
  const matMap = new Map(ws.materials.map((m) => [m.id, m]));
  const labMap = new Map(ws.laborTypes.map((l) => [l.id, l]));

  const weekNumbers = Array.from(new Set(ws.weeklyPlans.map((w) => w.weekNumber))).sort((a, b) => a - b);

  return weekNumbers.map((weekNumber) => {
    const plans = ws.weeklyPlans.filter((w) => w.weekNumber === weekNumber);
    const startDate = plans[0]?.startDate || '';
    const endDate = plans[0]?.endDate || '';

    const items: WeeklyBreakdown['items'] = [];
    const matQtyMap = new Map<string, number>();
    const labOhMap = new Map<string, number>();

    let materialCost = 0;
    let laborCost = 0;

    for (const p of plans) {
      const rab = rabMap.get(p.rabItemId);
      if (!rab) continue;
      const itemTotal = Math.round(p.plannedVolume * rab.unitPrice);
      materialCost += Math.round(p.plannedVolume * rab.materialUnitCost);
      laborCost += Math.round(p.plannedVolume * rab.laborUnitCost);

      items.push({
        planId: p.id,
        rabItemId: rab.id,
        code: rab.code,
        name: rab.name,
        unit: rab.unit,
        plannedVolume: p.plannedVolume,
        unitPrice: rab.unitPrice,
        totalPrice: itemTotal,
      });

      const coeffs = ws.workCoefficients.filter((c) => c.workItemId === rab.workItemId);
      for (const c of coeffs) {
        if (c.resourceType === 'material') {
          matQtyMap.set(c.resourceId, (matQtyMap.get(c.resourceId) || 0) + p.plannedVolume * c.coefficient);
        } else {
          labOhMap.set(c.resourceId, (labOhMap.get(c.resourceId) || 0) + p.plannedVolume * c.coefficient);
        }
      }
    }

    const materials: WeeklyBreakdown['materials'] = [];
    matQtyMap.forEach((qty, matId) => {
      const m = matMap.get(matId);
      if (!m || qty <= 0) return;
      const unitPrice = priceMap.get(m.id) ?? m.defaultPrice;
      const rQty = round2(qty);
      materials.push({
        materialId: m.id,
        name: m.name,
        unit: m.unit,
        qty: rQty,
        unitPrice,
        totalPrice: Math.round(rQty * unitPrice),
        supplierId: m.supplierId,
      });
    });

    const labors: WeeklyBreakdown['labors'] = [];
    labOhMap.forEach((oh, labId) => {
      const l = labMap.get(labId);
      if (!l || oh <= 0) return;
      const rOh = round2(oh);
      labors.push({
        laborId: l.id,
        name: l.name,
        oh: rOh,
        dailyRate: l.dailyRate,
        totalPrice: Math.round(rOh * l.dailyRate),
      });
    });

    return {
      weekNumber,
      startDate,
      endDate,
      totalCost: materialCost + laborCost,
      materialCost,
      laborCost,
      items,
      materials,
      labors,
    };
  });
}

export function computeDashboardMetrics(ws: ProjectWorkspace): DashboardMetrics {
  let totalRab = 0;
  let totalMaterialRab = 0;
  let totalLaborRab = 0;
  let totalRehabRab = 0;
  let totalNewRab = 0;

  for (const item of ws.rabItems) {
    const matTotal = Math.round(item.volume * item.materialUnitCost);
    const labTotal = Math.round(item.volume * item.laborUnitCost);
    totalMaterialRab += matTotal;
    totalLaborRab += labTotal;
    totalRab += item.totalPrice;
    if (item.workType === 'NEW') {
      totalNewRab += item.totalPrice;
    } else {
      totalRehabRab += item.totalPrice;
    }
  }

  const totalPurchases = ws.purchases.reduce((acc, p) => acc + p.totalAmount, 0);
  const totalDirectExpenses = ws.expenses.reduce((acc, e) => acc + e.amount, 0);
  const totalRealization = totalPurchases + totalDirectExpenses;

  const referenceBudget = ws.project.budgetValue > 0 ? ws.project.budgetValue : totalRab;
  const remainingBudget = referenceBudget - totalRealization;
  const budgetStatus: DashboardMetrics['budgetStatus'] =
    totalRealization > referenceBudget
      ? 'OVER BUDGET'
      : totalRealization >= referenceBudget * 0.95
        ? 'ON BUDGET'
        : 'UNDER BUDGET';

  // Progress calculation weighted by RAB item totalPrice
  const progressByRab = new Map<string, number>();
  for (const pr of ws.progressRecords) {
    const prev = progressByRab.get(pr.rabItemId) || 0;
    progressByRab.set(pr.rabItemId, Math.max(prev, pr.percentage));
  }

  let weightedPct = 0;
  let completedWorkCount = 0;
  for (const item of ws.rabItems) {
    const pct = progressByRab.get(item.id) || 0;
    if (pct >= 100) completedWorkCount++;
    if (totalRab > 0) {
      weightedPct += (pct * item.totalPrice) / totalRab;
    }
  }
  const overallProgressPct = round2(weightedPct);

  const unrecappedInvoicesCount = ws.invoices.filter((i) => i.status !== 'Sudah Direkap').length;
  const incompleteSpjCount = ws.spjDocuments.filter((d) => d.status !== 'lengkap').length;

  const weeklyBreakdowns = computeWeeklyBreakdowns(ws);
  const currentWeekMaterialCount = weeklyBreakdowns[0]?.materials.length ?? 0;

  // Category breakdown
  const catMap = new Map(ws.workCategories.map((c) => [c.code, c.name]));
  const catTotals = new Map<string, { code: string; name: string; total: number; material: number; labor: number }>();
  for (const item of ws.rabItems) {
    const existing = catTotals.get(item.categoryCode) || {
      code: item.categoryCode,
      name: catMap.get(item.categoryCode) || item.categoryCode,
      total: 0,
      material: 0,
      labor: 0,
    };
    existing.total += item.totalPrice;
    existing.material += Math.round(item.volume * item.materialUnitCost);
    existing.labor += Math.round(item.volume * item.laborUnitCost);
    catTotals.set(item.categoryCode, existing);
  }
  const categoryBreakdown = Array.from(catTotals.values()).sort((a, b) => b.total - a.total);

  // Weekly spending chart
  const weeklySpending = weeklyBreakdowns.map((wb, idx) => {
    const actualSlice = idx === 0 ? totalRealization * 0.55 : idx === 1 ? totalRealization * 0.3 : totalRealization * 0.15;
    return {
      week: `Minggu ${wb.weekNumber}`,
      planned: wb.totalCost,
      actual: Math.round(actualSlice),
    };
  });

  // Condition distribution
  const condCounts = new Map<string, number>();
  for (const da of ws.damageAssessments) {
    condCounts.set(da.conditionStatus, (condCounts.get(da.conditionStatus) || 0) + 1);
  }
  const conditionDistribution = Array.from(condCounts.entries()).map(([label, count]) => ({
    label,
    count,
  }));

  return {
    totalRab,
    totalMaterialRab,
    totalLaborRab,
    totalRehabRab,
    totalNewRab,
    totalPurchases,
    totalDirectExpenses,
    totalRealization,
    remainingBudget,
    budgetStatus,
    overallProgressPct,
    totalWorkCount: ws.rabItems.length,
    completedWorkCount,
    unrecappedInvoicesCount,
    incompleteSpjCount,
    currentWeekMaterialCount,
    categoryBreakdown,
    weeklySpending,
    conditionDistribution,
  };
}
