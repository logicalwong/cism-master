import type { DomainId, DomainMeta } from '@/types/cism';

/**
 * ISACA CISM Exam Content Outline (effective Nov 3, 2026)
 * Domain weights sum strictly to 100%: 18% + 20% + 33% + 29%.
 */
export const DOMAINS: Record<DomainId, DomainMeta> = {
  1: {
    id: 1,
    name: 'Governance',
    full: 'Domain 1 — Information Security Governance',
    weightLabel: '18%',
    weightRatio: 0.18,
    dot: '🔵',
    color: '#2563eb',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    bar: 'bg-blue-600',
  },
  2: {
    id: 2,
    name: 'Risk Management',
    full: 'Domain 2 — Information Risk Management',
    weightLabel: '20%',
    weightRatio: 0.2,
    dot: '🟠',
    color: '#ea580c',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    bar: 'bg-orange-500',
  },
  3: {
    id: 3,
    name: 'Security Program',
    full: 'Domain 3 — Information Security Program',
    weightLabel: '33%',
    weightRatio: 0.33,
    dot: '🟣',
    color: '#7c3aed',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    bar: 'bg-purple-600',
  },
  4: {
    id: 4,
    name: 'Incident Mgmt',
    full: 'Domain 4 — Incident Management',
    weightLabel: '29%',
    weightRatio: 0.29,
    dot: '🟢',
    color: '#059669',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    bar: 'bg-emerald-600',
  },
};

export const DOMAIN_IDS: DomainId[] = [1, 2, 3, 4];
