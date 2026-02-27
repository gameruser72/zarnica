import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { Package, Plus, Search, Edit2, Trash2, Filter } from 'lucide-react';
import { warehouseApi, type WarehouseItem, type WarehouseStats } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { WarehouseDialog } from '@/components/dialogs/WarehouseDialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Все' },
  { value: 'pending', label: 'Ожидают', color: 'bg-warning/10 text-warning' },
  { value: 'received', label: 'Получены', color: 'bg-success/10 text-success' },
  { value: 'shipped', label: 'Отправлены', color: 'bg-info/10 text-info' },
  { value: 'delivered', label: 'Доставлены', color: 'bg-muted text-muted-foreground' },
];

export default function WarehousePage() {
  const [items, setItems] = useState<WarehouseItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<WarehouseItem[]>([]);
  const [stats, setStats] = useState<WarehouseStats | null>(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<WarehouseItem | null>(null);
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<WarehouseItem | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let filtered = filter === 'all' ? items : items.filter(i => i.status === filter);
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(i => 
        i.name.toLowerCase().includes(searchLower) ||
        i.location?.toLowerCase().includes(searchLower) ||
        i.order_id?.toLowerCase().includes(searchLower)
      );
    }
    setFilteredItems(filtered);
  }, [items, filter, search]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [itemsRes, statsRes] = await Promise.all([
        warehouseApi.getAll(),
        warehouseApi.getStats(),
      ]);
      if (itemsRes.data) setItems(itemsRes.data);
      if (statsRes.data) setStats(statsRes.data);
    } catch (error) {
      console.error('Failed to load warehouse data:', error);
      toast.error('Ошибка загрузки данных');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item: WarehouseItem) => {
    setSelectedItem(item);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedItem(null);
    setDialogOpen(true);
  };

  const handleDelete = (item: WarehouseItem) => {
    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      await warehouseApi.delete(itemToDelete.id);
      toast.success('Запись удалена');
      loadData();
    } catch (error) {
      toast.error('Ошибка при удалении');
    } finally {
      setDeleteDialogOpen(false);
      setItemToDelete(null);
    }
  };

  const getStatusLabel = (status: string): string => {
    const labels: Record<string, string> = {
      pending: 'Ожидает',
      received: 'Получен',
      shipped: 'Отправлен',
      delivered: 'Доставлен'
    };
    return labels[status] || status;
  };

  const getStatusColor = (status: string): string => {
    const colors: Record<string, string> = {
      pending: 'bg-warning/10 text-warning',
      received: 'bg-success/10 text-success',
      shipped: 'bg-info/10 text-info',
      delivered: 'bg-muted text-muted-foreground'
    };
    return colors[status] || 'bg-muted text-muted-foreground';
  };

  return (
    <div>
      <MobileHeader title="Склад" />
      <DesktopHeader title="Складской учёт" />
      <div className="lg:hidden px-4 py-4 space-y-3">
        {stats && (
          <div className="grid grid-cols-2 gap-2 mb-4">
            <Card>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground">Всего позиций</p>
                <p className="text-xl font-bold">{stats.total_items}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground">Ожидают</p>
                <p className="text-xl font-bold text-warning">{stats.pending_count}</p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => setFilter(opt.value)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === opt.value
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {filteredItems.map(item => (
          <div key={item.id} className="mobile-card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.quantity} {item.unit} · {item.location || 'Без расположения'}
                </p>
                {item.order_id && (
                  <p className="text-xs text-primary">Заявка: {item.order_id}</p>
                )}
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(item.status)}`}>
                {getStatusLabel(item.status)}
              </span>
            </div>
            <div className="flex gap-2 mt-3">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(item)}>
                <Edit2 className="h-3 w-3 mr-1" /> Изменить
              </Button>
              <Button size="sm" variant="destructive" onClick={() => handleDelete(item)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}

        <button 
          onClick={handleCreate}
          className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-primary flex items-center justify-center shadow-lg z-40"
        >
          <Plus className="h-6 w-6 text-primary-foreground" />
        </button>
      </div>

      <div className="hidden lg:block p-6">
        {stats && (
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Всего позиций</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats.total_items}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Ожидают</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-warning">{stats.pending_count}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Получены</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-success">{stats.received_count}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Отправлены</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-info">{stats.shipped_count}</p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              {STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFilter(opt.value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === opt.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent'
                  }`}
                >
                  {opt.label}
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
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" /> Добавить позицию
          </Button>
        </div>

        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Наименование</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Количество</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Статус</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Расположение</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Заявка</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Примечания</th>
                <th className="text-right py-3 px-4 text-muted-foreground font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={item.id} className="border-b border-border/50 hover:bg-accent/50">
                  <td className="py-3 px-4 font-medium text-foreground">{item.name}</td>
                  <td className="py-3 px-4 text-foreground">{item.quantity} {item.unit}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(item.status)}`}>
                      {getStatusLabel(item.status)}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">{item.location || '—'}</td>
                  <td className="py-3 px-4 text-primary">{item.order_id || '—'}</td>
                  <td className="py-3 px-4 text-muted-foreground">{item.notes || '—'}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => handleEdit(item)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(item)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <WarehouseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={selectedItem}
        onSuccess={loadData}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить запись?</AlertDialogTitle>
            <AlertDialogDescription>
              {itemToDelete && (
                <>
                  Вы уверены, что хотите удалить <strong>{itemToDelete.name}</strong>?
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
