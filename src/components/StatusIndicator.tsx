import React from 'react';
import {AlertCircle, AlertTriangle, CheckCircle2, Info} from 'lucide-react';
import type {ClinicalStatus} from '../types/echo';

const STATUS_CONFIG: Record<
  ClinicalStatus,
  {label: string; textClass: string; Icon: React.ComponentType<{className?: string}>}
> = {
  normal: {
    label: 'Normal',
    textClass: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  limite: {
    label: 'Limítrofe',
    textClass: 'text-amber-700',
    Icon: Info,
  },
  alterado: {
    label: 'Alterado',
    textClass: 'text-orange-700',
    Icon: AlertTriangle,
  },
  critico: {
    label: 'Crítico',
    textClass: 'text-red-700',
    Icon: AlertCircle,
  },
};

export const StatusLabel: React.FC<{status: ClinicalStatus; className?: string}> = ({
  status,
  className = '',
}) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.normal;
  const Icon = cfg.Icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.textClass} ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
};

export function getStatusLabelText(status: ClinicalStatus): string {
  return (STATUS_CONFIG[status] || STATUS_CONFIG.normal).label;
}
