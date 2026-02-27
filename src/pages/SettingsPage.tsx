import { useEffect, useState } from 'react';
import { DesktopHeader } from '@/components/DesktopHeader';
import { MobileHeader } from '@/components/MobileHeader';
import { useAuth } from '@/hooks/useAuth';
import { 
  Truck, LogOut, Users, FileText, Database, Download, 
  Building2, Shield, Save, Plus, Trash2, Edit2, Loader2,
  User, Phone, Mail, MapPin, Globe, Settings2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { UserDialog } from '@/components/dialogs/UserDialog';
import { usersApi, settingsApi, type Settings, type AuthResponse } from '@/api';
import { toast } from 'sonner';

const CARGO_TYPES = [
  { id: 'general', label: 'Общий', description: 'Обычные грузы' },
  { id: 'fragile', label: 'Хрупкий', description: 'Стекло, электроника' },
  { id: 'heavy', label: 'Тяжёлый', description: 'Более 1000 кг' },
  { id: 'perishable', label: 'Скоропортящийся', description: 'Продукты, медикаменты' },
  { id: 'dangerous', label: 'Опасный', description: 'Химия, горючее' },
];

const VEHICLE_TYPES = [
  'Фургон', 'Тягач', 'Бортовой', 'Рефрижератор', 'Цистерна', 'Самосвал', 'Тентованный'
];

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  
  const [settings, setSettings] = useState<Partial<Settings>>({
    company_name: 'ООО «НТЦ Зарница»',
    company_address: '',
    company_phone: '+7(495)123-45-67',
    company_email: 'info@zarnica.ru',
    default_currency: 'RUB',
    distance_unit: 'km',
    weight_unit: 'kg',
    maintenance_reminder_days: 7,
    license_expiry_reminder_days: 30,
  });

  const [users, setUsers] = useState<AuthResponse['user'][]>([]);
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AuthResponse['user'] | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [settingsRes, usersRes] = await Promise.all([
        settingsApi.get(),
        usersApi.getAll(),
      ]);
      if (settingsRes.data) {
        setSettings(settingsRes.data);
      }
      if (usersRes.data) {
        setUsers(usersRes.data);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const saveCompanySettings = async () => {
    try {
      await settingsApi.update(settings);
      toast.success('Настройки сохранены');
    } catch (error) {
      toast.error('Ошибка при сохранении');
    }
  };

  const handleCreateUser = () => {
    setSelectedUser(null);
    setUserDialogOpen(true);
  };

  const handleEditUser = (user: AuthResponse['user']) => {
    setSelectedUser(user);
    setUserDialogOpen(true);
  };

  const exportData = () => {
    const data = {
      exportDate: new Date().toISOString(),
      company: settings,
      users: users,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zarnica-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Данные экспортированы');
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Администратор',
      dispatcher: 'Диспетчер',
      driver: 'Водитель',
    };
    return labels[role] || role;
  };

  return (
    <div>
      <MobileHeader title="Настройки" />
      <DesktopHeader title="Настройки системы" />

      <div className="px-4 lg:px-6 py-4 lg:py-6 max-w-6xl">
        <Tabs defaultValue="company" className="w-full">
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-6 mb-6">
            <TabsTrigger value="company" className="hidden lg:flex">
              <Building2 className="h-4 w-4 mr-2" /> Компания
            </TabsTrigger>
            <TabsTrigger value="company" className="lg:hidden">
              <Building2 className="h-4 w-4" />
            </TabsTrigger>
            
            <TabsTrigger value="users" className="hidden lg:flex">
              <Users className="h-4 w-4 mr-2" /> Пользователи
            </TabsTrigger>
            <TabsTrigger value="users" className="lg:hidden">
              <Users className="h-4 w-4" />
            </TabsTrigger>
            
            <TabsTrigger value="handbooks" className="hidden lg:flex">
              <FileText className="h-4 w-4 mr-2" /> Справочники
            </TabsTrigger>
            <TabsTrigger value="handbooks" className="lg:hidden">
              <FileText className="h-4 w-4" />
            </TabsTrigger>
            
            <TabsTrigger value="data" className="hidden lg:flex">
              <Database className="h-4 w-4 mr-2" /> Данные
            </TabsTrigger>
            <TabsTrigger value="data" className="lg:hidden">
              <Database className="h-4 w-4" />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="company" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Профиль компании</CardTitle>
                <CardDescription>Основная информация о вашей организации</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Название компании</Label>
                    <Input
                      value={settings.company_name}
                      onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={settings.company_email}
                      onChange={(e) => setSettings({ ...settings, company_email: e.target.value })}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Телефон</Label>
                    <Input
                      value={settings.company_phone}
                      onChange={(e) => setSettings({ ...settings, company_phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Адрес</Label>
                    <Input
                      value={settings.company_address}
                      onChange={(e) => setSettings({ ...settings, company_address: e.target.value })}
                      placeholder="г. Москва, ул. ..."
                    />
                  </div>
                </div>

                <div className="border-t pt-4 mt-4">
                  <h4 className="font-medium mb-4">Настройки уведомлений</h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Напоминать о ТО за (дней)</Label>
                      <Input
                        type="number"
                        value={settings.maintenance_reminder_days}
                        onChange={(e) => setSettings({ ...settings, maintenance_reminder_days: Number(e.target.value) })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Напоминать об истечении ВУ за (дней)</Label>
                      <Input
                        type="number"
                        value={settings.license_expiry_reminder_days}
                        onChange={(e) => setSettings({ ...settings, license_expiry_reminder_days: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>

                <Button onClick={saveCompanySettings} className="w-full lg:w-auto">
                  <Save className="h-4 w-4 mr-2" /> Сохранить настройки
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Пользователи системы</CardTitle>
                  <CardDescription>Управление доступом и ролями</CardDescription>
                </div>
                <Button onClick={handleCreateUser}>
                  <Plus className="h-4 w-4 mr-2" /> Добавить
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                          {u.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium">{u.name}</p>
                          <p className="text-sm text-muted-foreground">{u.email}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            u.role === 'admin' ? 'bg-destructive/10 text-destructive' :
                            u.role === 'dispatcher' ? 'bg-primary/10 text-primary' :
                            'bg-muted text-muted-foreground'
                          }`}>
                            {getRoleLabel(u.role)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => handleEditUser(u)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="handbooks" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Типы грузов</CardTitle>
                  <CardDescription>Категории для классификации грузов</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {CARGO_TYPES.map((type) => (
                      <div key={type.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div>
                          <p className="font-medium">{type.label}</p>
                          <p className="text-sm text-muted-foreground">{type.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Типы транспорта</CardTitle>
                  <CardDescription>Категории ТС в парке</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {VEHICLE_TYPES.map((type) => (
                      <div key={type} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <p className="font-medium">{type}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="data" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Управление данными</CardTitle>
                <CardDescription>Экспорт и импорт данных системы</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium">Экспорт данных</p>
                    <p className="text-sm text-muted-foreground">Скачать все данные в формате JSON</p>
                  </div>
                  <Button variant="outline" onClick={exportData}>
                    <Download className="h-4 w-4 mr-2" /> Экспорт
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium">PWA Приложение</p>
                    <p className="text-sm text-muted-foreground">Установите на телефон для быстрого доступа</p>
                  </div>
                  <Button variant="outline" onClick={() => {
                    if ('beforeinstallprompt' in window) {
                      // @ts-ignore
                      window.deferredPrompt?.prompt();
                    } else {
                      toast.info('Добавьте сайт на главный экран через меню браузера');
                    }
                  }}>
                    <Download className="h-4 w-4 mr-2" /> Установить
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
                  {user?.name?.charAt(0) || 'A'}
                </div>
                <div>
                  <p className="font-semibold text-foreground">{user?.name}</p>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                  <p className="text-xs text-primary font-medium mt-0.5 capitalize">
                    {getRoleLabel(user?.role || '')}
                  </p>
                </div>
              </div>
              <Button variant="destructive" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" /> Выйти
              </Button>
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center mt-8">
          ИС «НТЦ Зарница» v1.0 · Логистика · {new Date().getFullYear()}
        </p>
      </div>

      <UserDialog
        open={userDialogOpen}
        onOpenChange={setUserDialogOpen}
        user={selectedUser}
        onSuccess={loadData}
      />
    </div>
  );
}
