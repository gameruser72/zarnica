import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  trend?: string;
  className?: string;
}

export function StatCard({ icon, label, value, trend, className }: StatCardProps) {
  return (
    <div className={cn("stat-card flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{icon}</span>
        {trend && <span className="text-xs font-medium text-success">{trend}</span>}
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
