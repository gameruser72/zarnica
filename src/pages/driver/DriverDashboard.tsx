import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ordersApi, driversApi, routesApi, type Order, type Driver } from '@/api';
import { MapPin, Phone, Package, Navigation, CheckCircle, Truck, User, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

const STATUS_FLOW: Record<string, { next: string; label: string; color: string }> = {
  in_progress: { next: 'in_transit', label: 'В пути', color: 'bg-blue-500' },
  in_transit: { next: 'delivered', label: 'Доставлено', color: 'bg-green-500' },
  delivered: { next: 'completed', label: 'Завершить', color: 'bg-primary' },
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Ожидает',
  in_progress: 'Загрузка',
  in_transit: 'В пути',
  delivered: 'Доставлено',
  completed: 'Завершён',
};

export default function DriverDashboard() {
  const { user } = useAuth();
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [driver, setDriver] = useState<Driver | null>(null);
  const [activeTab, setActiveTab] = useState<'my' | 'available'>('my');
  const [takeDialogOpen, setTakeDialogOpen] = useState(false);
  const [orderToTake, setOrderToTake] = useState<Order | null>(null);

  useEffect(() => {
    loadDriverProfile();
  }, []);

  useEffect(() => {
    if (driver) {
      loadOrders();
      const interval = setInterval(loadOrders, 30000);
      return () => clearInterval(interval);
    }
  }, [driver]);

  const loadDriverProfile = async () => {
    try {
      const response = await driversApi.getCurrentDriver();
      if (response.data) {
        setDriver(response.data);
      } else {
        setIsLoading(false);
        toast.error('Профиль водителя не найден. Обратитесь к администратору.');
      }
    } catch (error) {
      console.error('Failed to load driver profile:', error);
      setIsLoading(false);
      toast.error('Не удалось загрузить профиль водителя');
    }
  };

  const loadOrders = async () => {
    if (!driver) return;
    
    try {
      const myResponse = await ordersApi.getAll({ status: 'in_progress,in_transit,delivered' });
      if (myResponse.data) {
        const assigned = myResponse.data.filter(
          (o) => o.assigned_driver_id === driver.id
        );
        setMyOrders(assigned);
        if (assigned.length > 0 && !selectedOrder) {
          setSelectedOrder(assigned[0]);
        }
      }

      const availableResponse = await ordersApi.getAll({ status: 'pending' });
      if (availableResponse.data) {
        setAvailableOrders(availableResponse.data);
      }
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (order: Order) => {
    const flow = STATUS_FLOW[order.status];
    if (!flow) return;

    try {
      await ordersApi.update(order.id, { status: flow.next });
      toast.success(`Статус изменён: ${STATUS_LABELS[flow.next]}`);
      loadOrders();
      const updated = { ...order, status: flow.next };
      setSelectedOrder(updated);
    } catch (error) {
      toast.error('Ошибка при изменении статуса');
    }
  };

  const handleTakeOrder = async () => {
    if (!orderToTake || !driver) return;

    try {
      await ordersApi.update(orderToTake.id, {
        assigned_driver_id: driver.id,
        assigned_vehicle_id: driver.vehicle_id,
        status: 'in_progress',
      });

      if (driver.vehicle_id) {
        await routesApi.create({
          order_id: orderToTake.id,
          driver_id: driver.id,
          vehicle_id: driver.vehicle_id,
          status: 'planned',
        });
      }

      toast.success('Рейс назначен вам!');
      setTakeDialogOpen(false);
      setOrderToTake(null);
      setActiveTab('my');
      loadOrders();
    } catch (error) {
      console.error('Take order error:', error);
      toast.error('Ошибка при назначении рейса');
    }
  };

  const openTakeDialog = (order: Order) => {
    setOrderToTake(order);
    setTakeDialogOpen(true);
  };

  const openNavigation = (address: string) => {
    const url = `https://yandex.ru/maps/?text=${encodeURIComponent(address)}`;
    window.open(url, '_blank');
  };

  const callClient = (phone: string) => {
    window.location.href = `tel:${phone}`;
  };

  const currentOrders = activeTab === 'my' ? myOrders : availableOrders;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4">
        <Truck className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">Профиль водителя не найден</h2>
        <p className="text-muted-foreground text-center">Обратитесь к администратору для создания профиля</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0">
      <header className="lg:hidden flex items-center justify-between h-14 px-4 bg-card border-b border-border sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <Truck className="h-5 w-5 text-primary" />
          <span className="font-semibold">Мои рейсы</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{user?.name}</span>
        </div>
      </header>

      <header className="hidden lg:flex items-center justify-between h-16 px-6 bg-card border-b border-border sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Truck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold">Водитель: {user?.name}</h1>
            <p className="text-sm text-muted-foreground">{myOrders.length} активных рейсов</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={loadOrders}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Обновить
        </Button>
      </header>

      <div className="p-4 lg:p-6 max-w-7xl mx-auto">

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('my')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'my'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            Мои рейсы ({myOrders.length})
          </button>
          <button
            onClick={() => setActiveTab('available')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'available'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            Свободные ({availableOrders.length})
          </button>
        </div>

        {currentOrders.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              {activeTab === 'my' ? 'Нет активных рейсов' : 'Нет свободных рейсов'}
            </h2>
            <p className="text-muted-foreground">
              {activeTab === 'my' 
                ? 'Ожидайте назначения от диспетчера или возьмите рейс сами' 
                : 'Все рейсы распределены'}
            </p>
            {activeTab === 'my' && availableOrders.length > 0 && (
              <Button className="mt-4" onClick={() => setActiveTab('available')}>
                <Plus className="h-4 w-4 mr-2" />
                Взять рейс
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold lg:hidden">
                {activeTab === 'my' ? 'Активные заказы' : 'Свободные заказы'}
              </h2>
              {currentOrders.map((order) => (
                <Card
                  key={order.id}
                  className={`cursor-pointer transition-all ${
                    selectedOrder?.id === order.id ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => setSelectedOrder(order)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{order.order_number}</CardTitle>
                      <Badge 
                        variant={activeTab === 'my' ? 'default' : 'secondary'}
                        className={
                          order.status === 'in_transit'
                            ? 'bg-blue-100 text-blue-700'
                            : order.status === 'delivered'
                            ? 'bg-green-100 text-green-700'
                            : order.status === 'pending'
                            ? 'bg-gray-100 text-gray-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }
                      >
                        {STATUS_LABELS[order.status] || order.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{order.loading_address}</p>
                        <p className="text-xs text-muted-foreground">→ {order.unloading_address}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{order.cargo_name} ({order.weight_kg} кг)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{order.client_name}</span>
                    </div>
                    {activeTab === 'available' && (
                      <Button 
                        size="sm" 
                        className="w-full mt-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          openTakeDialog(order);
                        }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Взять рейс
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {selectedOrder && (
              <div className="space-y-4">
                <Card className="lg:sticky lg:top-24">
                  <CardHeader>
                    <CardTitle>Детали заказа</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                          <MapPin className="h-4 w-4 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Загрузка</p>
                          <p className="text-sm">{selectedOrder.loading_address}</p>
                          <p className="text-xs text-muted-foreground">{selectedOrder.loading_date}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openNavigation(selectedOrder.loading_address)}
                        >
                          <Navigation className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <MapPin className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Выгрузка</p>
                          <p className="text-sm">{selectedOrder.unloading_address}</p>
                          <p className="text-xs text-muted-foreground">{selectedOrder.unloading_date || '—'}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openNavigation(selectedOrder.unloading_address)}
                        >
                          <Navigation className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm font-medium mb-2">Клиент</p>
                      <p className="text-sm">{selectedOrder.client_name}</p>
                      {selectedOrder.client_phone && (
                        <Button
                          size="sm"
                          variant="link"
                          className="p-0 h-auto mt-1"
                          onClick={() => callClient(selectedOrder.client_phone)}
                        >
                          <Phone className="h-4 w-4 mr-1" />
                          {selectedOrder.client_phone}
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-xs text-muted-foreground">Груз</p>
                        <p className="font-medium">{selectedOrder.cargo_name}</p>
                        <p className="text-sm">{selectedOrder.weight_kg} кг</p>
                      </div>
                      <div className="p-3 bg-muted rounded-lg">
                        <p className="text-xs text-muted-foreground">Расстояние</p>
                        <p className="font-medium">{selectedOrder.distance_km} км</p>
                        <p className="text-sm">{selectedOrder.estimated_time}</p>
                      </div>
                    </div>

                    {activeTab === 'my' && STATUS_FLOW[selectedOrder.status] && (
                      <Button
                        className={`w-full h-12 text-lg ${STATUS_FLOW[selectedOrder.status].color} hover:opacity-90`}
                        onClick={() => handleStatusChange(selectedOrder)}
                      >
                        <CheckCircle className="h-5 w-5 mr-2" />
                        {STATUS_FLOW[selectedOrder.status].label}
                      </Button>
                    )}

                    {activeTab === 'my' && selectedOrder.status === 'completed' && (
                      <div className="text-center p-4 bg-green-100 rounded-lg">
                        <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                        <p className="font-medium text-green-800">Рейс завершён</p>
                      </div>
                    )}

                    {activeTab === 'available' && (
                      <Button
                        className="w-full h-12 text-lg"
                        onClick={() => openTakeDialog(selectedOrder)}
                      >
                        <Plus className="h-5 w-5 mr-2" />
                        Взять этот рейс
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog open={takeDialogOpen} onOpenChange={setTakeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Взять рейс?</DialogTitle>
          </DialogHeader>
          {orderToTake && (
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">{orderToTake.order_number}</p>
                <p className="text-sm">{orderToTake.loading_address} → {orderToTake.unloading_address}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {orderToTake.cargo_name} • {orderToTake.weight_kg} кг • {orderToTake.distance_km} км
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setTakeDialogOpen(false)}>
                  Отмена
                </Button>
                <Button className="flex-1" onClick={handleTakeOrder}>
                  <Plus className="h-4 w-4 mr-2" />
                  Взять рейс
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
