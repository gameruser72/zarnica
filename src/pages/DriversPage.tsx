import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { DriverStatusBadge } from '@/components/StatusBadge';
import { driversApi, type Driver } from '@/api';
import { Phone, Star, Truck, Plus, Search, Edit2, Trash2, AlertTriangle, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DriverDialog } from '@/components/dialogs/DriverDialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

export default function DriversPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canManage = isAdmin || user?.role === 'dispatcher';

  const getDriverStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      available: 'Свободен',
      on_route: 'В рейсе',
      day_off: 'Выходной',
      sick: 'Больничный'
    };
    return labels[status] || status;
  };

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<Driver[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [driverToDelete, setDriverToDelete] = useState<Driver | null>(null);

  useEffect(() => {
    loadDrivers();
  }, []);

  useEffect(() => {
    let filtered = drivers;
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(d => 
        d.name.toLowerCase().includes(searchLower) ||
        d.phone.includes(searchLower) ||
        d.license_number.toLowerCase().includes(searchLower)
      );
    }
    setFilteredDrivers(filtered);
  }, [drivers, search]);

  const loadDrivers = async () => {
    setIsLoading(true);
    try {
      const response = await driversApi.getAll();
      if (response.data) {
        setDrivers(response.data);
      }
    } catch (error) {
      console.error('Failed to load drivers:', error);
      toast.error('Ошибка загрузки данных');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (driver: Driver) => {
    setSelectedDriver(driver);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedDriver(null);
    setDialogOpen(true);
  };

  const handleDelete = (driver: Driver) => {
    setDriverToDelete(driver);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!driverToDelete) return;
    try {
      await driversApi.delete(driverToDelete.id);
      toast.success('Водитель удалён');
      loadDrivers();
    } catch (error) {
      toast.error('Ошибка при удалении');
    } finally {
      setDeleteDialogOpen(false);
      setDriverToDelete(null);
    }
  };

  const getLicenseStatus = (driver: Driver) => {
    const daysUntil = Math.ceil((new Date(driver.license_expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysUntil < 0) return { type: 'error', text: 'Просрочены!' };
    if (daysUntil <= 30) return { type: 'warning', text: `Истекают через ${daysUntil} дн.` };
    return null;
  };

  return (
    <div>
      <MobileHeader title="Водители" />
      <DesktopHeader title="Водители" />

      <div className="lg:hidden px-4 py-4 space-y-3">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Поиск водителей..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {filteredDrivers.map(d => {
          const licenseStatus = getLicenseStatus(d);
          return (
            <div key={d.id} className="mobile-card">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                  {d.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground text-sm">{d.name}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-0.5"><Star className="h-3 w-3 text-warning fill-warning" />{d.rating}</span>
                    <span>· {d.total_trips} рейсов</span>
                  </div>
                </div>
                <DriverStatusBadge status={d.status} label={getDriverStatusLabel(d.status)} />
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{d.phone}</span>
                <span className="flex items-center gap-1"><Truck className="h-3 w-3" />{d.vehicle_brand ? `${d.vehicle_brand} ${d.vehicle_model}` : '—'}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Категории: {d.license_categories}</p>
              {licenseStatus && (
                <div className={`flex items-center gap-1 mt-2 text-xs ${
                  licenseStatus.type === 'error' ? 'text-destructive' : 'text-warning'
                }`}>
                  <AlertTriangle className="h-3 w-3" />
                  ВУ: {licenseStatus.text}
                </div>
              )}
              {canManage && (
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(d)}>
                    <Edit2 className="h-3 w-3 mr-1" /> Изменить
                  </Button>
                  {isAdmin && (
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(d)}>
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
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск водителей..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 w-80"
            />
          </div>
          {canManage && (
            <Button onClick={handleCreate}>
              <Plus className="h-4 w-4 mr-2" /> Добавить водителя
            </Button>
          )}
        </div>

        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Водитель</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Телефон</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Категории ВУ</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">ВУ до</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Рейтинг</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Рейсов</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">ТС</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Статус</th>
                <th className="text-right py-3 px-4 text-muted-foreground font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrivers.map(d => {
                const licenseStatus = getLicenseStatus(d);
                return (
                  <tr key={d.id} className="border-b border-border/50 hover:bg-accent/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                          {d.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{d.name}</p>
                          <p className="text-xs text-muted-foreground">{d.email || ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-foreground">{d.phone}</td>
                    <td className="py-3 px-4 text-muted-foreground">{d.license_categories}</td>
                    <td className="py-3 px-4">
                      {licenseStatus ? (
                        <span className={`flex items-center gap-1 text-xs ${
                          licenseStatus.type === 'error' ? 'text-destructive' : 'text-warning'
                        }`}>
                          <AlertTriangle className="h-3 w-3" />
                          {licenseStatus.text}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{d.license_expiry}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1 text-foreground">
                        <Star className="h-3.5 w-3.5 text-warning fill-warning" />{d.rating}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{d.total_trips}</td>
                    <td className="py-3 px-4 text-foreground">{d.vehicle_brand ? `${d.vehicle_brand} ${d.vehicle_model}` : '—'}</td>
                    <td className="py-3 px-4">
                      <DriverStatusBadge status={d.status} label={getDriverStatusLabel(d.status)} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {canManage && (
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => handleEdit(d)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          {isAdmin && (
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(d)}>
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

      <DriverDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        driver={selectedDriver}
        onSuccess={loadDrivers}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить водителя?</AlertDialogTitle>
            <AlertDialogDescription>
              {driverToDelete && (
                <>
                  Вы уверены, что хотите удалить <strong>{driverToDelete.name}</strong>?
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
