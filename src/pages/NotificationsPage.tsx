import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { notificationsApi, type Notification } from '@/api';
import { Bell, ClipboardList, Wrench, FileText, Info, Trash2, Check, Loader2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';

const iconMap = {
  order: ClipboardList,
  maintenance: Wrench,
  document: FileText,
  system: Info,
};

const typeLabels: Record<string, string> = {
  order: 'Заявка',
  maintenance: 'Тех. обслуживание',
  document: 'Документ',
  system: 'Система',
};

const typeColors: Record<string, string> = {
  order: 'bg-blue-100 text-blue-700',
  maintenance: 'bg-orange-100 text-orange-700',
  document: 'bg-purple-100 text-purple-700',
  system: 'bg-gray-100 text-gray-700',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const [notificationsRes, countRes] = await Promise.all([
        notificationsApi.getAll(),
        notificationsApi.getUnreadCount(),
      ]);
      if (notificationsRes.data) {
        setNotifications(notificationsRes.data);
      }
      if (countRes.data) {
        setUnreadCount(countRes.data.count);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      loadNotifications();
    } catch (error) {
      toast.error('Ошибка');
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      toast.success('Все уведомления прочитаны');
      loadNotifications();
    } catch (error) {
      toast.error('Ошибка');
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await notificationsApi.delete(id);
      loadNotifications();
    } catch (error) {
      toast.error('Ошибка при удалении');
    }
  };

  const filteredNotifications = filter === 'unread' 
    ? notifications.filter(n => !n.read)
    : notifications;

  return (
    <div>
      <MobileHeader title="Уведомления" />
      <DesktopHeader title="Центр уведомлений" />

      <div className="px-4 lg:px-6 py-4 lg:py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filter === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                Все ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  filter === 'unread'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                Непрочитанные ({unreadCount})
              </button>
            </div>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllAsRead}>
              <Check className="h-4 w-4 mr-2" />
              Прочитать все
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-2 max-w-3xl">
            {filteredNotifications.map(notification => {
              const Icon = iconMap[notification.type] || Bell;
              return (
                <div
                  key={notification.id}
                  className={`mobile-card flex items-start gap-3 transition-all ${
                    !notification.read ? 'border-l-4 border-l-primary bg-primary/5' : ''
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${typeColors[notification.type] || 'bg-muted'}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-foreground">{notification.title}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${typeColors[notification.type] || 'bg-muted'}`}>
                        {typeLabels[notification.type] || notification.type}
                      </span>
                      {!notification.read && (
                        <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{notification.message}</p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true, locale: ru })}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {!notification.read && (
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => markAsRead(notification.id)}
                        title="Отметить как прочитанное"
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                    )}
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="text-destructive"
                      onClick={() => deleteNotification(notification.id)}
                      title="Удалить"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
            {filteredNotifications.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>Нет уведомлений</p>
                {filter === 'unread' && notifications.length > 0 && (
                  <p className="text-sm mt-1">Все уведомления прочитаны</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
