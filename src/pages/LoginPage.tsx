import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Truck, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setError('');
    
    if (!email) {
      setError('Введите email');
      return false;
    }
    if (!password) {
      setError('Введите пароль');
      return false;
    }
    
    setIsLoading(true);
    
    try {
      const success = await login(email, password);
      if (success) {
        navigate('/dashboard');
      } else {
        setError('Неверные учётные данные');
      }
    } catch (err) {
      setError('Ошибка входа. Попробуйте позже.');
    } finally {
      setIsLoading(false);
    }
    
    return false;
  };

  return (
    <div className="min-h-screen flex bg-background">
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-6">
              <Truck className="h-7 w-7 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Добро пожаловать</h1>
            <p className="text-muted-foreground mt-1">ООО «НТЦ Зарница» — Логистика</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                className="w-full h-11 rounded-lg border border-border bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="Введите email"
                disabled={isLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Пароль</label>
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                className="w-full h-11 rounded-lg border border-border bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="Введите пароль"
                disabled={isLoading}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input type="checkbox" id="remember" className="rounded border-border" defaultChecked />
              <label htmlFor="remember" className="text-sm text-muted-foreground">Запомнить меня</label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Вход...' : 'Войти'}
            </button>
          </form>
        </div>
      </div>

      <div className="hidden lg:flex flex-1 items-center justify-center bg-primary/5 relative overflow-hidden">
        <div className="text-center max-w-md px-8">
          <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-8">
            <Truck className="h-12 w-12 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-3">Управление логистикой</h2>
          <p className="text-muted-foreground">
            Полный контроль над транспортом, водителями, заявками и маршрутами в одной системе
          </p>
          <div className="flex gap-8 justify-center mt-10">
            <div>
              <p className="text-3xl font-bold text-primary">23</p>
              <p className="text-sm text-muted-foreground">Транспорт</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-primary">18</p>
              <p className="text-sm text-muted-foreground">Водителей</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-primary">145</p>
              <p className="text-sm text-muted-foreground">Рейсов</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
