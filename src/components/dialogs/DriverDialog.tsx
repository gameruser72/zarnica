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
import { Checkbox } from '@/components/ui/checkbox';
import { driversApi, vehiclesApi, type Driver, type Vehicle } from '@/api';
import { Loader2 } from 'lucide-react';

interface DriverDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver?: Driver | null;
  onSuccess: () => void;
}

const LICENSE_CATEGORIES = ['B', 'C', 'CE', 'D', 'DE'];
const STATUS_OPTIONS = [
  { value: 'available', label: 'Свободен' },
  { value: 'on_route', label: 'В рейсе' },
  { value: 'day_off', label: 'Выходной' },
  { value: 'sick', label: 'Больничный' },
];

export function DriverDialog({ open, onOpenChange, driver, onSuccess }: DriverDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    license_number: '',
    license_categories: [] as string[],
    license_expiry: '',
    status: 'available',
    vehicle_id: '',
    rating: '5.0',
    total_trips: '0',
  });

  useEffect(() => {
    loadVehicles();
  }, []);

  useEffect(() => {
    if (driver) {
      setFormData({
        name: driver.name,
        phone: driver.phone,
        email: driver.email || '',
        license_number: driver.license_number,
        license_categories: driver.license_categories.split(','),
        license_expiry: driver.license_expiry,
        status: driver.status,
        vehicle_id: driver.vehicle_id || 'none',
        rating: String(driver.rating),
        total_trips: String(driver.total_trips),
      });
    } else {
      setFormData({
        name: '',
        phone: '',
        email: '',
        license_number: '',
        license_categories: [],
        license_expiry: '',
        status: 'available',
        vehicle_id: '',
        rating: '5.0',
        total_trips: '0',
      });
    }
  }, [driver, open]);

  const loadVehicles = async () => {
    const response = await vehiclesApi.getAll();
    if (response.data) {
      setVehicles(response.data.filter(v => v.status === 'active'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const data = {
      name: formData.name,
      phone: formData.phone,
      email: formData.email || undefined,
      license_number: formData.license_number,
      license_categories: formData.license_categories,
      license_expiry: formData.license_expiry,
      status: formData.status as 'available' | 'on_route' | 'day_off' | 'sick',
      vehicle_id: formData.vehicle_id || undefined,
      rating: Number(formData.rating) || 5,
      total_trips: Number(formData.total_trips) || 0,
    };

    try {
      if (driver) {
        await driversApi.update(driver.id, data);
      } else {
        await driversApi.create(data);
      }
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving driver:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCategory = (category: string) => {
    setFormData(prev => ({
      ...prev,
      license_categories: prev.license_categories.includes(category)
        ? prev.license_categories.filter(c => c !== category)
        : [...prev.license_categories, category],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{driver ? 'Редактирование водителя' : 'Новый водитель'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>ФИО *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Иванов Иван Иванович"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Телефон *</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+7(999)123-45-67"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="driver@zarnica.ru"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Номер ВУ *</Label>
              <Input
                value={formData.license_number}
                onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                placeholder="77 12 345678"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Срок действия ВУ *</Label>
              <Input
                type="date"
                value={formData.license_expiry}
                onChange={(e) => setFormData({ ...formData, license_expiry: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Категории ВУ</Label>
            <div className="flex gap-4 flex-wrap">
              {LICENSE_CATEGORIES.map((cat) => (
                <label key={cat} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={formData.license_categories.includes(cat)}
                    onCheckedChange={() => toggleCategory(cat)}
                  />
                  <span className="text-sm">{cat}</span>
                </label>
              ))}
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
              <Label>Закреплённое ТС</Label>
              <Select
                value={formData.vehicle_id}
                onValueChange={(value) => setFormData({ ...formData, vehicle_id: value === 'none' ? '' : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Не назначено" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Не назначено</SelectItem>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.brand} {v.model} ({v.license_plate})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Рейтинг</Label>
              <Input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={formData.rating}
                onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Всего рейсов</Label>
              <Input
                type="number"
                value={formData.total_trips}
                onChange={(e) => setFormData({ ...formData, total_trips: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {driver ? 'Сохранить' : 'Создать'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
