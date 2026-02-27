import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { VehicleStatusBadge } from '@/components/StatusBadge';
import { vehiclesApi, type Vehicle } from '@/api';
import { Truck, Fuel, Gauge, Plus, Search, Edit2, Trash2, Wrench, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { VehicleDialog } from '@/components/dialogs/VehicleDialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

const filters = [
  { key: 'all' as const, label: 'Все' },
  { key: 'active' as const, label: 'Активные' },
  { key: 'repair' as const, label: 'Ремонт' },
  { key: 'inactive' as const, label: 'Неактивные' },
];

const getVehicleStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    active: 'Активен',
    repair: 'Ремонт',
    inactive: 'Не активен'
  };
  return labels[status] || status;
};

export default function TransportPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canManage = isAdmin || user?.role === 'dispatcher';

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'repair' | 'inactive'>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);

  useEffect(() => {
    loadVehicles();
  }, []);

  useEffect(() => {
    let filtered = filter === 'all' ? vehicles : vehicles.filter(v => v.status === filter);
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(v => 
        v.brand.toLowerCase().includes(searchLower) ||
        v.model.toLowerCase().includes(searchLower) ||
        v.license_plate.toLowerCase().includes(searchLower) ||
        v.type.toLowerCase().includes(searchLower)
      );
    }
    setFilteredVehicles(filtered);
  }, [vehicles, filter, search]);

  const loadVehicles = async () => {
    setIsLoading(true);
    try {
      const response = await vehiclesApi.getAll();
      if (response.data) {
        setVehicles(response.data);
      }
    } catch (error) {
      console.error('Failed to load vehicles:', error);
      toast.error('Ошибка загрузки данных');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedVehicle(null);
    setDialogOpen(true);
  };

  const handleDelete = (vehicle: Vehicle) => {
    setVehicleToDelete(vehicle);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!vehicleToDelete) return;
    try {
      await vehiclesApi.delete(vehicleToDelete.id);
      toast.success('Транспортное средство удалено');
      loadVehicles();
    } catch (error) {
      toast.error('Ошибка при удалении');
    } finally {
      setDeleteDialogOpen(false);
      setVehicleToDelete(null);
    }
  };

  const getMaintenanceStatus = (vehicle: Vehicle) => {
    if (!vehicle.next_maintenance_date) return null;
    const daysUntil = Math.ceil((new Date(vehicle.next_maintenance_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysUntil < 0) return { type: 'error', text: 'Просрочено!' };
    if (daysUntil <= 7) return { type: 'warning', text: `Через ${daysUntil} дн.` };
    return null;
  };

  return (
    <div>
      <MobileHeader title="Транспорт" />
      <DesktopHeader title="Транспортные средства" />

      <div className="lg:hidden px-4 py-4 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map(f => (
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

        {filteredVehicles.map(v => {
          const maintStatus = getMaintenanceStatus(v);
          return (
            <div key={v.id} className="mobile-card">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Truck className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">{v.brand} {v.model}</p>
                    <p className="text-xs text-muted-foreground">{v.license_plate}</p>
                  </div>
                </div>
                <VehicleStatusBadge status={v.status} label={getVehicleStatusLabel(v.status)} />
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                <span className="flex items-center gap-1"><Gauge className="h-3 w-3" />{v.current_mileage.toLocaleString()} км</span>
                <span className="flex items-center gap-1"><Fuel className="h-3 w-3" />{v.fuel_consumption} л/100км</span>
                <span>{v.type}</span>
              </div>
              {maintStatus && (
                <div className={`flex items-center gap-1 mt-2 text-xs ${
                  maintStatus.type === 'error' ? 'text-destructive' : 'text-warning'
                }`}>
                  <Wrench className="h-3 w-3" />
                  ТО: {maintStatus.text}
                </div>
              )}
              {canManage && (
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(v)}>
                    <Edit2 className="h-3 w-3 mr-1" /> Изменить
                  </Button>
                  {isAdmin && (
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(v)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {canManage && (
          <button 
            onClick={handleCreate}
            className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-primary flex items-center justify-center shadow-lg z-40"
          >
            <Plus className="h-6 w-6 text-primary-foreground" />
          </button>
        )}
      </div>

      <div className="hidden lg:block p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              {filters.map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === f.key
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent'
                  }`}
                >
                  {f.label} {f.key === 'all' ? `(${vehicles.length})` : `(${vehicles.filter(v => v.status === f.key).length})`}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
          </div>
          {canManage && (
            <Button onClick={handleCreate}>
              <Plus className="h-4 w-4 mr-2" /> Добавить ТС
            </Button>
          )}
        </div>

        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Марка / Модель</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Госномер</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Тип</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Грузоподъёмность</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Пробег</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">ТО</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Статус</th>
                <th className="text-right py-3 px-4 text-muted-foreground font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredVehicles.map(v => {
                const maintStatus = getMaintenanceStatus(v);
                return (
                  <tr key={v.id} className="border-b border-border/50 hover:bg-accent/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Truck className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{v.brand} {v.model}</p>
                          <p className="text-xs text-muted-foreground">{v.year} г.</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-foreground">{v.license_plate}</td>
                    <td className="py-3 px-4 text-muted-foreground">{v.type}</td>
                    <td className="py-3 px-4 text-muted-foreground">{(v.capacity_kg / 1000).toFixed(1)} т</td>
                    <td className="py-3 px-4 text-muted-foreground">{v.current_mileage.toLocaleString()} км</td>
                    <td className="py-3 px-4">
                      {maintStatus ? (
                        <span className={`flex items-center gap-1 text-xs ${
                          maintStatus.type === 'error' ? 'text-destructive' : 'text-warning'
                        }`}>
                          <AlertTriangle className="h-3 w-3" />
                          {maintStatus.text}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {v.next_maintenance_date || '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <VehicleStatusBadge status={v.status} label={getVehicleStatusLabel(v.status)} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {canManage && (
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => handleEdit(v)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          {isAdmin && (
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(v)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <VehicleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        vehicle={selectedVehicle}
        onSuccess={loadVehicles}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить транспортное средство?</AlertDialogTitle>
            <AlertDialogDescription>
              {vehicleToDelete && (
                <>
                  Вы уверены, что хотите удалить <strong>{vehicleToDelete.brand} {vehicleToDelete.model}</strong> ({vehicleToDelete.license_plate})?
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
    </div>
  );
}
