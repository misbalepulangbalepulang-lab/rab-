import React from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileText,
  HardHat,
  PackageCheck,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import type { ProjectWorkspace } from '../types.ts';
import { computeDashboardMetrics, computeWeeklyBreakdowns } from '../lib/calculations.ts';
import { formatNumber, formatRupiah } from '../lib/terbilang.ts';
import { DonutSplitChart, HorizontalDistributionChart, PairedBarChart } from './Charts.tsx';
import type { NavTab } from './SmartSearchModal.tsx';

interface DashboardViewProps {
  workspace: ProjectWorkspace;
  onNavigate: (tab: NavTab) => void;
}

const WORKFLOW_STEPS: Array<{ label: string; tab: NavTab }> = [
  { label: 'Survey Existing', tab: 'survey' },
  { label: 'Kerusakan (%)', tab: 'kerusakan' },
  { label: 'Analisa AHSP', tab: 'analisa' },
  { label: 'RAB Otomatis', tab: 'rab' },
  { label: 'Jadwal Mingguan', tab: 'jadwal' },
  { label: 'Rencana Belanja', tab: 'belanja' },
  { label: 'Pembelian & Nota', tab: 'pembelian' },
  { label: 'Progres', tab: 'progres' },
  { label: 'Realisasi', tab: 'realisasi' },
  { label: 'SPJ & Laporan', tab: 'spj' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({ workspace, onNavigate }) => {
  const { project } = workspace;
  const metrics = computeDashboardMetrics(workspace);
  const weeklyBreakdowns = computeWeeklyBreakdowns(workspace);
  const currentWeek = weeklyBreakdowns[0];

  const modeLabel =
    project.mode === 'NEW'
      ? 'Pembangunan Baru'
      : project.mode === 'REHAB'
        ? 'Rehabilitasi'
        : 'Revitalisasi Terpadu';

  const budgetUsagePct =
    project.budgetValue > 0
      ? Math.min(100, Math.round((metrics.totalRealization / project.budgetValue) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Project Executive Banner */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{modeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Tahun Anggaran {project.fiscalYear || '-'}</span>
              <span aria-hidden="true">·</span>
              <span>NSM {project.nsm || '-'}</span>
              <span aria-hidden="true">·</span>
              <span>NPSN {project.npsn || '-'}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {project.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <span>{project.schoolName || project.ownerName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {project.location}
                {project.regency ? `, ${project.regency}` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>Penanggung Jawab: {project.picName || '-'}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('kerusakan')}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Input Survey Kerusakan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rab')}
              className="px-4 py-2 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              Lihat RAB Otomatis
            </button>
          </div>
        </div>

        {/* End-to-End Rehabilitation Workflow Strip */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="text-xs font-medium text-slate-500 mb-2">
            Alur Kerja Rehabilitasi & Revitalisasi Madrasah
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {WORKFLOW_STEPS.map((step, idx) => (
              <React.Fragment key={step.tab}>
                <button
                  type="button"
                  onClick={() => onNavigate(step.tab)}
                  className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors whitespace-nowrap"
                >
                  {idx + 1}. {step.label}
                </button>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <ArrowRight className="h-3 w-3 text-slate-300 shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Nilai Anggaran (Pagu)"
          value={formatRupiah(project.budgetValue)}
          subtitle={`Sumber: ${project.fundingSource || '-'}`}
          icon={<Building2 className="h-4 w-4 text-slate-500" />}
        />
        <KpiCard
          title="Total RAB Terhitung"
          value={formatRupiah(metrics.totalRab)}
          subtitle={`Material ${formatRupiah(metrics.totalMaterialRab)} · Upah ${formatRupiah(metrics.totalLaborRab)}`}
          icon={<FileText className="h-4 w-4 text-emerald-700" />}
        />
        <KpiCard
          title="Realisasi Biaya"
          value={formatRupiah(metrics.totalRealization)}
          subtitle={`Belanja ${formatRupiah(metrics.totalPurchases)} · Upah/Ops ${formatRupiah(metrics.totalDirectExpenses)}`}
          icon={<ReceiptText className="h-4 w-4 text-slate-700" />}
        />
        <KpiCard
          title="Sisa Anggaran"
          value={formatRupiah(metrics.remainingBudget)}
          subtitle={`Status: ${metrics.budgetStatus} (${budgetUsagePct}% terserap)`}
          highlight={
            metrics.budgetStatus === 'OVER BUDGET'
              ? 'danger'
              : metrics.budgetStatus === 'ON BUDGET'
                ? 'warn'
                : 'ok'
          }
          icon={<TrendingUp className="h-4 w-4 text-emerald-700" />}
        />
      </section>

      {/* Operational Counters */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Progres Fisik Pekerjaan"
          value={`${formatNumber(metrics.overallProgressPct, 1)}%`}
          subtitle={`${metrics.completedWorkCount} dari ${metrics.totalWorkCount} item selesai`}
          icon={<HardHat className="h-4 w-4 text-emerald-700" />}
        />
        <KpiCard
          title="Material Minggu Berjalan"
          value={`${metrics.currentWeekMaterialCount} jenis`}
          subtitle={currentWeek ? `Minggu ${currentWeek.weekNumber} · ${formatRupiah(currentWeek.materialCost)}` : 'Belum dijadwalkan'}
          icon={<PackageCheck className="h-4 w-4 text-slate-600" />}
        />
        <KpiCard
          title="Nota Belum Direkap"
          value={`${metrics.unrecappedInvoicesCount} nota`}
          subtitle={`Total faktur tercatat: ${workspace.invoices.length}`}
          highlight={metrics.unrecappedInvoicesCount > 0 ? 'warn' : 'ok'}
          icon={<ReceiptText className="h-4 w-4 text-amber-600" />}
        />
        <KpiCard
          title="Kelengkapan Dokumen SPJ"
          value={`${workspace.spjDocuments.length - metrics.incompleteSpjCount} / ${workspace.spjDocuments.length}`}
          subtitle={`${metrics.incompleteSpjCount} dokumen perlu dilengkapi`}
          highlight={metrics.incompleteSpjCount > 0 ? 'warn' : 'ok'}
          icon={<ClipboardCheck className="h-4 w-4 text-slate-600" />}
        />
      </section>

      {/* 5 Required Dashboard Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Rencana vs Realisasi Anggaran */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                1. Rencana vs Realisasi Anggaran
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan Pagu, Total RAB, Pembelian, dan Realisasi Biaya
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('realisasi')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Detail
            </button>
          </div>
          <HorizontalDistributionChart
            items={[
              { label: 'Pagu Anggaran', value: project.budgetValue, formattedValue: formatRupiah(project.budgetValue), color: '#334155' },
              { label: 'Total RAB Terhitung', value: metrics.totalRab, formattedValue: formatRupiah(metrics.totalRab), color: '#047857' },
              { label: 'Total Pembelian Material', value: metrics.totalPurchases, formattedValue: formatRupiah(metrics.totalPurchases), color: '#0284c7' },
              { label: 'Total Realisasi Biaya', value: metrics.totalRealization, formattedValue: formatRupiah(metrics.totalRealization), color: metrics.budgetStatus === 'OVER BUDGET' ? '#dc2626' : '#059669' },
            ]}
          />
        </div>

        {/* 2. Material vs Upah */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                2. Komposisi Material vs Upah Tenaga
              </h2>
              <p className="text-xs text-slate-500">
                Proporsi anggaran bahan bangunan terhadap upah kerja (OH)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analisa')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Analisa
            </button>
          </div>
          <DonutSplitChart
            primaryLabel="Total Material"
            primaryValue={metrics.totalMaterialRab}
            secondaryLabel="Total Upah"
            secondaryValue={metrics.totalLaborRab}
          />
        </div>

        {/* 3. Progres Pekerjaan */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. Progres Pekerjaan Lapangan
              </h2>
              <p className="text-xs text-slate-500">
                Capaian bobot realisasi fisik terhadap target volume RAB
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progres')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Isi Progres
            </button>
          </div>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Progres Keseluruhan Proyek</span>
                <span className="tabular-nums font-bold text-emerald-700">
                  {formatNumber(metrics.overallProgressPct, 1)}%
                </span>
              </div>
              <div className="h-3 w-full rounded-xs bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-700 transition-all duration-300"
                  style={{ width: `${Math.min(100, metrics.overallProgressPct)}%` }}
                />
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {workspace.rabItems.slice(0, 5).map((item) => {
                const pr = workspace.progressRecords.find((p) => p.rabItemId === item.id);
                const pct = pr?.percentage ?? 0;
                return (
                  <div key={item.id} className="py-2 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate pr-3 text-slate-700">{item.name}</span>
                      <span className="tabular-nums shrink-0 font-medium text-slate-900">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-xs bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-slate-700"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Pengeluaran per Minggu */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                4. Rencana vs Pengeluaran per Minggu
              </h2>
              <p className="text-xs text-slate-500">
                Kebutuhan dana mingguan berdasarkan jadwal pelaksanaan
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Jadwal
            </button>
          </div>
          <PairedBarChart
            data={metrics.weeklySpending.map((w) => ({
              label: w.week,
              a: w.planned,
              b: w.actual,
            }))}
            labelA="Rencana Mingguan"
            labelB="Estimasi Realisasi"
          />
        </div>
      </section>

      {/* 5. RAB Berdasarkan Kelompok Pekerjaan */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              5. RAB Berdasarkan Kelompok Pekerjaan
            </h2>
            <p className="text-xs text-slate-500">
              Distribusi biaya rehabilitasi ({formatRupiah(metrics.totalRehabRab)}) &amp; pembangunan baru ({formatRupiah(metrics.totalNewRab)})
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rab')}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
          >
            Buka Rekap RAB
          </button>
        </div>
        <HorizontalDistributionChart
          items={metrics.categoryBreakdown.map((c) => ({
            label: `${c.code}. ${c.name}`,
            value: c.total,
            formattedValue: formatRupiah(c.total),
            color: c.code === 'B' ? '#d97706' : '#047857',
          }))}
        />
      </section>
    </div>
  );
};

const KpiCard: React.FC<{
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  highlight?: 'ok' | 'warn' | 'danger';
}> = ({ title, value, subtitle, icon, highlight }) => {
  const valueColor =
    highlight === 'danger'
      ? 'text-red-700'
      : highlight === 'warn'
        ? 'text-amber-700'
        : 'text-slate-900';

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        {icon}
      </div>
      <div className={`tabular-nums text-xl font-bold tracking-tight ${valueColor}`}>
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-500 truncate">{subtitle}</div>
    </div>
  );
};
