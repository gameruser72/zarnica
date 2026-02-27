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
import { vehiclesApi, type Vehicle } from '@/api';
import { Loader2 } from 'lucide-react';

interface VehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle?: Vehicle | null;
  onSuccess: () => void;
}

const VEHICLE_TYPES = ['Фургон', 'Тягач', 'Бортовой', 'Рефрижератор', 'Цистерна', 'Самосвал'];
const FUEL_TYPES = ['Бензин', 'Дизель', 'Газ', 'Электро', 'Гибрид'];
const STATUS_OPTIONS = [
  { value: 'active', label: 'Активен' },
  { value: 'repair', label: 'В ремонте' },
  { value: 'inactive', label: 'Не активен' },
];

export function VehicleDialog({ open, onOpenChange, vehicle, onSuccess }: VehicleDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    license_plate: '',
    type: '',
    capacity_kg: '',
    volume_m3: '',
    fuel_type: 'Дизель',
    fuel_consumption: '',
    status: 'active',
    current_mileage: '',
    next_maintenance_date: '',
  });

  useEffect(() => {
    if (vehicle) {
      setFormData({
        brand: vehicle.brand,
        model: vehicle.model,
        year: vehicle.year,
        license_plate: vehicle.license_plate,
        type: vehicle.type,
        capacity_kg: String(vehicle.capacity_kg),
        volume_m3: String(vehicle.volume_m3),
        fuel_type: vehicle.fuel_type,
        fuel_consumption: String(vehicle.fuel_consumption),
        status: vehicle.status,
        current_mileage: String(vehicle.current_mileage),
        next_maintenance_date: vehicle.next_maintenance_date || '',
      });
    } else {
      setFormData({
        brand: '',
        model: '',
        year: new Date().getFullYear(),
        license_plate: '',
        type: '',
        capacity_kg: '',
        volume_m3: '',
        fuel_type: 'Дизель',
        fuel_consumption: '',
        status: 'active',
        current_mileage: '',
        next_maintenance_date: '',
      });
    }
  }, [vehicle, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const data = {
      brand: formData.brand,
      model: formData.model,
      year: Number(formData.year),
      license_plate: formData.license_plate,
      type: formData.type,
      capacity_kg: Number(formData.capacity_kg) || 0,
      volume_m3: Number(formData.volume_m3) || 0,
      fuel_type: formData.fuel_type,
      fuel_consumption: Number(formData.fuel_consumption) || 0,
      status: formData.status as 'active' | 'repair' | 'inactive',
      current_mileage: Number(formData.current_mileage) || 0,
      next_maintenance_date: formData.next_maintenance_date || undefined,
    };

    try {
      if (vehicle) {
        await vehiclesApi.update(vehicle.id, data);
      } else {
        await vehiclesApi.create(data);
      }
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving vehicle:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{vehicle ? 'Редактирование ТС' : 'Новое транспортное средство'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Марка *</Label>
              <Input
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                placeholder="ГАЗ"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Модель *</Label>
              <Input
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="Газель Next"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Год выпуска *</Label>
              <Input
                type="number"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Гос. номер *</Label>
              <Input
                value={formData.license_plate}
                onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
                placeholder="А123БВ777"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Тип ТС *</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => setFormData({ ...formData, type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Выберите тип" />
                </SelectTrigger>
                <SelectContent>
                  {VEHICLE_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Грузоподъёмность (кг)</Label>
              <Input
                type="number"
                value={formData.capacity_kg}
                onChange={(e) => setFormData({ ...formData, capacity_kg: e.target.value })}
                placeholder="1500"
              />
            </div>
            <div className="space-y-2">
              <Label>Объём (м³)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.volume_m3}
                onChange={(e) => setFormData({ ...formData, volume_m3: e.target.value })}
                placeholder="12"
              />
            </div>
            <div className="space-y-2">
              <Label>Тип топлива</Label>
              <Select
                value={formData.fuel_type}
                onValueChange={(value) => setFormData({ ...formData, fuel_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FUEL_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Расход (л/100км)</Label>
              <Input
                type="number"
                step="0.1"
                value={formData.fuel_consumption}
                onChange={(e) => setFormData({ ...formData, fuel_consumption: e.target.value })}
                placeholder="12.5"
              />
            </div>
            <div className="space-y-2">
              <Label>Пробег (км)</Label>
              <Input
                type="number"
                value={formData.current_mileage}
                onChange={(e) => setFormData({ ...formData, current_mileage: e.target.value })}
                placeholder="45000"
              />
            </div>
            <div className="space-y-2">
              <Label>Следующее ТО</Label>
              <Input
                type="date"
                value={formData.next_maintenance_date}
                onChange={(e) => setFormData({ ...formData, next_maintenance_date: e.target.value })}
              />
            </div>
          </div>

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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {vehicle ? 'Сохранить' : 'Создать'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
