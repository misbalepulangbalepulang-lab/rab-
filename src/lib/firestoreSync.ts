import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { Project, ProjectWorkspace, UserProfile } from '../types.ts';
import { recalculateWorkspace } from './calculations.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

async function fetchSubcollection<T>(projectId: string, subName: string): Promise<T[]> {
  const path = `projects/${projectId}/${subName}`;
  try {
    const q = query(collection(db, 'projects', projectId, subName), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as T);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertUserProfile(profile: UserProfile): Promise<UserProfile> {
  const path = `users/${profile.uid}`;
  try {
    const ref = doc(db, 'users', profile.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      const merged: UserProfile = {
        ...existing,
        displayName: profile.displayName || existing.displayName,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(ref, merged, { merge: true });
      return merged;
    }
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserProjects(ownerUid: string): Promise<Project[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, 'projects'),
      where('ownerId', '==', ownerUid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Project);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadProjectWorkspaceFromFirestore(projectId: string): Promise<ProjectWorkspace | null> {
  const projectPath = `projects/${projectId}`;
  try {
    const pSnap = await getDoc(doc(db, 'projects', projectId));
    if (!pSnap.exists()) return null;
    const project = pSnap.data() as Project;

    const [
      buildings,
      rooms,
      existingConditions,
      damageAssessments,
      photos,
      workCategories,
      workItems,
      workCoefficients,
      materials,
      materialPrices,
      laborTypes,
      suppliers,
      rabItems,
      weeklyPlans,
      materialRequirements,
      purchases,
      purchaseItems,
      invoices,
      invoiceItems,
      materialUsages,
      progressRecords,
      expenses,
      receipts,
      spjDocuments,
      projectReports,
      auditLogs,
    ] = await Promise.all([
      fetchSubcollection(projectId, 'buildings'),
      fetchSubcollection(projectId, 'rooms'),
      fetchSubcollection(projectId, 'existing_conditions'),
      fetchSubcollection(projectId, 'damage_assessments'),
      fetchSubcollection(projectId, 'photos'),
      fetchSubcollection(projectId, 'work_categories'),
      fetchSubcollection(projectId, 'work_items'),
      fetchSubcollection(projectId, 'work_coefficients'),
      fetchSubcollection(projectId, 'materials'),
      fetchSubcollection(projectId, 'material_prices'),
      fetchSubcollection(projectId, 'labor_types'),
      fetchSubcollection(projectId, 'suppliers'),
      fetchSubcollection(projectId, 'rab_items'),
      fetchSubcollection(projectId, 'weekly_plans'),
      fetchSubcollection(projectId, 'material_requirements'),
      fetchSubcollection(projectId, 'purchases'),
      fetchSubcollection(projectId, 'purchase_items'),
      fetchSubcollection(projectId, 'invoices'),
      fetchSubcollection(projectId, 'invoice_items'),
      fetchSubcollection(projectId, 'material_usage'),
      fetchSubcollection(projectId, 'progress'),
      fetchSubcollection(projectId, 'expenses'),
      fetchSubcollection(projectId, 'receipts'),
      fetchSubcollection(projectId, 'spj_documents'),
      fetchSubcollection(projectId, 'project_reports'),
      fetchSubcollection(projectId, 'audit_logs'),
    ]);

    return recalculateWorkspace({
      project,
      buildings: buildings as ProjectWorkspace['buildings'],
      rooms: rooms as ProjectWorkspace['rooms'],
      existingConditions: existingConditions as ProjectWorkspace['existingConditions'],
      damageAssessments: damageAssessments as ProjectWorkspace['damageAssessments'],
      photos: photos as ProjectWorkspace['photos'],
      workCategories: workCategories as ProjectWorkspace['workCategories'],
      workItems: workItems as ProjectWorkspace['workItems'],
      workCoefficients: workCoefficients as ProjectWorkspace['workCoefficients'],
      materials: materials as ProjectWorkspace['materials'],
      materialPrices: materialPrices as ProjectWorkspace['materialPrices'],
      laborTypes: laborTypes as ProjectWorkspace['laborTypes'],
      suppliers: suppliers as ProjectWorkspace['suppliers'],
      rabItems: rabItems as ProjectWorkspace['rabItems'],
      weeklyPlans: weeklyPlans as ProjectWorkspace['weeklyPlans'],
      materialRequirements: materialRequirements as ProjectWorkspace['materialRequirements'],
      purchases: purchases as ProjectWorkspace['purchases'],
      purchaseItems: purchaseItems as ProjectWorkspace['purchaseItems'],
      invoices: invoices as ProjectWorkspace['invoices'],
      invoiceItems: invoiceItems as ProjectWorkspace['invoiceItems'],
      materialUsages: materialUsages as ProjectWorkspace['materialUsages'],
      progressRecords: progressRecords as ProjectWorkspace['progressRecords'],
      expenses: expenses as ProjectWorkspace['expenses'],
      receipts: receipts as ProjectWorkspace['receipts'],
      spjDocuments: spjDocuments as ProjectWorkspace['spjDocuments'],
      projectReports: projectReports as ProjectWorkspace['projectReports'],
      auditLogs: auditLogs as ProjectWorkspace['auditLogs'],
      members: [],
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, projectPath);
  }
}

export async function saveWorkspaceToFirestore(
  ws: ProjectWorkspace,
  ownerUid: string,
): Promise<void> {
  const projectId = ws.project.id;
  const projectDoc: Project = {
    ...ws.project,
    ownerId: ownerUid,
    updatedAt: new Date().toISOString(),
  };

  try {
    // Write parent project first so subcollection security rules can validate parent existence
    await setDoc(doc(db, 'projects', projectId), projectDoc);

    const ops: Array<{ sub: string; id: string; data: Record<string, unknown> }> = [];
    const pushList = (sub: string, arr: Array<{ id: string }>) => {
      for (const item of arr) {
        ops.push({
          sub,
          id: item.id,
          data: { ...item, projectId } as Record<string, unknown>,
        });
      }
    };

    pushList('buildings', ws.buildings);
    pushList('rooms', ws.rooms);
    pushList('existing_conditions', ws.existingConditions);
    pushList('damage_assessments', ws.damageAssessments);
    pushList('photos', ws.photos);
    pushList('work_categories', ws.workCategories);
    pushList('work_items', ws.workItems);
    pushList('work_coefficients', ws.workCoefficients);
    pushList('materials', ws.materials);
    pushList('material_prices', ws.materialPrices);
    pushList('labor_types', ws.laborTypes);
    pushList('suppliers', ws.suppliers);
    pushList('rab_items', ws.rabItems);
    pushList('weekly_plans', ws.weeklyPlans);
    pushList('material_requirements', ws.materialRequirements);
    pushList('purchases', ws.purchases);
    pushList('purchase_items', ws.purchaseItems);
    pushList('invoices', ws.invoices);
    pushList('invoice_items', ws.invoiceItems);
    pushList('material_usage', ws.materialUsages);
    pushList('progress', ws.progressRecords);
    pushList('expenses', ws.expenses);
    pushList('receipts', ws.receipts);
    pushList('spj_documents', ws.spjDocuments);
    pushList('project_reports', ws.projectReports);
    // Keep audit_logs create-safe by limiting to latest 20 entries when syncing batch
    for (const log of ws.auditLogs.slice(-20)) {
      ops.push({
        sub: 'audit_logs',
        id: log.id,
        data: { ...log, projectId } as unknown as Record<string, unknown>,
      });
    }

    // Commit in chunks of 350 to stay well below Firestore's 500-write batch limit
    for (let i = 0; i < ops.length; i += 350) {
      const chunk = ops.slice(i, i + 350);
      const batch = writeBatch(db);
      for (const op of chunk) {
        batch.set(doc(db, 'projects', projectId, op.sub, op.id), op.data);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `projects/${projectId}`);
  }
}

export async function deleteProjectFromFirestore(projectId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${projectId}`);
  }
}
