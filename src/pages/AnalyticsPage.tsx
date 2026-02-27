import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { StatCard } from '@/components/StatCard';
import { ordersApi, settingsApi, type OrderStats, type DashboardStats } from '@/api';
import { BarChart3, TrendingUp, Truck, Users, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const weeklyData = [
  { name: 'Пн', рейсы: 12 },
  { name: 'Вт', рейсы: 19 },
  { name: 'Ср', рейсы: 15 },
  { name: 'Чт', рейсы: 22 },
  { name: 'Пт', рейсы: 18 },
  { name: 'Сб', рейсы: 8 },
  { name: 'Вс', рейсы: 3 },
];

const COLORS = ['hsl(221, 83%, 53%)', 'hsl(160, 84%, 39%)', 'hsl(38, 92%, 50%)', 'hsl(0, 84%, 60%)', 'hsl(215, 16%, 47%)'];

export default function AnalyticsPage() {
  const [orderStats, setOrderStats] = useState<OrderStats | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setIsLoading(true);
    try {
      const [orderStatsRes, dashboardRes] = await Promise.all([
        ordersApi.getStats(),
        settingsApi.getDashboardStats()
      ]);
      if (orderStatsRes.data) {
        setOrderStats(orderStatsRes.data);
      }
      if (dashboardRes.data) {
        setDashboardStats(dashboardRes.data);
      }
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const statusData = [
    { name: 'В пути', value: orderStats?.in_transit_count || 0 },
    { name: 'В работе', value: orderStats?.in_progress_count || 0 },
    { name: 'Завершены', value: orderStats?.completed_count || 0 },
    { name: 'Новые', value: orderStats?.new_count || 0 },
    { name: 'Отменены', value: orderStats?.cancelled_count || 0 },
  ].filter(item => item.value > 0);

  if (isLoading) {
    return (
      <div>
        <MobileHeader title="Аналитика" />
        <DesktopHeader title="Отчёты и аналитика" />
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <MobileHeader title="Аналитика" />
      <DesktopHeader title="Отчёты и аналитика" />

      <div className="px-4 lg:px-6 py-4 lg:py-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Выручка" value={`${((orderStats?.total_revenue || 0) / 1000).toFixed(0)}K ₽`} trend="+15%" />
          <StatCard icon={<BarChart3 className="h-5 w-5" />} label="Рейсов всего" value={orderStats?.total || 0} />
          <StatCard icon={<Truck className="h-5 w-5" />} label="Загруженность ТС" value={`${Math.round((dashboardStats?.vehicles.active_vehicles || 0) / (dashboardStats?.vehicles.total_vehicles || 1) * 100)}%`} />
          <StatCard icon={<Users className="h-5 w-5" />} label="Эффективность" value="92%" trend="+3%" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold text-foreground mb-4">Загруженность за неделю</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'hsl(215, 16%, 47%)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(215, 16%, 47%)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(0, 0%, 100%)',
                    border: '1px solid hsl(214, 32%, 91%)',
                    borderRadius: '8px',
                    fontSize: '13px',
                  }}
                />
                <Bar dataKey="рейсы" fill="hsl(221, 83%, 53%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold text-foreground mb-4">Статусы заявок</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                  {statusData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1 mt-2">
              {statusData.map((entry, i) => (
                <div key={entry.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-muted-foreground">{entry.name}</span>
                  </span>
                  <span className="font-medium text-foreground">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
