import { NavLink, useLocation } from 'react-router-dom';
import { Home, ClipboardList, Plus, MapPin, User, Navigation, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useMemo } from 'react';

const adminTabs = [
  { to: '/dashboard', icon: Home, label: 'Главная' },
  { to: '/orders', icon: ClipboardList, label: 'Заявки' },
  { to: '/orders/create', icon: Plus, label: '', isAction: true },
  { to: '/routes', icon: MapPin, label: 'Маршруты' },
  { to: '/settings', icon: User, label: 'Профиль' },
];

const dispatcherTabs = [
  { to: '/dispatcher', icon: Navigation, label: 'Главная' },
  { to: '/orders', icon: ClipboardList, label: 'Заявки' },
  { to: '/orders/create', icon: Plus, label: '', isAction: true },
  { to: '/routes', icon: MapPin, label: 'Маршруты' },
  { to: '/drivers', icon: Truck, label: 'Водители' },
];

const driverTabs = [
  { to: '/driver', icon: Home, label: 'Рейсы' },
  { to: '/driver', icon: MapPin, label: 'Маршрут' },
];

export function BottomNav() {
  const location = useLocation();
  const { user } = useAuth();

  const tabs = useMemo(() => {
    if (user?.role === 'driver') {
      return driverTabs;
    }
    if (user?.role === 'dispatcher') {
      return dispatcherTabs;
    }
    return adminTabs;
  }, [user?.role]);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border safe-bottom lg:hidden">
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        {tabs.map((tab, index) => {
          const isActive = location.pathname.startsWith(tab.to);
          const Icon = tab.icon;

          if (tab.isAction) {
            return (
              <div key={tab.to} className="flex items-center justify-center relative">
                <NavLink
                  to={tab.to}
                  className="flex items-center justify-center w-14 h-14 rounded-full bg-primary -mt-6 shadow-lg active:scale-95 transition-transform"
                >
                  <Icon className="h-7 w-7 text-primary-foreground" />
                </NavLink>
              </div>
            );
          }

          return (
            <NavLink
              key={`${tab.to}-${index}`}
              to={tab.to}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-2 touch-target",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium leading-none">{tab.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
