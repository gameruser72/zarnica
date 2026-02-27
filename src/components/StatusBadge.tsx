import { cn } from '@/lib/utils';
import type { OrderStatus, Vehicle, Driver } from '@/lib/mock-data';

type StatusVariant = 'success' | 'warning' | 'danger' | 'info' | 'muted';

function getOrderStatusVariant(status: OrderStatus): StatusVariant {
  switch (status) {
    case 'completed': case 'delivered': return 'success';
    case 'in_progress': case 'in_transit': return 'warning';
    case 'cancelled': return 'danger';
    case 'new': return 'info';
    default: return 'muted';
  }
}

function getVehicleStatusVariant(status: Vehicle['status']): StatusVariant {
  switch (status) {
    case 'active': return 'success';
    case 'repair': return 'warning';
    case 'inactive': return 'muted';
  }
}

function getDriverStatusVariant(status: Driver['status']): StatusVariant {
  switch (status) {
    case 'available': return 'success';
    case 'on_route': return 'warning';
    case 'day_off': return 'muted';
    case 'sick': return 'danger';
  }
}

const variantClasses: Record<StatusVariant, string> = {
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-destructive/10 text-destructive',
  info: 'bg-info/10 text-info',
  muted: 'bg-muted text-muted-foreground',
};

interface StatusBadgeProps {
  label: string;
  variant: StatusVariant;
  className?: string;
}

export function StatusBadge({ label, variant, className }: StatusBadgeProps) {
  return (
    <span className={cn('status-badge', variantClasses[variant], className)}>
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status, label }: { status: OrderStatus; label: string }) {
  return <StatusBadge label={label} variant={getOrderStatusVariant(status)} />;
}

export function VehicleStatusBadge({ status, label }: { status: Vehicle['status']; label: string }) {
  return <StatusBadge label={label} variant={getVehicleStatusVariant(status)} />;
}

export function DriverStatusBadge({ status, label }: { status: Driver['status']; label: string }) {
  return <StatusBadge label={label} variant={getDriverStatusVariant(status)} />;
}
