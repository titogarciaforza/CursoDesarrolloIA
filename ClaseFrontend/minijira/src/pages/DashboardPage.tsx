import { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, Filler, Tooltip, Legend,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { Card, Title, Metric, Text, Grid } from '@tremor/react';
import { dashboardApi } from '../api/dashboard.api';
import { DashboardMetrics } from '../types/dashboard.types';
import { formatDate } from '../lib/dateUtils';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, Filler, Tooltip, Legend,
);

// Design-system brand colors
const BRAND_PRIMARY   = '#000000';
const BRAND_SURFACE   = '#e7eefe';
const BRAND_ON_VAR    = '#4c4546';
const STATE_COLORS    = ['#7e7576', '#5c5f60', '#c6c6c6', '#ba1a1a', '#151c27'];

const BASE_BAR_OPTS = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { display: false }, ticks: { color: BRAND_ON_VAR, font: { size: 11 } } },
    y: { grid: { color: '#e7eefe' }, ticks: { color: BRAND_ON_VAR, font: { size: 11 } } },
  },
} as const;

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.getMetrics()
      .then(setMetrics)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
    </div>
  );

  if (!metrics) return (
    <div className="p-6">
      <Text className="text-brand-on-surface-variant">No se pudieron cargar las métricas.</Text>
    </div>
  );

  const months  = metrics.closedByMonth.map((d) => d.month);
  const counts  = metrics.closedByMonth.map((d) => d.count);
  const states  = metrics.distributionByState.map((d) => d.state);
  const stCounts = metrics.distributionByState.map((d) => d.count);
  const users   = metrics.activeAssignments.map((d) => d.userName);
  const asgCounts = metrics.activeAssignments.map((d) => d.count);

  const barData = {
    labels: months,
    datasets: [{ label: 'Tickets cerrados', data: counts, backgroundColor: BRAND_PRIMARY, borderRadius: 4 }],
  };

  const donutData = {
    labels: states,
    datasets: [{ data: stCounts, backgroundColor: STATE_COLORS, borderWidth: 1 }],
  };

  const areaData = {
    labels: months,
    datasets: [{
      label: 'Tickets cerrados', data: counts, fill: true,
      borderColor: BRAND_PRIMARY, backgroundColor: BRAND_SURFACE,
      tension: 0.35, pointRadius: 4,
    }],
  };

  const hbarData = {
    labels: users,
    datasets: [{ label: 'Asignaciones', data: asgCounts, backgroundColor: BRAND_ON_VAR, borderRadius: 4 }],
  };

  return (
    <div className="p-6 space-y-6">
      <Title className="text-xl text-brand-on-surface">Dashboard de Métricas</Title>
      <Text className="text-xs text-brand-on-surface-variant">
        Actualizado: {metrics.calculatedAt ? formatDate(metrics.calculatedAt) : '—'}
      </Text>

      {/* KPI cards */}
      <Grid numItemsMd={2} numItemsLg={4} className="gap-4">
        <Card>
          <Text>Tickets cerrados (mes actual)</Text>
          <Metric>{metrics.closedByMonth.at(-1)?.count ?? 0}</Metric>
        </Card>
        <Card>
          <Text>Velocidad promedio</Text>
          <Metric>{metrics.avgVelocity.toFixed(1)} <span className="text-sm font-normal text-brand-on-surface-variant">tickets/semana</span></Metric>
        </Card>
        <Card>
          <Text>Total por estado</Text>
          <Metric>{metrics.distributionByState.reduce((s, d) => s + d.count, 0)}</Metric>
        </Card>
        <Card>
          <Text>Usuarios con asignaciones</Text>
          <Metric>{metrics.activeAssignments.length}</Metric>
        </Card>
      </Grid>

      {/* Charts */}
      <Grid numItemsMd={2} className="gap-4">
        <Card>
          <Title className="text-sm mb-4">Tickets cerrados — últimos meses</Title>
          <Bar data={barData} options={BASE_BAR_OPTS} />
        </Card>

        <Card>
          <Title className="text-sm mb-4">Distribución por estado</Title>
          <div className="flex items-center justify-center h-52">
            <Doughnut
              data={donutData}
              options={{ responsive: true, plugins: { legend: { position: 'right', labels: { font: { size: 11 }, color: BRAND_ON_VAR } } } }}
            />
          </div>
        </Card>

        <Card>
          <Title className="text-sm mb-4">Velocidad — tendencia</Title>
          <Line data={areaData} options={BASE_BAR_OPTS} />
        </Card>

        <Card>
          <Title className="text-sm mb-4">Asignaciones activas por usuario</Title>
          <Bar
            data={hbarData}
            options={{
              ...BASE_BAR_OPTS,
              indexAxis: 'y' as const,
              scales: {
                x: { grid: { color: '#e7eefe' }, ticks: { color: BRAND_ON_VAR, font: { size: 11 } } },
                y: { grid: { display: false }, ticks: { color: BRAND_ON_VAR, font: { size: 11 } } },
              },
            }}
          />
        </Card>
      </Grid>
    </div>
  );
}
