import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  Calculator,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  HardHat,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AuditLog,
  Project,
  ProjectWorkspace,
  UserRole,
} from './types.ts';
import { auth, logOut, signInWithGoogle } from './lib/firebase.ts';
import { recalculateWorkspace } from './lib/calculations.ts';
import { buildDemoWorkspace, buildEmptyWorkspace } from './lib/seedData.ts';
import {
  listUserProjects,
  loadProjectWorkspaceFromFirestore,
  saveWorkspaceToFirestore,
  upsertUserProfile,
} from './lib/firestoreSync.ts';
import { todayIso, uid } from './lib/terbilang.ts';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { SmartSearchModal, type NavTab } from './components/SmartSearchModal.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ProjectFormView } from './components/ProjectFormView.tsx';
import { SurveyView } from './components/SurveyView.tsx';
import { DamageAssessmentView } from './components/DamageAssessmentView.tsx';
import { RabView } from './components/RabView.tsx';
import { AnalisaMaterialLaborView } from './components/AnalisaMaterialLaborView.tsx';
import { ScheduleAndShoppingView } from './components/ScheduleAndShoppingView.tsx';
import { ProcurementAndStockView } from './components/ProcurementAndStockView.tsx';
import { ProgressAndRealizationView } from './components/ProgressAndRealizationView.tsx';
import { SpjReceiptsReportsView } from './components/SpjReceiptsReportsView.tsx';
import { CalculatorAndSettingsView } from './components/CalculatorAndSettingsView.tsx';

const STORAGE_KEY = 'rab_revitalisasi_madrasah_workspaces_v1';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'proyek', label: 'Proyek', icon: <FolderKanban className="h-4 w-4" /> },
  { id: 'survey', label: 'Survey Existing', icon: <Building2 className="h-4 w-4" /> },
  { id: 'kerusakan', label: 'Kerusakan', icon: <ClipboardList className="h-4 w-4" /> },
  { id: 'rab', label: 'RAB', icon: <FileSpreadsheet className="h-4 w-4" /> },
  { id: 'analisa', label: 'Analisa', icon: <Wrench className="h-4 w-4" /> },
  { id: 'material', label: 'Material', icon: <Package className="h-4 w-4" /> },
  { id: 'tenaga', label: 'Tenaga', icon: <Users className="h-4 w-4" /> },
  { id: 'jadwal', label: 'Jadwal Mingguan', icon: <CalendarDays className="h-4 w-4" /> },
  { id: 'belanja', label: 'Rencana Belanja', icon: <ShoppingBag className="h-4 w-4" /> },
  { id: 'pembelian', label: 'Pembelian', icon: <ShoppingCart className="h-4 w-4" /> },
  { id: 'nota', label: 'Nota/Faktur', icon: <Receipt className="h-4 w-4" /> },
  { id: 'stok', label: 'Stok', icon: <Boxes className="h-4 w-4" /> },
  { id: 'progres', label: 'Progres', icon: <HardHat className="h-4 w-4" /> },
  { id: 'realisasi', label: 'Realisasi', icon: <Activity className="h-4 w-4" /> },
  { id: 'spj', label: 'SPJ', icon: <ClipboardCheck className="h-4 w-4" /> },
  { id: 'laporan', label: 'Laporan', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'kalkulator', label: 'Kalkulator', icon: <Calculator className="h-4 w-4" /> },
  { id: 'pengaturan', label: 'Pengaturan', icon: <Settings className="h-4 w-4" /> },
];

function loadInitialWorkspaces(): ProjectWorkspace[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectWorkspace[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((w) => recalculateWorkspace(w));
      }
    }
  } catch (err) {
    console.warn('Could not read local workspaces:', err);
  }
  return [buildDemoWorkspace()];
}

function MainApp() {
  const [workspaces, setWorkspaces] = useState<ProjectWorkspace[]>(loadInitialWorkspaces);
  const [activeProjectId, setActiveProjectId] = useState<string>(
    () => loadInitialWorkspaces()[0].project.id,
  );
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<UserRole>('ADMIN');
  const [cloudNotice, setCloudNotice] = useState<string>('');
  const syncTimeoutRef = useRef<number | null>(null);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.project.id === activeProjectId) || workspaces[0],
    [workspaces, activeProjectId],
  );

  // Persist locally on every workspace change (Auto-Save)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces));
    } catch (err) {
      console.warn('Local auto-save skipped:', err);
    }
  }, [workspaces]);

  // Listen to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user) {
        try {
          const defaultRole: UserRole =
            user.email === 'misbalepulangbalepulang@gmail.com' ? 'ADMIN' : 'PENGELOLA';
          const prof = await upsertUserProfile({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Pengguna Madrasah',
            role: defaultRole,
            updatedAt: new Date().toISOString(),
          });
          setRole(prof.role);

          const remoteProjects = await listUserProjects(user.uid);
          if (remoteProjects.length > 0) {
            const loaded = await Promise.all(
              remoteProjects.map((p) => loadProjectWorkspaceFromFirestore(p.id)),
            );
            const valid = loaded.filter((x): x is ProjectWorkspace => x !== null);
            if (valid.length > 0) {
              setWorkspaces(valid);
              setActiveProjectId(valid[0].project.id);
            }
          } else {
            // Upload local workspace so user immediately has cloud-synced data
            const localDemo = buildDemoWorkspace(user.uid);
            await saveWorkspaceToFirestore(localDemo, user.uid);
            setWorkspaces([localDemo]);
            setActiveProjectId(localDemo.project.id);
          }
        } catch (err) {
          console.error('Cloud load notice:', err);
          setCloudNotice('Mode lokal aktif; sinkronisasi cloud menunggu koneksi.');
        }
      }
    });
    return unsub;
  }, []);

  // Debounced Firestore auto-save when signed in
  const scheduleCloudSave = useCallback(
    (ws: ProjectWorkspace) => {
      if (!authReady || !fbUser) return;
      if (syncTimeoutRef.current) window.clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = window.setTimeout(async () => {
        try {
          await saveWorkspaceToFirestore(ws, fbUser.uid);
        } catch (err) {
          console.error('Auto-save to Firestore failed:', err);
        }
      }, 1500);
    },
    [authReady, fbUser],
  );

  // Central reactive mutator + audit logger
  const updateActiveWorkspace = useCallback(
    (
      updater: (ws: ProjectWorkspace) => ProjectWorkspace,
      audit?: { entityType: string; entityId: string; action: string; beforeSummary: string; afterSummary: string },
    ) => {
      setWorkspaces((prev) =>
        prev.map((w) => {
          if (w.project.id !== activeWorkspace.project.id) return w;
          const modified = updater(w);
          const logEntry: AuditLog | null = audit
            ? {
                id: uid('log'),
                projectId: w.project.id,
                userId: fbUser?.uid || 'local_user',
                userEmail: fbUser?.email || `${role.toLowerCase()}@madrasah.lokal`,
                ...audit,
                timestamp: new Date().toISOString(),
              }
            : null;
          const withLog: ProjectWorkspace = logEntry
            ? { ...modified, auditLogs: [...modified.auditLogs.slice(-100), logEntry] }
            : modified;
          const recalculated = recalculateWorkspace(withLog);
          scheduleCloudSave(recalculated);
          return recalculated;
        }),
      );
    },
    [activeWorkspace.project.id, fbUser, role, scheduleCloudSave],
  );

  // Permission helpers
  const canManage = role === 'ADMIN' || role === 'PENGELOLA';
  const canEditField = role === 'ADMIN' || role === 'PENGELOLA' || role === 'PELAKSANA';

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Sign in failed:', err);
      setCloudNotice('Login Google dibatalkan atau gagal.');
    }
  };

  const handleLogout = async () => {
    await logOut();
    setCloudNotice('');
  };

  const activeNavTitle = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white no-print">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-200">
          <FileCheck2 className="h-5 w-5 text-emerald-700 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-slate-900 truncate">
              RAB Madrasah
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              Revitalisasi &amp; SPJ
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className={active ? 'text-emerald-700' : 'text-slate-400'}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3 text-xs">
          <div className="font-semibold text-slate-800 truncate">{activeWorkspace.project.schoolName}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Peran: {role}</div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 max-w-xs bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-14 flex items-center justify-between px-4 border-b border-slate-200">
              <span className="font-display text-sm font-bold text-slate-900">RAB Madrasah</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium ${
                    activeTab === item.id ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-slate-600'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar Contract */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-slate-200 text-slate-600"
              aria-label="Buka menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="font-semibold text-slate-900 truncate max-w-[180px] sm:max-w-xs">
                {activeWorkspace.project.name}
              </span>
              <span aria-hidden="true">/</span>
              <span className="text-slate-600 whitespace-nowrap">{activeNavTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">Cari cepat...</span>
            </button>

            {fbUser ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                title={`Masuk sebagai ${fbUser.email}`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk Google</span>
              </button>
            )}
          </div>
        </header>

        {cloudNotice && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-xs text-amber-800 no-print">
            {cloudNotice}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView workspace={activeWorkspace} onNavigate={setActiveTab} />
          )}

          {activeTab === 'proyek' && (
            <ProjectFormView
              workspace={activeWorkspace}
              allProjects={workspaces.map((w) => w.project)}
              canManage={canManage}
              onUpdateProject={(updated) =>
                updateActiveWorkspace(
                  (ws) => ({ ...ws, project: updated }),
                  {
                    entityType: 'Project',
                    entityId: updated.id,
                    action: 'UPDATE',
                    beforeSummary: activeWorkspace.project.name,
                    afterSummary: `${updated.name} (Anggaran: ${updated.budgetValue})`,
                  },
                )
              }
              onCreateProject={(proj: Project) => {
                const created = buildEmptyWorkspace({
                  ...proj,
                  ownerId: fbUser?.uid || 'demo_admin',
                });
                setWorkspaces((prev) => [...prev, created]);
                setActiveProjectId(created.project.id);
                if (fbUser) void saveWorkspaceToFirestore(created, fbUser.uid);
              }}
              onSwitchProject={(id) => setActiveProjectId(id)}
            />
          )}

          {activeTab === 'survey' && (
            <SurveyView
              workspace={activeWorkspace}
              canManage={canManage}
              canEditDocs={canEditField}
              onSaveBuilding={(b) =>
                updateActiveWorkspace(
                  (ws) => {
                    const exists = ws.buildings.some((x) => x.id === b.id);
                    return {
                      ...ws,
                      buildings: exists
                        ? ws.buildings.map((x) => (x.id === b.id ? b : x))
                        : [...ws.buildings, b],
                    };
                  },
                  {
                    entityType: 'Building',
                    entityId: b.id,
                    action: 'UPSERT',
                    beforeSummary: '-',
                    afterSummary: `Gedung ${b.name}`,
                  },
                )
              }
              onDeleteBuilding={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  buildings: ws.buildings.filter((b) => b.id !== id),
                }))
              }
              onSaveRoom={(r) =>
                updateActiveWorkspace(
                  (ws) => {
                    const exists = ws.rooms.some((x) => x.id === r.id);
                    return {
                      ...ws,
                      rooms: exists
                        ? ws.rooms.map((x) => (x.id === r.id ? r : x))
                        : [...ws.rooms, r],
                    };
                  },
                  {
                    entityType: 'Room',
                    entityId: r.id,
                    action: 'UPSERT',
                    beforeSummary: '-',
                    afterSummary: `Ruang ${r.name} (${r.length}x${r.width}m)`,
                  },
                )
              }
              onDeleteRoom={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  rooms: ws.rooms.filter((r) => r.id !== id),
                  damageAssessments: ws.damageAssessments.filter((da) => da.roomId !== id),
                }))
              }
              onSavePhoto={(p) =>
                updateActiveWorkspace((ws) => {
                  const exists = ws.photos.some((x) => x.id === p.id);
                  return {
                    ...ws,
                    photos: exists
                      ? ws.photos.map((x) => (x.id === p.id ? p : x))
                      : [...ws.photos, p],
                  };
                })
              }
              onDeletePhoto={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  photos: ws.photos.filter((p) => p.id !== id),
                }))
              }
            />
          )}

          {activeTab === 'kerusakan' && (
            <DamageAssessmentView
              workspace={activeWorkspace}
              canManage={canManage}
              onSaveAssessment={(da) =>
                updateActiveWorkspace(
                  (ws) => {
                    const exists = ws.damageAssessments.some((x) => x.id === da.id);
                    return {
                      ...ws,
                      damageAssessments: exists
                        ? ws.damageAssessments.map((x) => (x.id === da.id ? da : x))
                        : [...ws.damageAssessments, da],
                    };
                  },
                  {
                    entityType: 'DamageAssessment',
                    entityId: da.id,
                    action: 'UPDATE',
                    beforeSummary: da.componentName,
                    afterSummary: `${da.componentName} rusak ${da.damagePercent}% (Vol rehab: ${da.rehabQty} ${da.unit})`,
                  },
                )
              }
              onDeleteAssessment={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  damageAssessments: ws.damageAssessments.filter((d) => d.id !== id),
                }))
              }
              onGoToRab={() => setActiveTab('rab')}
            />
          )}

          {activeTab === 'rab' && (
            <RabView
              workspace={activeWorkspace}
              canManage={canManage}
              onSaveRabItem={(item) =>
                updateActiveWorkspace(
                  (ws) => {
                    const exists = ws.rabItems.some((r) => r.id === item.id);
                    return {
                      ...ws,
                      rabItems: exists
                        ? ws.rabItems.map((r) => (r.id === item.id ? item : r))
                        : [...ws.rabItems, item],
                    };
                  },
                  {
                    entityType: 'RabItem',
                    entityId: item.id,
                    action: 'UPSERT',
                    beforeSummary: item.name,
                    afterSummary: `Volume: ${item.volume} ${item.unit}`,
                  },
                )
              }
              onDeleteRabItem={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  rabItems: ws.rabItems.filter((r) => r.id !== id),
                }))
              }
              onImportRabItems={(items) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  rabItems: [...ws.rabItems, ...items],
                }))
              }
            />
          )}

          {(activeTab === 'analisa' || activeTab === 'material' || activeTab === 'tenaga') && (
            <AnalisaMaterialLaborView
              mode={activeTab}
              workspace={activeWorkspace}
              canManage={canManage}
              onUpdateMaterialPrice={(materialId, newPrice) =>
                updateActiveWorkspace(
                  (ws) => {
                    const existingMp = ws.materialPrices.find((p) => p.materialId === materialId);
                    return {
                      ...ws,
                      materials: ws.materials.map((m) =>
                        m.id === materialId ? { ...m, defaultPrice: newPrice, priceDate: todayIso() } : m,
                      ),
                      materialPrices: existingMp
                        ? ws.materialPrices.map((p) =>
                            p.materialId === materialId ? { ...p, price: newPrice, priceDate: todayIso() } : p,
                          )
                        : [
                            ...ws.materialPrices,
                            {
                              id: uid('mp'),
                              projectId: ws.project.id,
                              materialId,
                              supplierId: 'sup_1',
                              price: newPrice,
                              priceDate: todayIso(),
                              notes: 'Update harga proyek',
                            },
                          ],
                    };
                  },
                  {
                    entityType: 'MaterialPrice',
                    entityId: materialId,
                    action: 'UPDATE',
                    beforeSummary: materialId,
                    afterSummary: `Harga baru Rp${newPrice}`,
                  },
                )
              }
              onSaveMaterial={(m) =>
                updateActiveWorkspace((ws) => {
                  const exists = ws.materials.some((x) => x.id === m.id);
                  return {
                    ...ws,
                    materials: exists
                      ? ws.materials.map((x) => (x.id === m.id ? m : x))
                      : [...ws.materials, m],
                  };
                })
              }
              onDeleteMaterial={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  materials: ws.materials.filter((m) => m.id !== id),
                }))
              }
              onImportMaterials={(mats) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  materials: [...ws.materials, ...mats],
                }))
              }
              onUpdateLaborRate={(laborId, dailyRate) =>
                updateActiveWorkspace(
                  (ws) => ({
                    ...ws,
                    laborTypes: ws.laborTypes.map((l) =>
                      l.id === laborId ? { ...l, dailyRate } : l,
                    ),
                  }),
                  {
                    entityType: 'LaborType',
                    entityId: laborId,
                    action: 'UPDATE',
                    beforeSummary: laborId,
                    afterSummary: `Tarif harian Rp${dailyRate}`,
                  },
                )
              }
              onSaveWorkItem={(w) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  workItems: [...ws.workItems, w],
                }))
              }
              onImportWorkItems={(items) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  workItems: [...ws.workItems, ...items],
                }))
              }
              onSaveCoefficient={(c) =>
                updateActiveWorkspace((ws) => {
                  const exists = ws.workCoefficients.some((x) => x.id === c.id);
                  return {
                    ...ws,
                    workCoefficients: exists
                      ? ws.workCoefficients.map((x) => (x.id === c.id ? c : x))
                      : [...ws.workCoefficients, c],
                  };
                })
              }
              onDeleteCoefficient={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  workCoefficients: ws.workCoefficients.filter((c) => c.id !== id),
                }))
              }
            />
          )}

          {(activeTab === 'jadwal' || activeTab === 'belanja') && (
            <ScheduleAndShoppingView
              mode={activeTab}
              workspace={activeWorkspace}
              canManage={canManage}
              onSaveWeeklyPlan={(plan) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  weeklyPlans: [...ws.weeklyPlans, plan],
                }))
              }
              onDeleteWeeklyPlan={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  weeklyPlans: ws.weeklyPlans.filter((w) => w.id !== id),
                }))
              }
              onCreateInvoiceFromPlan={(inv, items) => {
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  invoices: [...ws.invoices, inv],
                  invoiceItems: [...ws.invoiceItems, ...items],
                }));
                setActiveTab('nota');
              }}
            />
          )}

          {(activeTab === 'pembelian' || activeTab === 'nota' || activeTab === 'stok') && (
            <ProcurementAndStockView
              mode={activeTab}
              workspace={activeWorkspace}
              canManage={canManage}
              canEditStock={canEditField}
              onSavePurchase={(purchase, items) =>
                updateActiveWorkspace(
                  (ws) => ({
                    ...ws,
                    purchases: [...ws.purchases, purchase],
                    purchaseItems: [...ws.purchaseItems, ...items],
                  }),
                  {
                    entityType: 'Purchase',
                    entityId: purchase.id,
                    action: 'CREATE',
                    beforeSummary: '-',
                    afterSummary: `Pembelian ${purchase.invoiceNumber} (${purchase.totalAmount})`,
                  },
                )
              }
              onDeletePurchase={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  purchases: ws.purchases.filter((p) => p.id !== id),
                  purchaseItems: ws.purchaseItems.filter((pi) => pi.purchaseId !== id),
                }))
              }
              onSaveInvoice={(inv, items) =>
                updateActiveWorkspace((ws) => {
                  const exists = ws.invoices.some((i) => i.id === inv.id);
                  const otherItems = ws.invoiceItems.filter((ii) => ii.invoiceId !== inv.id);
                  return {
                    ...ws,
                    invoices: exists
                      ? ws.invoices.map((i) => (i.id === inv.id ? inv : i))
                      : [...ws.invoices, inv],
                    invoiceItems: [...otherItems, ...items],
                  };
                })
              }
              onDeleteInvoice={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  invoices: ws.invoices.filter((i) => i.id !== id),
                  invoiceItems: ws.invoiceItems.filter((ii) => ii.invoiceId !== id),
                }))
              }
              onSaveMaterialUsage={(u) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  materialUsages: [...ws.materialUsages, u],
                }))
              }
            />
          )}

          {(activeTab === 'progres' || activeTab === 'realisasi') && (
            <ProgressAndRealizationView
              mode={activeTab}
              workspace={activeWorkspace}
              canManage={canManage}
              canEditProgress={canEditField}
              onSaveProgress={(pr) =>
                updateActiveWorkspace(
                  (ws) => {
                    const exists = ws.progressRecords.some((x) => x.id === pr.id);
                    return {
                      ...ws,
                      progressRecords: exists
                        ? ws.progressRecords.map((x) => (x.id === pr.id ? pr : x))
                        : [...ws.progressRecords, pr],
                    };
                  },
                  {
                    entityType: 'Progress',
                    entityId: pr.id,
                    action: 'UPDATE',
                    beforeSummary: '-',
                    afterSummary: `Realisasi vol ${pr.actualVolume} (${pr.percentage}%)`,
                  },
                )
              }
              onSaveExpense={(exp) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  expenses: [...ws.expenses, exp],
                }))
              }
              onDeleteExpense={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  expenses: ws.expenses.filter((e) => e.id !== id),
                }))
              }
            />
          )}

          {(activeTab === 'spj' || activeTab === 'laporan') && (
            <SpjReceiptsReportsView
              mode={activeTab}
              workspace={activeWorkspace}
              canManage={canManage}
              onSaveSpjDoc={(doc) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  spjDocuments: ws.spjDocuments.map((d) => (d.id === doc.id ? doc : d)),
                }))
              }
              onSaveReceipt={(r) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  receipts: [...ws.receipts, r],
                }))
              }
              onDeleteReceipt={(id) =>
                updateActiveWorkspace((ws) => ({
                  ...ws,
                  receipts: ws.receipts.filter((r) => r.id !== id),
                }))
              }
            />
          )}

          {(activeTab === 'kalkulator' || activeTab === 'pengaturan') && (
            <CalculatorAndSettingsView
              mode={activeTab}
              workspace={activeWorkspace}
              currentRole={role}
              isCloudSignedIn={Boolean(fbUser)}
              userEmail={fbUser?.email || null}
              onChangeRole={setRole}
              onRestoreBackup={(restored) => {
                const recalced = recalculateWorkspace(restored);
                setWorkspaces((prev) => {
                  const exists = prev.some((w) => w.project.id === recalced.project.id);
                  return exists
                    ? prev.map((w) => (w.project.id === recalced.project.id ? recalced : w))
                    : [...prev, recalced];
                });
                setActiveProjectId(recalced.project.id);
              }}
              onResetDemo={() => {
                const fresh = buildDemoWorkspace(fbUser?.uid || 'demo_admin');
                setWorkspaces([fresh]);
                setActiveProjectId(fresh.project.id);
              }}
              onSyncToCloud={async () => {
                if (fbUser) {
                  await saveWorkspaceToFirestore(activeWorkspace, fbUser.uid);
                }
              }}
            />
          )}
        </main>
      </div>

      <SmartSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        workspace={activeWorkspace}
        onNavigate={setActiveTab}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
