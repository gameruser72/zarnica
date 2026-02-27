import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ordersApi, vehiclesApi, driversApi, type Vehicle, type Driver } from '@/api';
import { Loader2 } from 'lucide-react';

export default function CreateOrderPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [form, setForm] = useState({
    clientName: '',
    clientPhone: '',
    cargoName: '',
    cargoType: 'general',
    weightKg: '',
    volumeM3: '',
    loadingAddress: '',
    unloadingAddress: '',
    loadingDate: '',
    unloadingDate: '',
    assignedVehicleId: '',
    assignedDriverId: '',
    price: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [vehiclesRes, driversRes] = await Promise.all([
        vehiclesApi.getAvailable(),
        driversApi.getAvailable()
      ]);
      if (vehiclesRes.data) setVehicles(vehiclesRes.data);
      if (driversRes.data) setDrivers(driversRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await ordersApi.create({
        client_name: form.clientName,
        client_phone: form.clientPhone,
        cargo_name: form.cargoName,
        cargo_type: form.cargoType,
        weight_kg: Number(form.weightKg) || 0,
        volume_m3: Number(form.volumeM3) || 0,
        loading_address: form.loadingAddress,
        unloading_address: form.unloadingAddress,
        loading_date: form.loadingDate,
        unloading_date: form.unloadingDate || undefined,
        assigned_vehicle_id: form.assignedVehicleId || undefined,
        assigned_driver_id: form.assignedDriverId || undefined,
        price: Number(form.price) || 0,
      });

      if (response.data) {
        navigate('/orders');
      } else {
        alert('Ошибка при создании заявки: ' + response.error);
      }
    } catch (error) {
      console.error('Create order error:', error);
      alert('Ошибка при создании заявки');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = "w-full h-11 rounded-lg border border-border bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";
  const labelClass = "block text-sm font-medium text-foreground mb-1.5";

  if (isLoading) {
    return (
      <div>
        <MobileHeader title="Новая заявка" />
        <DesktopHeader title="Создание заявки" />
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <MobileHeader title="Новая заявка" />
      <DesktopHeader title="Создание заявки" />

      <div className="px-4 lg:px-6 py-4 lg:py-6 max-w-3xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-card rounded-2xl border border-border p-4 lg:p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Клиент</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Название компании</label>
                <input className={inputClass} value={form.clientName} onChange={e => update('clientName', e.target.value)} placeholder="ООО «Компания»" required />
              </div>
              <div>
                <label className={labelClass}>Телефон</label>
                <input className={inputClass} value={form.clientPhone} onChange={e => update('clientPhone', e.target.value)} placeholder="+7(999)123-45-67" />
              </div>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border p-4 lg:p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Груз</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Наименование</label>
                <input className={inputClass} value={form.cargoName} onChange={e => update('cargoName', e.target.value)} placeholder="Описание груза" required />
              </div>
              <div>
                <label className={labelClass}>Тип</label>
                <select className={inputClass} value={form.cargoType} onChange={e => update('cargoType', e.target.value)}>
                  <option value="general">Общий</option>
                  <option value="fragile">Хрупкий</option>
                  <option value="heavy">Тяжёлый</option>
                  <option value="perishable">Скоропортящийся</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Вес (кг)</label>
                <input type="number" className={inputClass} value={form.weightKg} onChange={e => update('weightKg', e.target.value)} placeholder="500" />
              </div>
              <div>
                <label className={labelClass}>Объём (м³)</label>
                <input type="number" className={inputClass} value={form.volumeM3} onChange={e => update('volumeM3', e.target.value)} placeholder="8" />
              </div>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border p-4 lg:p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Маршрут</h3>
            <div>
              <label className={labelClass}>Адрес загрузки</label>
              <input className={inputClass} value={form.loadingAddress} onChange={e => update('loadingAddress', e.target.value)} placeholder="г. Москва, ул. ..." required />
            </div>
            <div>
              <label className={labelClass}>Адрес выгрузки</label>
              <input className={inputClass} value={form.unloadingAddress} onChange={e => update('unloadingAddress', e.target.value)} placeholder="г. Санкт-Петербург, ул. ..." required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Дата загрузки</label>
                <input type="date" className={inputClass} value={form.loadingDate} onChange={e => update('loadingDate', e.target.value)} required />
              </div>
              <div>
                <label className={labelClass}>Дата выгрузки</label>
                <input type="date" className={inputClass} value={form.unloadingDate} onChange={e => update('unloadingDate', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border p-4 lg:p-6 space-y-4">
            <h3 className="font-semibold text-foreground">Назначение</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Транспорт</label>
                <select className={inputClass} value={form.assignedVehicleId} onChange={e => update('assignedVehicleId', e.target.value)}>
                  <option value="">Не назначен</option>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.brand} {v.model} ({v.license_plate})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Водитель</label>
                <select className={inputClass} value={form.assignedDriverId} onChange={e => update('assignedDriverId', e.target.value)}>
                  <option value="">Не назначен</option>
                  {drivers.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Стоимость (₽)</label>
                <input type="number" className={inputClass} value={form.price} onChange={e => update('price', e.target.value)} placeholder="45000" />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="flex-1 h-11 rounded-lg border border-border text-foreground font-medium text-sm hover:bg-accent transition-colors"
              disabled={isSubmitting}
            >
              Отмена
            </button>
            <button
              type="submit"
              className="flex-1 h-11 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Создать заявку
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
