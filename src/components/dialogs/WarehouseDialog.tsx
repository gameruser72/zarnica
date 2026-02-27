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
import { warehouseApi, ordersApi, type WarehouseItem, type Order } from '@/api';
import { Loader2 } from 'lucide-react';

interface WarehouseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: WarehouseItem | null;
  onSuccess: () => void;
}

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Ожидает' },
  { value: 'received', label: 'Получен' },
  { value: 'shipped', label: 'Отправлен' },
  { value: 'delivered', label: 'Доставлен' },
];

export function WarehouseDialog({ open, onOpenChange, item, onSuccess }: WarehouseDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    quantity: '',
    unit: 'шт',
    order_id: '',
    status: 'pending',
    location: '',
    notes: '',
  });

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        quantity: String(item.quantity),
        unit: item.unit,
        order_id: item.order_id || '',
        status: item.status,
        location: item.location || '',
        notes: item.notes || '',
      });
    } else {
      setFormData({
        name: '',
        quantity: '',
        unit: 'шт',
        order_id: '',
        status: 'pending',
        location: '',
        notes: '',
      });
    }
  }, [item, open]);

  const loadOrders = async () => {
    const response = await ordersApi.getAll();
    if (response.data) {
      setOrders(response.data.filter(o => o.status !== 'cancelled' && o.status !== 'completed'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const data = {
      name: formData.name,
      quantity: Number(formData.quantity) || 0,
      unit: formData.unit,
      order_id: formData.order_id || undefined,
      status: formData.status as 'pending' | 'received' | 'shipped' | 'delivered',
      location: formData.location || undefined,
      notes: formData.notes || undefined,
    };

    try {
      if (item) {
        await warehouseApi.update(item.id, data);
      } else {
        await warehouseApi.create(data);
      }
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving item:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? 'Редактирование' : 'Новая запись'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Наименование *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Офисная мебель"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Количество *</Label>
              <Input
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="10"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Единица измерения *</Label>
              <Input
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="шт, кг, м³..."
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Статус</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Расположение</Label>
              <Input
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Сектор A-12"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Связанная заявка</Label>
            <Select
              value={formData.order_id}
              onValueChange={(value) => setFormData({ ...formData, order_id: value === 'none' ? '' : value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Не связана" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Не связана</SelectItem>
                {orders.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.order_number} - {o.client_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Примечания</Label>
            <Input
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Дополнительная информация..."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {item ? 'Сохранить' : 'Создать'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
