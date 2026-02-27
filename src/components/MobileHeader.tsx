import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getUnreadNotificationCount } from '@/lib/mock-data';

interface MobileHeaderProps {
  title: string;
}

export function MobileHeader({ title }: MobileHeaderProps) {
  const unread = getUnreadNotificationCount();

  return (
    <header className="lg:hidden flex items-center justify-between h-14 px-4 bg-card border-b border-border sticky top-0 z-30 safe-top">
      <h1 className="text-lg font-semibold text-foreground">{title}</h1>
      <Link to="/notifications" className="relative p-2 -mr-2">
        <Bell className="h-5 w-5 text-muted-foreground" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">
            {unread}
          </span>
        )}
      </Link>
    </header>
  );
}
