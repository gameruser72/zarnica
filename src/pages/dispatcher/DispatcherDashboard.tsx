import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ordersApi, driversApi, routesApi, type Order, type Driver, type Route } from '@/api';
import { Package, Truck, Users, Navigation, Bell, LogOut, MapPin, Phone, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ожидает',
  in_progress: 'Загрузка',
  in_transit: 'В пути',
  delivered: 'Доставлено',
  completed: 'Завершён',
  cancelled: 'Отменён',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-700',
  in_progress: 'bg-yellow-100 text-yellow-700',
  in_transit: 'bg-blue-100 text-blue-700',
  delivered: 'bg-green-100 text-green-700',
  completed: 'bg-gray-100 text-gray-500',
  cancelled: 'bg-red-100 text-red-700',
};

export default function DispatcherDashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    activeOrders: 0,
    onTheRoad: 0,
    driversAvailable: 0,
    vehiclesAvailable: 0,
  });
  const [activeRoutes, setActiveRoutes] = useState<Route[]>([]);
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [ordersRes, driversRes, routesRes] = await Promise.all([
        ordersApi.getAll(),
        driversApi.getAll(),
        routesApi.getActive(),
      ]);

      if (ordersRes.data) {
        const active = ordersRes.data.filter(
          (o) => ['in_progress', 'in_transit', 'delivered'].includes(o.status)
        );
        const onRoad = ordersRes.data.filter((o) => o.status === 'in_transit');
        const pending = ordersRes.data.filter((o) => o.status === 'pending');
        
        setStats((prev) => ({
          ...prev,
          activeOrders: active.length,
          onTheRoad: onRoad.length,
        }));
        setPendingOrders(pending.slice(0, 5));
      }

      if (driversRes.data) {
        const available = driversRes.data.filter((d) => d.status === 'available');
        setDrivers(driversRes.data);
        setStats((prev) => ({
          ...prev,
          driversAvailable: available.length,
        }));
      }

      if (routesRes.data) {
        setActiveRoutes(routesRes.data);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartRoute = async (orderId: string, driverId: string, vehicleId: string) => {
    try {
      await ordersApi.update(orderId, {
        status: 'in_transit',
        assigned_driver_id: driverId,
      });

      await routesApi.create({
        order_id: orderId,
        driver_id: driverId,
        vehicle_id: vehicleId,
        status: 'active',
      });

      toast.success('Маршрут запущен');
      loadData();
    } catch (error) {
      toast.error('Ошибка при запуске маршрута');
    }
  };

  const handleAssignDriver = async (orderId: string, driverId: string) => {
    try {
      const driver = drivers.find((d) => d.id === driverId);
      await ordersApi.update(orderId, {
        assigned_driver_id: driverId,
        assigned_vehicle_id: driver?.vehicle_id || undefined,
        status: 'in_progress',
      });
      toast.success('Водитель назначен');
      loadData();
    } catch (error) {
      toast.error('Ошибка при назначении');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between h-16 px-4 lg:px-6 bg-card border-b border-border sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Navigation className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold">Диспетчерская</h1>
            <p className="text-xs text-muted-foreground">{user?.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon">
            <Bell className="h-5 w-5" />
          </Button>
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Выйти</span>
          </Button>
        </div>
      </header>

      <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Активные заказы</p>
                  <p className="text-2xl font-bold">{stats.activeOrders}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Package className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">В пути</p>
                  <p className="text-2xl font-bold">{stats.onTheRoad}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <Navigation className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Свободные водители</p>
                  <p className="text-2xl font-bold">{stats.driversAvailable}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <Users className="h-5 w-5 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Ожидают назначения</p>
                  <p className="text-2xl font-bold">{pendingOrders.length}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                  <Truck className="h-5 w-5 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Заказы ожидают назначения
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingOrders.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Нет ожидающих заказов</p>
              ) : (
                pendingOrders.map((order) => (
                  <div
                    key={order.id}
                    className="p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{order.order_number}</span>
                      <Badge variant="outline">{STATUS_LABELS[order.status]}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mb-2">
                      <MapPin className="h-3 w-3 inline mr-1" />
                      {order.loading_address} → {order.unloading_address}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">{order.client_name}</span>
                      <div className="flex gap-1">
                        {drivers
                          .filter((d) => d.status === 'available')
                          .slice(0, 3)
                          .map((driver) => (
                            <Button
                              key={driver.id}
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs"
                              onClick={() => handleAssignDriver(order.id, driver.id)}
                            >
                              {driver.name.split(' ')[0]}
                            </Button>
                          ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Navigation className="h-5 w-5 text-primary" />
                Активные маршруты
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeRoutes.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Нет активных маршрутов</p>
              ) : (
                activeRoutes.map((route) => (
                  <div key={route.id} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{route.order_number}</span>
                      <Badge
                        className={
                          route.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }
                      >
                        {route.status === 'active' ? 'В пути' : 'Пауза'}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground mb-2">
                      <div>
                        <span className="text-xs">Водитель:</span>
                        <p className="font-medium text-foreground">{route.driver_name}</p>
                      </div>
                      <div>
                        <span className="text-xs">Транспорт:</span>
                        <p className="font-medium text-foreground">{route.vehicle_info}</p>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Начало: {new Date(route.start_time).toLocaleTimeString('ru-RU', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Быстрые действия</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
              <a href="/orders">
                <Package className="h-5 w-5" />
                <span>Заказы</span>
              </a>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
              <a href="/drivers">
                <Users className="h-5 w-5" />
                <span>Водители</span>
              </a>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
              <a href="/transport">
                <Truck className="h-5 w-5" />
                <span>Транспорт</span>
              </a>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
              <a href="/routes">
                <Navigation className="h-5 w-5" />
                <span>Маршруты</span>
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
