import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { StatCard } from '@/components/StatCard';
import { OrderStatusBadge } from '@/components/StatusBadge';
import { Truck, Users, ClipboardList, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { settingsApi, ordersApi, type DashboardStats, type Order } from '@/api';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, ordersRes] = await Promise.all([
        settingsApi.getDashboardStats(),
        ordersApi.getAll({ limit: 5 })
      ]);

      if (statsRes.data) {
        setStats(statsRes.data);
      }
      if (ordersRes.data) {
        setOrders(ordersRes.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const today = new Date();
  const greeting = today.getHours() < 12 ? 'Доброе утро' : today.getHours() < 18 ? 'Добрый день' : 'Добрый вечер';
  const dateStr = today.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' });

  const getOrderStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      draft: 'Черновик',
      new: 'Новая',
      in_progress: 'В работе',
      in_transit: 'В пути',
      delivered: 'Доставлена',
      completed: 'Завершена',
      cancelled: 'Отменена'
    };
    return labels[status] || status;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeOrders = orders.filter(o => ['in_progress', 'in_transit', 'new'].includes(o.status));

  return (
    <div>
      <MobileHeader title="Главная" />
      <div className="lg:hidden px-4 py-4 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-foreground">{greeting}, {user?.name?.split(' ')[0]}! 👋</h2>
          <p className="text-sm text-muted-foreground capitalize">{dateStr}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard icon={<ClipboardList className="h-5 w-5" />} label="Рейсов" value={stats?.orders.active_orders || 0} />
          <StatCard icon={<Truck className="h-5 w-5" />} label="ТС активно" value={stats?.vehicles.active_vehicles || 0} />
          <StatCard icon={<ClipboardList className="h-5 w-5" />} label="Заявок" value={stats?.orders.new_count || 0} />
          <StatCard icon={<AlertTriangle className="h-5 w-5" />} label="Просрочено" value={stats?.alerts.length || 0} />
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">Ближайшие рейсы</h3>
            <Link to="/orders" className="text-sm text-primary font-medium flex items-center gap-1">
              Все <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {activeOrders.slice(0, 3).map(order => (
              <div key={order.id} className="mobile-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-foreground">{order.order_number}</span>
                  <OrderStatusBadge status={order.status} label={getOrderStatusLabel(order.status)} />
                </div>
                <p className="text-sm text-muted-foreground">{order.loading_address.split(',')[0]}</p>
                <p className="text-sm text-foreground">→ {order.unloading_address.split(',')[0]}</p>
                <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                  <span>{order.cargo_name} · {order.weight_kg} кг</span>
                  <span>{order.distance_km} км</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {stats?.alerts && stats.alerts.length > 0 && (
          <div>
            <h3 className="font-semibold text-foreground mb-3">⚠️ Требуют внимания</h3>
            <div className="space-y-2">
              {stats.alerts.slice(0, 3).map((alert) => (
                <div key={alert.id} className="mobile-card flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                    alert.alert_type === 'maintenance' ? 'bg-warning' : 'bg-destructive'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-foreground">{alert.alert_title}</p>
                    <p className="text-xs text-muted-foreground">
                      {alert.brand ? `${alert.brand} ${alert.model} (${alert.license_plate})` : alert.name}
                      {alert.next_maintenance_date && ` · ТО: ${alert.next_maintenance_date}`}
                      {alert.license_expiry && ` · До: ${alert.license_expiry}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <DesktopHeader title="Главная панель" />
      <div className="hidden lg:block p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">{greeting}, {user?.name}!</h2>
            <p className="text-sm text-muted-foreground capitalize">{dateStr}</p>
          </div>
          <Link
            to="/orders/create"
            className="h-10 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            + Новая заявка
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <StatCard icon={<ClipboardList className="h-5 w-5" />} label="Всего рейсов" value={stats?.orders.total_orders || 0} trend="+12%" />
          <StatCard icon={<Truck className="h-5 w-5" />} label="Транспорт" value={stats?.vehicles.total_vehicles || 0} />
          <StatCard icon={<Users className="h-5 w-5" />} label="Водителей" value={stats?.drivers.total_drivers || 0} />
          <StatCard icon={<ClipboardList className="h-5 w-5" />} label="Активных заявок" value={stats?.orders.active_orders || 0} />
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 bg-card rounded-2xl border border-border p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Последние заявки</h3>
              <Link to="/orders" className="text-sm text-primary font-medium">Все заявки →</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 text-muted-foreground font-medium">№</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Клиент</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Маршрут</th>
                    <th className="text-left py-2 text-muted-foreground font-medium">Статус</th>
                    <th className="text-right py-2 text-muted-foreground font-medium">Сумма</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map(order => (
                    <tr key={order.id} className="border-b border-border/50 hover:bg-accent/50">
                      <td className="py-3 font-medium text-foreground">{order.order_number}</td>
                      <td className="py-3 text-foreground">{order.client_name}</td>
                      <td className="py-3 text-muted-foreground">
                        {order.loading_address.split(',')[0]} → {order.unloading_address.split(',')[0]}
                      </td>
                      <td className="py-3">
                        <OrderStatusBadge status={order.status} label={getOrderStatusLabel(order.status)} />
                      </td>
                      <td className="py-3 text-right font-medium text-foreground">{order.price.toLocaleString()} ₽</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border p-5">
            <h3 className="font-semibold text-foreground mb-4">⚠️ Требуют внимания</h3>
            <div className="space-y-3">
              {stats?.alerts.map((alert, i) => (
                <div key={alert.id} className={`flex items-start gap-3 p-3 rounded-lg border ${
                  alert.alert_type === 'maintenance' 
                    ? 'bg-warning/5 border-warning/10' 
                    : 'bg-destructive/5 border-destructive/10'
                }`}>
                  <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                    alert.alert_type === 'maintenance' ? 'bg-warning' : 'bg-destructive'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-foreground">{alert.alert_title}</p>
                    <p className="text-xs text-muted-foreground">
                      {alert.brand ? `${alert.brand} ${alert.model}` : alert.name}
                      {alert.license_plate && ` (${alert.license_plate})`}
                      {alert.next_maintenance_date && ` — ${alert.next_maintenance_date}`}
                      {alert.license_expiry && ` — ${alert.license_expiry}`}
                    </p>
                  </div>
                </div>
              ))}
              {(!stats?.alerts || stats.alerts.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-4">Нет уведомлений</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
