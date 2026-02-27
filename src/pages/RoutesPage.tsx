import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { MapPin, Navigation, Play, Square, Phone, Route, Loader2 } from 'lucide-react';
import { routesApi, type Route as RouteType } from '@/api';
import { Button } from '@/components/ui/button';
import { SimpleMap } from '@/components/YandexMap';
import { toast } from 'sonner';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

export default function RoutesPage() {
  const [routes, setRoutes] = useState<RouteType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState<RouteType | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadRoutes();
    const interval = setInterval(loadRoutes, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadRoutes = async () => {
    setIsLoading(true);
    try {
      const response = await routesApi.getActive();
      if (response.data) {
        setRoutes(response.data);
      }
    } catch (error) {
      console.error('Failed to load routes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartRoute = async (routeId: string) => {
    setProcessingId(routeId);
    try {
      await routesApi.start(routeId);
      toast.success('Рейс запущен');
      await loadRoutes();
    } catch (error) {
      toast.error('Ошибка при запуске рейса');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCompleteRoute = async (routeId: string) => {
    setProcessingId(routeId);
    try {
      await routesApi.complete(routeId);
      toast.success('Рейс завершён');
      await loadRoutes();
    } catch (error) {
      toast.error('Ошибка при завершении рейса');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusText = (status: string) => {
    const texts: Record<string, string> = {
      planned: 'Запланирован',
      active: 'В пути',
      paused: 'Приостановлен',
      completed: 'Завершён',
      cancelled: 'Отменён',
    };
    return texts[status] || status;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      planned: 'bg-muted text-muted-foreground',
      active: 'bg-success/10 text-success',
      paused: 'bg-warning/10 text-warning',
      completed: 'bg-primary/10 text-primary',
      cancelled: 'bg-destructive/10 text-destructive',
    };
    return colors[status] || 'bg-muted';
  };

  const mapPoints = routes.flatMap(r => [
    r.start_latitude && r.start_longitude && {
      id: `${r.id}-start`,
      lat: r.start_latitude,
      lng: r.start_longitude,
      title: `Загрузка: ${r.loading_address}`,
      type: 'start' as const,
    },
    r.end_latitude && r.end_longitude && {
      id: `${r.id}-end`,
      lat: r.end_latitude,
      lng: r.end_longitude,
      title: `Выгрузка: ${r.unloading_address}`,
      type: 'end' as const,
    },
    r.current_latitude && r.current_longitude && {
      id: `${r.id}-current`,
      lat: r.current_latitude,
      lng: r.current_longitude,
      title: `Текущая позиция: ${r.driver_name}`,
      type: 'current' as const,
    },
  ].filter(Boolean));

  return (
    <div>
      <MobileHeader title="Маршруты" />
      <DesktopHeader title="Маршруты и отслеживание" />

      <div className="lg:hidden px-4 py-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground">Активные маршруты ({routes.length})</h3>
          <Button size="sm" variant="outline" onClick={loadRoutes} disabled={isLoading}>
            {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Обновить'}
          </Button>
        </div>
        
        {routes.map(route => (
          <div key={route.id} className="mobile-card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-foreground">{route.order_number}</span>
                <p className="text-xs text-muted-foreground">{route.client_name}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(route.status)}`}>
                {getStatusText(route.status)}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center mt-0.5">
                  <div className="w-2 h-2 rounded-full bg-success" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Загрузка</p>
                  <p className="text-sm text-foreground">{route.loading_address}</p>
                </div>
              </div>
              <div className="ml-2.5 border-l-2 border-dashed border-border h-4" />
              <div className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center mt-0.5">
                  <MapPin className="h-3 w-3 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Выгрузка</p>
                  <p className="text-sm text-foreground">{route.unloading_address}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="text-xs text-muted-foreground">
                <p>{route.driver_name}</p>
                <p>{route.vehicle_brand} {route.vehicle_model}</p>
              </div>
              <span className="text-sm font-medium text-foreground">{route.planned_distance || route.distance_km} км</span>
            </div>
            
            <div className="flex gap-2">
              {route.status === 'planned' && (
                <Button 
                  size="sm" 
                  className="flex-1 bg-success hover:bg-success/90"
                  onClick={() => handleStartRoute(route.id)}
                  disabled={processingId === route.id}
                >
                  {processingId === route.id ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <Play className="h-3 w-3 mr-1" />
                  )}
                  Запустить
                </Button>
              )}
              {route.status === 'active' && (
                <Button 
                  size="sm" 
                  className="flex-1"
                  variant="outline"
                  onClick={() => handleCompleteRoute(route.id)}
                  disabled={processingId === route.id}
                >
                  {processingId === route.id ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <Square className="h-3 w-3 mr-1" />
                  )}
                  Завершить
                </Button>
              )}
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => { setSelectedRoute(route); setDialogOpen(true); }}
              >
                <Phone className="h-3 w-3" />
              </Button>
            </div>

            <button 
              className="w-full h-10 rounded-lg bg-primary/10 text-primary font-medium text-sm flex items-center justify-center gap-2"
              onClick={() => {
                const url = `https://yandex.ru/maps/?rtext=${route.loading_address}~${route.unloading_address}&rtt=auto`;
                window.open(url, '_blank');
              }}
            >
              <Navigation className="h-4 w-4" /> Построить маршрут
            </button>
          </div>
        ))}
        
        {routes.length === 0 && !isLoading && (
          <div className="text-center py-12 text-muted-foreground">
            <Route className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>Нет активных маршрутов</p>
            <p className="text-xs mt-1">Создайте заявку и назначьте водителя</p>
          </div>
        )}
      </div>
      <div className="hidden lg:block p-6">
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
            <SimpleMap 
              points={mapPoints} 
              height="500px" 
            />
          </div>

          <div className="bg-card rounded-2xl border border-border p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Активные рейсы ({routes.length})</h3>
              <Button size="sm" variant="outline" onClick={loadRoutes} disabled={isLoading}>
                {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Обновить'}
              </Button>
            </div>
            <div className="space-y-3 max-h-[450px] overflow-y-auto">
              {routes.map(route => (
                <div key={route.id} className="p-3 rounded-lg border border-border hover:bg-accent/50">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="font-medium text-foreground text-sm">{route.order_number}</span>
                      <span className={`ml-2 text-xs px-1.5 py-0.5 rounded ${getStatusColor(route.status)}`}>
                        {getStatusText(route.status)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {route.loading_address?.split(',')[0]} → {route.unloading_address?.split(',')[0]}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {route.driver_name} · {route.vehicle_brand} {route.vehicle_model}
                  </p>
                  <div className="flex gap-2 mt-2">
                    {route.status === 'planned' && (
                      <Button 
                        size="sm" 
                        className="flex-1 h-7 text-xs bg-success hover:bg-success/90"
                        onClick={() => handleStartRoute(route.id)}
                        disabled={processingId === route.id}
                      >
                        {processingId === route.id ? (
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        ) : (
                          <Play className="h-3 w-3 mr-1" />
                        )}
                        Старт
                      </Button>
                    )}
                    {route.status === 'active' && (
                      <Button 
                        size="sm" 
                        className="flex-1 h-7 text-xs"
                        variant="outline"
                        onClick={() => handleCompleteRoute(route.id)}
                        disabled={processingId === route.id}
                      >
                        {processingId === route.id ? (
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        ) : (
                          <Square className="h-3 w-3 mr-1" />
                        )}
                        Финиш
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {routes.length === 0 && !isLoading && (
                <p className="text-center text-muted-foreground py-4">Нет активных рейсов</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Контактная информация</DialogTitle>
          </DialogHeader>
          {selectedRoute && (
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">Водитель</p>
                <p className="text-lg">{selectedRoute.driver_name}</p>
                {selectedRoute.driver_phone && (
                  <a 
                    href={`tel:${selectedRoute.driver_phone}`}
                    className="text-primary flex items-center gap-2 mt-1"
                  >
                    <Phone className="h-4 w-4" />
                    {selectedRoute.driver_phone}
                  </a>
                )}
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">Транспорт</p>
                <p>{selectedRoute.vehicle_brand} {selectedRoute.vehicle_model}</p>
                <p className="text-sm text-muted-foreground">{selectedRoute.license_plate}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
