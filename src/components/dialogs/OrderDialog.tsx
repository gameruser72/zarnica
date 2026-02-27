import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ordersApi, vehiclesApi, driversApi, type Order, type Vehicle, type Driver, type OrderHistoryItem } from '@/api';
import { Loader2, History, Truck, User, Package, MapPin } from 'lucide-react';
import { OrderStatusBadge } from '@/components/StatusBadge';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface OrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string | null;
  onSuccess: () => void;
}

const STATUS_FLOW: Record<string, string[]> = {
  draft: ['new', 'cancelled'],
  new: ['in_progress', 'cancelled'],
  in_progress: ['in_transit', 'cancelled'],
  in_transit: ['delivered', 'cancelled'],
  delivered: ['completed'],
  completed: [],
  cancelled: ['draft'],
};

const STATUS_LABELS: Record<string, string> = {
  draft: 'Черновик',
  new: 'Новая',
  in_progress: 'В работе',
  in_transit: 'В пути',
  delivered: 'Доставлена',
  completed: 'Завершена',
  cancelled: 'Отменена',
};

const CARGO_TYPES = [
  { value: 'general', label: 'Общий' },
  { value: 'fragile', label: 'Хрупкий' },
  { value: 'heavy', label: 'Тяжёлый' },
  { value: 'perishable', label: 'Скоропортящийся' },
];

export function OrderDialog({ open, onOpenChange, orderId, onSuccess }: OrderDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    if (open && orderId) {
      loadData();
    }
  }, [open, orderId]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [orderRes, vehiclesRes, driversRes] = await Promise.all([
        ordersApi.getById(orderId!),
        vehiclesApi.getAvailable(),
        driversApi.getAvailable(),
      ]);
      if (orderRes.data) {
        setOrder(orderRes.data);
        setNewStatus(orderRes.data.status);
      }
      if (vehiclesRes.data) setVehicles(vehiclesRes.data);
      if (driversRes.data) setDrivers(driversRes.data);
    } catch (error) {
      console.error('Error loading order:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async () => {
    if (!order || newStatus === order.status) return;
    
    setIsSaving(true);
    try {
      await ordersApi.update(order.id, { status: newStatus });
      await loadData();
      onSuccess();
    } catch (error) {
      console.error('Error updating status:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAssign = async (vehicleId?: string, driverId?: string) => {
    if (!order) return;
    
    setIsSaving(true);
    try {
      await ordersApi.update(order.id, {
        assigned_vehicle_id: vehicleId,
        assigned_driver_id: driverId,
      });
      await loadData();
      onSuccess();
    } catch (error) {
      console.error('Error assigning:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const getAvailableNextStatuses = (currentStatus: string) => {
    return STATUS_FLOW[currentStatus] || [];
  };

  if (isLoading || !order) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-3">
              Заявка {order.order_number}
              <OrderStatusBadge status={order.status} label={STATUS_LABELS[order.status]} />
            </DialogTitle>
          </div>
        </DialogHeader>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="info">Информация</TabsTrigger>
            <TabsTrigger value="assignment">Назначение</TabsTrigger>
            <TabsTrigger value="status">Смена статуса</TabsTrigger>
            <TabsTrigger value="history">
              <History className="h-4 w-4 mr-1" />
              История
            </TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <User className="h-4 w-4" /> Клиент
                </Label>
                <div className="p-3 bg-muted rounded-lg">
                  <p className="font-medium">{order.client_name}</p>
                  <p className="text-sm text-muted-foreground">{order.client_phone}</p>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Package className="h-4 w-4" /> Груз
                </Label>
                <div className="p-3 bg-muted rounded-lg">
                  <p className="font-medium">{order.cargo_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {CARGO_TYPES.find(t => t.value === order.cargo_type)?.label} · {order.weight_kg} кг · {order.volume_m3} м³
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="h-4 w-4" /> Маршрут
              </Label>
              <div className="p-3 bg-muted rounded-lg space-y-2">
                <div>
                  <span className="text-sm text-muted-foreground">Загрузка:</span>
                  <p>{order.loading_address}</p>
                  <p className="text-sm text-muted-foreground">{order.loading_date}</p>
                </div>
                <div className="border-t pt-2">
                  <span className="text-sm text-muted-foreground">Выгрузка:</span>
                  <p>{order.unloading_address}</p>
                  {order.unloading_date && (
                    <p className="text-sm text-muted-foreground">{order.unloading_date}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Расстояние</Label>
                <p className="text-lg font-medium">{order.distance_km} км</p>
              </div>
              <div>
                <Label>Время в пути</Label>
                <p className="text-lg font-medium">{order.estimated_time || '—'}</p>
              </div>
              <div>
                <Label>Стоимость</Label>
                <p className="text-lg font-medium text-primary">{order.price.toLocaleString()} ₽</p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="assignment" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label className="flex items-center gap-2 mb-2">
                  <Truck className="h-4 w-4" /> Транспортное средство
                </Label>
                <Select
                  value={order.assigned_vehicle_id || ''}
                  onValueChange={(value) => handleAssign(value === 'none' ? undefined : value, order.assigned_driver_id)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Не назначено" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Не назначено</SelectItem>
                    {vehicles.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.brand} {v.model} ({v.license_plate}) · {v.capacity_kg} кг
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {order.vehicle_brand && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Текущее: {order.vehicle_brand} {order.vehicle_model} ({order.license_plate})
                  </p>
                )}
              </div>

              <div>
                <Label className="flex items-center gap-2 mb-2">
                  <User className="h-4 w-4" /> Водитель
                </Label>
                <Select
                  value={order.assigned_driver_id || ''}
                  onValueChange={(value) => handleAssign(order.assigned_vehicle_id, value === 'none' ? undefined : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Не назначен" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Не назначен</SelectItem>
                    {drivers.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name} · рейтинг {d.rating}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {order.driver_name && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Текущий: {order.driver_name}
                  </p>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="status" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label>Текущий статус</Label>
                <div className="mt-2">
                  <OrderStatusBadge status={order.status} label={STATUS_LABELS[order.status]} />
                </div>
              </div>

              <div>
                <Label>Сменить статус на</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {newStatus !== order.status && (
                <div className="space-y-2">
                  <Label>Примечание к смене статуса</Label>
                  <Input
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Причина смены статуса..."
                  />
                </div>
              )}

              <Button
                onClick={handleStatusChange}
                disabled={newStatus === order.status || isSaving}
                className="w-full"
              >
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Обновить статус
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="history">
            <ScrollArea className="h-[300px]">
              <div className="space-y-3">
                {order.history?.map((item: OrderHistoryItem, idx: number) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {item.status_from && (
                          <>
                            <span className="text-sm text-muted-foreground">
                              {STATUS_LABELS[item.status_from]}
                            </span>
                            <span>→</span>
                          </>
                        )}
                        <span className="text-sm font-medium">
                          {STATUS_LABELS[item.status_to]}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.changed_by_name || 'Система'} · {format(new Date(item.created_at), 'dd MMM yyyy HH:mm', { locale: ru })}
                      </p>
                      {item.notes && (
                        <p className="text-sm mt-1">{item.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
                {(!order.history || order.history.length === 0) && (
                  <p className="text-center text-muted-foreground py-8">Нет записей в истории</p>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Закрыть
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
