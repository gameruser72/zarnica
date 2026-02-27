import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/AppLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import TransportPage from "./pages/TransportPage";
import DriversPage from "./pages/DriversPage";
import OrdersPage from "./pages/OrdersPage";
import CreateOrderPage from "./pages/CreateOrderPage";
import RoutesPage from "./pages/RoutesPage";
import WarehousePage from "./pages/WarehousePage";
import AnalyticsPage from "./pages/AnalyticsPage";
import NotificationsPage from "./pages/NotificationsPage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";

import DriverDashboard from "./pages/driver/DriverDashboard";
import DispatcherDashboard from "./pages/dispatcher/DispatcherDashboard";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isAuthenticated) return <Navigate to="/" replace />;
  
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    if (user.role === 'driver') return <Navigate to="/driver" replace />;
    if (user.role === 'dispatcher') return <Navigate to="/dispatcher" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
}

function RoleRedirect() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/" replace />;

  switch (user?.role) {
    case 'driver':
      return <Navigate to="/driver" replace />;
    case 'dispatcher':
      return <Navigate to="/dispatcher" replace />;
    case 'admin':
    default:
      return <Navigate to="/dashboard" replace />;
  }
}

function AppRoutes() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <Routes>

      <Route path="/" element={isAuthenticated ? <RoleRedirect /> : <LoginPage />} />
      
      <Route element={<ProtectedRoute allowedRoles={['driver']}><AppLayout /></ProtectedRoute>}>
        <Route path="/driver" element={<DriverDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['dispatcher', 'admin']}><AppLayout /></ProtectedRoute>}>
        <Route path="/dispatcher" element={<DispatcherDashboard />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/drivers" element={<DriversPage />} />
        <Route path="/transport" element={<TransportPage />} />
        <Route path="/routes" element={<RoutesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']}><AppLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/transport" element={<TransportPage />} />
        <Route path="/drivers" element={<DriversPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/create" element={<CreateOrderPage />} />
        <Route path="/routes" element={<RoutesPage />} />
        <Route path="/warehouse" element={<WarehousePage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
