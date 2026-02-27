import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { OrderStatusBadge } from '@/components/StatusBadge';
import { ordersApi, driversApi, routesApi, type Order, type OrderStatus, type Driver } from '@/api';
import { Plus, ArrowRight, Search, Eye, Trash2, Play, UserCircle, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OrderDialog } from '@/components/dialogs/OrderDialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

const statusFilters: { key: 'all' | OrderStatus; label: string; color?: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'new', label: 'Новые', color: 'bg-blue-100 text-blue-700' },
  { key: 'in_progress', label: 'В работе', color: 'bg-yellow-100 text-yellow-700' },
  { key: 'in_transit', label: 'В пути', color: 'bg-orange-100 text-orange-700' },
  { key: 'delivered', label: 'Доставлены', color: 'bg-green-100 text-green-700' },
  { key: 'completed', label: 'Завершённые', color: 'bg-gray-100 text-gray-700' },
  { key: 'cancelled', label: 'Отменённые', color: 'bg-red-100 text-red-700' },
];

const getOrderStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    draft: 'Черновик',
    new: 'Новая',
    pending: 'Ожидает',
    in_progress: 'В работе',
    in_transit: 'В пути',
    delivered: 'Доставлена',
    completed: 'Завершена',
    cancelled: 'Отменена'
  };
  return labels[status] || status;
};

export default function OrdersPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isDispatcher = user?.role === 'dispatcher';
  const canManage = isAdmin || isDispatcher;

  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);

  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [orderToAssign, setOrderToAssign] = useState<Order | null>(null);
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);

  useEffect(() => {
    loadOrders();
    loadDrivers();
  }, [filter]);

  useEffect(() => {
    let filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(o => 
        o.order_number.toLowerCase().includes(searchLower) ||
        o.client_name.toLowerCase().includes(searchLower) ||
        o.cargo_name.toLowerCase().includes(searchLower) ||
        o.loading_address.toLowerCase().includes(searchLower)
      );
    }
    setFilteredOrders(filtered);
  }, [orders, filter, search]);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const params = filter === 'all' ? {} : { status: filter };
      const response = await ordersApi.getAll(params);
      if (response.data) {
        setOrders(response.data);
      }
    } catch (error) {
      console.error('Failed to load orders:', error);
      toast.error('Ошибка загрузки заявок');
    } finally {
      setIsLoading(false);
    }
  };

  const loadDrivers = async () => {
    try {
      const response = await driversApi.getAll();
      if (response.data) {
        setDrivers(response.data.filter(d => d.status === 'available'));
      }
    } catch (error) {
      console.error('Failed to load drivers:', error);
    }
  };

  const handleView = (orderId: string) => {
    setSelectedOrderId(orderId);
    setDialogOpen(true);
  };

  const handleDelete = (order: Order) => {
    setOrderToDelete(order);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!orderToDelete) return;
    try {
      await ordersApi.delete(orderToDelete.id);
      toast.success('Заявка удалена');
      loadOrders();
    } catch (error) {
      toast.error('Ошибка при удалении');
    } finally {
      setDeleteDialogOpen(false);
      setOrderToDelete(null);
    }
  };

  const handleAssignClick = (order: Order) => {
    setOrderToAssign(order);
    setAssignDialogOpen(true);
  };

  const handleAssignDriver = async (driver: Driver) => {
    if (!orderToAssign) return;
    
    try {
      await ordersApi.update(orderToAssign.id, {
        assigned_driver_id: driver.id,
        assigned_vehicle_id: driver.vehicle_id || undefined,
        status: 'in_progress',
      });

      if (driver.vehicle_id) {
        await routesApi.create({
          order_id: orderToAssign.id,
          driver_id: driver.id,
          vehicle_id: driver.vehicle_id,
          status: 'planned',
        });
      }

      toast.success(`Водитель ${driver.name} назначен`);
      setAssignDialogOpen(false);
      setOrderToAssign(null);
      loadOrders();
    } catch (error) {
      toast.error('Ошибка при назначении водителя');
    }
  };

  const handleStartRoute = async (order: Order) => {
    if (!order.assigned_driver_id || !order.assigned_vehicle_id) {
      toast.error('Сначала назначьте водителя и транспорт');
      return;
    }

    setProcessingOrderId(order.id);
    try {
      const routesResponse = await routesApi.getActive();
      const existingRoute = routesResponse.data?.find(r => r.order_id === order.id);

      if (existingRoute && existingRoute.id) {
        await routesApi.start(existingRoute.id);
      } else {
        const createResponse = await routesApi.create({
          order_id: order.id,
          driver_id: order.assigned_driver_id,
          vehicle_id: order.assigned_vehicle_id,
          status: 'planned',
        });
        
        if (createResponse.data?.id) {
          await routesApi.start(createResponse.data.id);
        }
      }

      toast.success('Рейс запущен');
      await loadOrders();
    } catch (error) {
      console.error('Start route error:', error);
      toast.error('Ошибка при запуске рейса');
    } finally {
      setProcessingOrderId(null);
    }
  };

  const getRevenue = () => {
    return filteredOrders
      .filter(o => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.price, 0);
  };

  return (
    <div>
      <MobileHeader title="Заявки" />
      <DesktopHeader title="Заявки на перевозки" />
      <div className="lg:hidden px-4 py-4 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {statusFilters.map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === f.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="text-sm text-muted-foreground">
          Найдено: {filteredOrders.length} · Выручка: {getRevenue().toLocaleString()} ₽
        </div>

        {filteredOrders.map(order => (
          <div key={order.id} className="mobile-card" onClick={() => handleView(order.id)}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-foreground">{order.order_number}</span>
              <OrderStatusBadge status={order.status} label={getOrderStatusLabel(order.status)} />
            </div>
            <p className="text-sm font-medium text-foreground">{order.client_name}</p>
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
              <span className="truncate">{order.loading_address.split(',')[0]}</span>
              <ArrowRight className="h-3 w-3 shrink-0" />
              <span className="truncate">{order.unloading_address.split(',')[0]}</span>
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-muted-foreground">{order.cargo_name} · {order.weight_kg} кг</span>
              <span className="text-sm font-semibold text-foreground">{order.price.toLocaleString()} ₽</span>
            </div>
            
            {order.driver_name ? (
              <div className="text-xs text-muted-foreground mt-2 pt-2 border-t border-border">
                <span className="text-success">Водитель: {order.driver_name}</span>
              </div>
            ) : canManage && order.status === 'pending' && (
              <div className="mt-2 pt-2 border-t border-border">
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full text-xs"
                  onClick={(e) => { e.stopPropagation(); handleAssignClick(order); }}
                >
                  <UserCircle className="h-3 w-3 mr-1" /> Назначить водителя
                </Button>
              </div>
            )}

            {canManage && order.status === 'in_progress' && order.assigned_driver_id && (
              <div className="mt-2">
                <Button 
                  size="sm" 
                  className="w-full text-xs bg-success hover:bg-success/90"
                  onClick={(e) => { e.stopPropagation(); handleStartRoute(order); }}
                  disabled={processingOrderId === order.id}
                >
                  {processingOrderId === order.id ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <Play className="h-3 w-3 mr-1" />
                  )}
                  Запустить рейс
                </Button>
              </div>
            )}

            <div className="flex items-center gap-2 mt-3">
              <Button size="sm" variant="outline" className="flex-1" onClick={(e) => { e.stopPropagation(); handleView(order.id); }}>
                <Eye className="h-3 w-3 mr-1" /> Подробнее
              </Button>
              {isAdmin && (
                <Button size="sm" variant="destructive" onClick={(e) => { e.stopPropagation(); handleDelete(order); }}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
        ))}

        {canManage && (
          <Link
            to="/orders/create"
            className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-primary flex items-center justify-center shadow-lg z-40"
          >
            <Plus className="h-6 w-6 text-primary-foreground" />
          </Link>
        )}
      </div>

      <div className="hidden lg:block p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              {statusFilters.map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === f.key
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск заявок..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">
              Выручка: <span className="font-medium text-foreground">{getRevenue().toLocaleString()} ₽</span>
            </div>
            {canManage && (
              <Link
                to="/orders/create"
                className="h-10 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium flex items-center gap-2 hover:opacity-90"
              >
                <Plus className="h-4 w-4" /> Новая заявка
              </Link>
            )}
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">№ заявки</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Клиент</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Груз</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Маршрут</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Назначено</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Дата</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Статус</th>
                <th className="text-right py-3 px-4 text-muted-foreground font-medium">Сумма</th>
                <th className="text-right py-3 px-4 text-muted-foreground font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map(order => (
                <tr key={order.id} className="border-b border-border/50 hover:bg-accent/50">
                  <td className="py-3 px-4 font-medium text-foreground">{order.order_number}</td>
                  <td className="py-3 px-4 text-foreground">{order.client_name}</td>
                  <td className="py-3 px-4 text-muted-foreground">{order.cargo_name} ({order.weight_kg} кг)</td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {order.loading_address.split(',')[0]} → {order.unloading_address.split(',')[0]}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {order.driver_name ? (
                      <span className="text-xs">
                        {order.driver_name}
                        {order.vehicle_brand && <br />}
                        {order.vehicle_brand && `${order.vehicle_brand} ${order.vehicle_model}`}
                      </span>
                    ) : canManage && order.status === 'pending' ? (
                      <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => handleAssignClick(order)}>
                        <UserCircle className="h-3 w-3 mr-1" /> Назначить
                      </Button>
                    ) : (
                      <span className="text-xs text-warning">Не назначено</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">{order.loading_date}</td>
                  <td className="py-3 px-4">
                    <OrderStatusBadge status={order.status} label={getOrderStatusLabel(order.status)} />
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-foreground">{order.price.toLocaleString()} ₽</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {canManage && order.status === 'in_progress' && order.assigned_driver_id && (
                        <Button size="sm" variant="ghost" className="text-success" onClick={() => handleStartRoute(order)}>
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => handleView(order.id)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      {isAdmin && (
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(order)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <OrderDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        orderId={selectedOrderId}
        onSuccess={loadOrders}
      />

      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Назначить водителя</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {drivers.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">Нет доступных водителей</p>
            ) : (
              drivers.map(driver => (
                <div
                  key={driver.id}
                  className="p-3 border rounded-lg hover:bg-muted cursor-pointer"
                  onClick={() => handleAssignDriver(driver)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{driver.name}</p>
                      <p className="text-sm text-muted-foreground">{driver.phone}</p>
                    </div>
                    {driver.vehicle_brand && (
                      <span className="text-xs text-muted-foreground">
                        {driver.vehicle_brand} {driver.vehicle_model}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {isAdmin && (
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Удалить заявку?</AlertDialogTitle>
              <AlertDialogDescription>
                {orderToDelete && (
                  <>
                    Вы уверены, что хотите удалить заявку <strong>{orderToDelete.order_number}</strong>?
                    <br />Это действие нельзя отменить.
                  </>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDelete} className="bg-destructive">
                Удалить
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
