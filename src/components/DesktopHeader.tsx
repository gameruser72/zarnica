import { Bell, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { getUnreadNotificationCount } from '@/lib/mock-data';
import { Link } from 'react-router-dom';

interface DesktopHeaderProps {
  title?: string;
}

export function DesktopHeader({ title }: DesktopHeaderProps) {
  const { user } = useAuth();
  const unread = getUnreadNotificationCount();

  return (
    <header className="hidden lg:flex items-center justify-between h-16 px-6 border-b border-border bg-card sticky top-0 z-30">
      <h1 className="text-lg font-semibold text-foreground">{title || 'Главная'}</h1>
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Поиск..."
            className="h-9 w-64 rounded-lg border border-border bg-background pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
        <Link
          to="/notifications"
          className="relative p-2 rounded-lg hover:bg-accent text-muted-foreground"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">
              {unread}
            </span>
          )}
        </Link>
        <div className="flex items-center gap-2 pl-2 border-l border-border">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">
            {user?.name.charAt(0) || 'A'}
          </div>
          <span className="text-sm font-medium text-foreground">{user?.name}</span>
        </div>
      </div>
    </header>
  );
}
