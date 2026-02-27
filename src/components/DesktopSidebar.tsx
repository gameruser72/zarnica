import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Truck, Users, ClipboardList, MapPin, 
  Package, BarChart3, Bell, Settings, LogOut, ChevronLeft, ChevronRight,
  Navigation
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { getUnreadNotificationCount } from '@/lib/mock-data';
import { useState, useMemo } from 'react';

const adminNavItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Главная' },
  { to: '/transport', icon: Truck, label: 'Транспорт' },
  { to: '/drivers', icon: Users, label: 'Водители' },
  { to: '/orders', icon: ClipboardList, label: 'Заявки' },
  { to: '/routes', icon: MapPin, label: 'Маршруты' },
  { to: '/warehouse', icon: Package, label: 'Склад' },
  { to: '/analytics', icon: BarChart3, label: 'Аналитика' },
  { to: '/notifications', icon: Bell, label: 'Уведомления', badge: true },
  { to: '/settings', icon: Settings, label: 'Настройки' },
];

const dispatcherNavItems = [
  { to: '/dispatcher', icon: Navigation, label: 'Диспетчерская' },
  { to: '/orders', icon: ClipboardList, label: 'Заявки' },
  { to: '/transport', icon: Truck, label: 'Транспорт' },
  { to: '/drivers', icon: Users, label: 'Водители' },
  { to: '/routes', icon: MapPin, label: 'Маршруты' },
  { to: '/notifications', icon: Bell, label: 'Уведомления', badge: true },
];

export function DesktopSidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const unread = getUnreadNotificationCount();

  const navItems = useMemo(() => {
    if (user?.role === 'dispatcher') {
      return dispatcherNavItems;
    }
    return adminNavItems;
  }, [user?.role]);

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col h-screen bg-card border-r border-border sticky top-0 transition-all duration-300",
        collapsed ? "w-[72px]" : "w-[250px]"
      )}
    >
      <div className="flex items-center gap-3 px-4 h-16 border-b border-border shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
          <Truck className="h-4 w-4 text-primary-foreground" />
        </div>
        {!collapsed && <span className="font-bold text-foreground text-sm truncate">НТЦ Зарница</span>}
      </div>

      <nav className="flex-1 py-3 overflow-y-auto">
        <ul className="space-y-0.5 px-2">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors relative",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {item.badge && unread > 0 && (
                    <span className="absolute top-1.5 left-7 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">
                      {unread}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border p-3 space-y-2">
        {!collapsed && user && (
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-lg hover:bg-accent text-muted-foreground"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          {!collapsed && (
            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-accent text-muted-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
