export type TicketStatus =
  | 'aberto'
  | 'triagem'
  | 'programado'
  | 'em_atendimento'
  | 'em_validacao'
  | 'concluido'
  | 'encerrado'

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent' | 'critical'

export type SlaStatus = 'normal' | 'warning' | 'breached' | 'paused'

export interface UserRecord {
  id: string
  email: string
  name: string
  role?: 'admin' | 'coordinator' | 'technician' | 'requester'
  department?: string
  phone?: string
  avatar?: string
  created: string
  updated: string
}

export interface TeamRecord {
  id: string
  name: string
  code?: string
  description?: string
  leader_id?: string
  members?: string[]
  active?: boolean
  working_hours?: string
  auto_assign_rule?: 'round_robin' | 'least_busy' | 'manual'
  required_fields?: string[] | string
  created: string
  updated: string
  expand?: {
    leader_id?: UserRecord
    members?: UserRecord[]
  }
}

export interface TicketCategoryRecord {
  id: string
  name: string
  description?: string
  team_id?: string
  subcategories?: string[] | string
  default_priority?: TicketPriority
  sla_first_response_hours?: number
  sla_resolution_hours?: number
  checklist_template?: string[] | string
  required_fields?: string[] | string
  active?: boolean
  created: string
  updated: string
  expand?: {
    team_id?: TeamRecord
  }
}

export interface SlaPolicyRecord {
  id: string
  name: string
  description?: string
  priority?: TicketPriority
  first_response_limit_hours: number
  start_limit_hours?: number
  resolution_limit_hours: number
  validation_limit_hours?: number
  business_hours_only?: boolean
  escalation_warning_percent?: number
  active?: boolean
  created: string
  updated: string
}

export interface TicketRecord {
  id: string
  code: string
  sequential_number?: number
  title: string
  description?: string
  company?: string
  unit?: string
  department?: string
  status: TicketStatus
  priority: TicketPriority
  category_id?: string
  subcategory?: string
  team_id?: string
  assigned_to?: string
  requester_id: string
  requester_name?: string
  requester_email?: string
  impact?: 'low' | 'medium' | 'high'
  urgency?: 'low' | 'medium' | 'high'
  sla_policy_id?: string
  sla_first_response_due?: string
  sla_resolution_due?: string
  first_responded_at?: string
  resolved_at?: string
  closed_at?: string
  sla_status?: SlaStatus
  estimated_hours?: number
  spent_hours?: number
  scheduled_date?: string
  resolution_notes?: string
  rating_score?: number
  rating_comment?: string
  reopened_count?: number
  impediment_reason?: string
  phone?: string
  customer?: string
  product?: string
  tags?: string[] | string
  additional_info?: string
  expected_start_date?: string
  expected_end_date?: string
  actual_start_date?: string
  actual_end_date?: string
  completion_percent?: number
  observers?: string[]
  additional_assignees?: string[]
  parent_ticket_id?: string
  related_ticket_ids?: string[]
  created: string
  updated: string
  expand?: {
    category_id?: TicketCategoryRecord
    team_id?: TeamRecord
    assigned_to?: UserRecord
    requester_id?: UserRecord
    sla_policy_id?: SlaPolicyRecord
  }
}

export interface TicketHistoryRecord {
  id: string
  ticket_id: string
  user_id?: string
  user_name?: string
  action: string
  previous_status?: string
  new_status?: string
  notes?: string
  metadata?: unknown
  created: string
  updated: string
}

export interface TicketMessageRecord {
  id: string
  ticket_id: string
  user_id?: string
  user_name?: string
  type: 'external' | 'internal' | 'system'
  message: string
  attachments?: string[]
  mentions?: string[]
  created: string
  updated: string
  expand?: {
    user_id?: UserRecord
  }
}

export interface TicketTimelogRecord {
  id: string
  ticket_id: string
  user_id: string
  user_name?: string
  date: string
  duration_minutes: number
  description: string
  billable?: boolean
  approved?: boolean
  created: string
  updated: string
  expand?: {
    user_id?: UserRecord
    ticket_id?: TicketRecord
  }
}

export interface TicketTaskRecord {
  id: string
  ticket_id: string
  title: string
  done: boolean
  assigned_to?: string
  due_date?: string
  order?: number
  created: string
  updated: string
}

export interface KnowledgeArticleRecord {
  id: string
  title: string
  summary?: string
  content: string
  category?: string
  tags?: string[] | string
  source_ticket_id?: string
  author_id?: string
  views?: number
  helpful_count?: number
  is_public?: boolean
  created: string
  updated: string
  expand?: {
    author_id?: UserRecord
  }
}

export interface TicketAttachmentRecord {
  id: string
  ticket_id: string
  file: string
  file_name: string
  file_size?: number
  content_type?: string
  uploader_id?: string
  created: string
  updated: string
  expand?: {
    uploader_id?: UserRecord
  }
}

export interface SystemNotificationRecord {
  id: string
  user_id: string
  title: string
  message: string
  ticket_id?: string
  read?: boolean
  link?: string
  created: string
  updated: string
}

export const STATUS_LABELS: Record<TicketStatus, string> = {
  aberto: 'Aberto',
  triagem: 'Triagem',
  programado: 'Programado',
  em_atendimento: 'Em Atendimento',
  em_validacao: 'Em Validação',
  concluido: 'Concluído',
  encerrado: 'Encerrado',
}

export const STATUS_ORDER: TicketStatus[] = [
  'aberto',
  'triagem',
  'programado',
  'em_atendimento',
  'em_validacao',
  'concluido',
  'encerrado',
]

export const PRIORITY_LABELS: Record<
  TicketPriority,
  { label: string; stars: number; color: string }
> = {
  low: { label: 'Baixa (P5)', stars: 1, color: 'text-slate-500 bg-slate-100 dark:bg-slate-800' },
  medium: { label: 'Média (P4)', stars: 2, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40' },
  high: { label: 'Alta (P3)', stars: 3, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40' },
  urgent: {
    label: 'Urgente (P2)',
    stars: 4,
    color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40',
  },
  critical: { label: 'Crítica (P1)', stars: 5, color: 'text-red-600 bg-red-50 dark:bg-red-950/40' },
}

export const SLA_STATUS_LABELS: Record<SlaStatus, { label: string; badge: string; dot: string }> = {
  normal: {
    label: 'No Prazo',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  warning: {
    label: 'Em Risco',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  breached: {
    label: 'Atrasado',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  paused: {
    label: 'Pausado',
    badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
}
