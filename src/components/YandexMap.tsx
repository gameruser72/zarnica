import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  type: 'start' | 'end' | 'current' | 'vehicle';
}

interface YandexMapProps {
  points: MapPoint[];
  height?: string;
  showRoute?: boolean;
  center?: [number, number];
  zoom?: number;
}

export function YandexMap({ 
  points, 
  height = '400px', 
  showRoute = false,
  center = [55.7558, 37.6173],
  zoom = 10
}: YandexMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [ymaps, setYmaps] = useState<any>(null);
  const mapInstance = useRef<any>(null);

  useEffect(() => {
    if (!(window as any).ymaps) {
      const script = document.createElement('script');
      script.src = 'https://api-maps.yandex.com/2.1/?apikey=ваш-api-ключ&lang=ru_RU';
      script.onload = () => {
        (window as any).ymaps.ready(() => {
          setYmaps((window as any).ymaps);
        });
      };
      script.onerror = () => {
        setIsLoading(false);
      };
      document.head.appendChild(script);
    } else {
      (window as any).ymaps.ready(() => {
        setYmaps((window as any).ymaps);
      });
    }
  }, []);

  useEffect(() => {
    if (!ymaps || !mapRef.current) return;

    if (!mapInstance.current) {
      mapInstance.current = new ymaps.Map(mapRef.current, {
        center: center,
        zoom: zoom,
        controls: ['zoomControl', 'fullscreenControl'],
      });
    }

    mapInstance.current.geoObjects.removeAll();

    points.forEach((point) => {
      let preset = 'islands#blueDotIcon';
      if (point.type === 'start') preset = 'islands#greenDotIcon';
      if (point.type === 'end') preset = 'islands#redDotIcon';
      if (point.type === 'current') preset = 'islands#yellowCircleDotIcon';
      if (point.type === 'vehicle') preset = 'islands#blueAutoIcon';

      const placemark = new ymaps.Placemark(
        [point.lat, point.lng],
        {
          hintContent: point.title || '',
          balloonContent: point.title || '',
        },
        { preset }
      );
      mapInstance.current.geoObjects.add(placemark);
    });

    if (showRoute && points.length >= 2) {
      const startPoint = points.find(p => p.type === 'start') || points[0];
      const endPoint = points.find(p => p.type === 'end') || points[points.length - 1];

      const multiRoute = new ymaps.multiRouter.MultiRoute({
        referencePoints: [
          [startPoint.lat, startPoint.lng],
          [endPoint.lat, endPoint.lng],
        ],
        params: {
          routingMode: 'auto',
        },
      }, {
        boundsAutoApply: true,
      });

      mapInstance.current.geoObjects.add(multiRoute);
    }

    if (points.length > 0) {
      const bounds = ymaps.util.bounds.fromPoints(
        points.map(p => [p.lat, point.lng])
      );
      mapInstance.current.setBounds(bounds, { checkZoomRange: true, zoomMargin: 50 });
    }

    setIsLoading(false);
  }, [ymaps, points, showRoute]);

  return (
    <div style={{ height, position: 'relative' }} className="rounded-xl overflow-hidden border">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted z-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      
      {!ymaps && !isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <div className="text-center">
            <p className="text-muted-foreground">Карта временно недоступна</p>
            <p className="text-xs text-muted-foreground mt-1">
              Для работы карт необходим API ключ Яндекс.Карт
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function SimpleMap({ 
  points, 
  height = '400px' 
}: YandexMapProps) {
  const startPoint = points.find(p => p.type === 'start');
  const endPoint = points.find(p => p.type === 'end');
  
  const getMapUrl = () => {
    if (startPoint && endPoint) {
      return `https://yandex.ru/maps/?rtext=${startPoint.lat},${startPoint.lng}~${endPoint.lat},${endPoint.lng}&rtt=auto`;
    }
    if (startPoint) {
      return `https://yandex.ru/maps/?ll=${startPoint.lng},${startPoint.lat}&z=12&pt=${startPoint.lng},${startPoint.lat}`;
    }
    return 'https://yandex.ru/maps/';
  };

  return (
    <div style={{ height }} className="rounded-xl overflow-hidden border bg-muted flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-muted-foreground mb-2">Интерактивная карта</p>
          <p className="text-sm text-muted-foreground mb-4">
            {startPoint && (
              <>
                От: {startPoint.title}<br />
                {endPoint && <>До: {endPoint.title}</>}
              </>
            )}
          </p>
          <a 
            href={getMapUrl()} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90"
          >
            Открыть в Яндекс.Картах
          </a>
        </div>
      </div>
      
      {points.length > 0 && (
        <div className="bg-card p-3 border-t">
          <div className="space-y-2">
            {points.map((point, idx) => (
              <div key={point.id} className="flex items-center gap-2 text-sm">
                <div className={`w-2 h-2 rounded-full ${
                  point.type === 'start' ? 'bg-success' :
                  point.type === 'end' ? 'bg-destructive' :
                  point.type === 'current' ? 'bg-warning' : 'bg-primary'
                }`} />
                <span className="truncate">{point.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
