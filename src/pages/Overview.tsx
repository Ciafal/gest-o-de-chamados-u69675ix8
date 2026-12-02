import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  AlertOctagon,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Inbox,
  PlayCircle,
  ShieldAlert,
  Filter,
  Users,
  RotateCcw,
  Sparkles,
  Calendar,
  Layers,
  ChevronRight,
  Search,
  X,
  BarChart3,
  UserX,
  PauseCircle,
  Star,
  TrendingUp,
  RefreshCw,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { ticketsService } from '@/services/ticketsService'
import type { TicketRecord, TeamRecord, TicketStatus, TicketPriority } from '@/types/tickets'
import { STATUS_LABELS, PRIORITY_LABELS } from '@/types/tickets'

const CHART_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#65a30d',
  '#e11d48',
]

interface StatusCardDef {
  key: string
  label: string
  icon: React.ElementType
  color: string
  badge?: string
  query: Record<string, string>
}

const STATUS_CARDS: StatusCardDef[] = [
  {
    key: 'total',
    label: 'Total de Chamados',
    icon: Layers,
    color: 'text-slate-700 dark:text-slate-200',
    query: {},
  },
  {
    key: 'aberto',
    label: 'Abertos',
    icon: Inbox,
    color: 'text-blue-600',
    query: { status: 'aberto' },
  },
  {
    key: 'triagem',
    label: 'Em Triagem',
    icon: Filter,
    color: 'text-cyan-600',
    query: { status: 'triagem' },
  },
  {
    key: 'em_atendimento',
    label: 'Em Atendimento',
    icon: PlayCircle,
    color: 'text-indigo-600',
    query: { status: 'em_atendimento' },
  },
  {
    key: 'programado',
    label: 'Programados',
    icon: Calendar,
    color: 'text-teal-600',
    query: { status: 'programado' },
  },
  {
    key: 'aguardando_terceiros',
    label: 'Aguardando Terceiros',
    icon: Users,
    color: 'text-orange-600',
    query: { filter: 'terceiros' },
  },
  {
    key: 'aguardando_solicitante',
    label: 'Aguardando Solicitante',
    icon: RotateCcw,
    color: 'text-purple-600',
    query: { filter: 'solicitante' },
  },
  {
    key: 'aguardando_aprovacao',
    label: 'Aguardando Aprovação',
    icon: Star,
    color: 'text-amber-600',
    query: { filter: 'aprovacao' },
  },
  {
    key: 'com_impedimento',
    label: 'Com Impedimento',
    icon: PauseCircle,
    color: 'text-rose-600',
    query: { filter: 'impedimento' },
  },
  {
    key: 'concluidos',
    label: 'Concluídos',
    icon: CheckCircle2,
    color: 'text-emerald-600',
    query: { status: 'concluido' },
  },
  {
    key: 'atrasados',
    label: 'Atrasados (SLA)',
    icon: AlertOctagon,
    color: 'text-rose-600',
    query: { filter: 'overdue' },
  },
  {
    key: 'criticos',
    label: 'Críticos & Urgentes',
    icon: ShieldAlert,
    color: 'text-red-600',
    query: { filter: 'critical' },
  },
  {
    key: 'reabertos',
    label: 'Reabertos',
    icon: RotateCcw,
    color: 'text-fuchsia-600',
    query: { filter: 'reabertos' },
  },
  {
    key: 'sem_responsavel',
    label: 'Sem Responsável',
    icon: UserX,
    color: 'text-slate-500',
    query: { filter: 'sem_responsavel' },
  },
  {
    key: 'sla_warning',
    label: 'SLA Próximo do Vencimento',
    icon: Clock,
    color: 'text-amber-600',
    query: { filter: 'sla_warning' },
  },
]

const PERIOD_OPTIONS = [
  { value: 'all', label: 'Todo o Histórico', days: Infinity },
  { value: 'today', label: 'Hoje', days: 1 },
  { value: 'week', label: 'Esta Semana', days: 7 },
  { value: 'month', label: 'Este Mês', days: 30 },
  { value: 'year', label: 'Este Ano', days: 365 },
  { value: 'custom', label: 'Período Personalizado', days: 0 },
]

export default function Overview() {
  const navigate = useNavigate()

  const [tickets, setTickets] = useState<TicketRecord[]>([])
  const [teams, setTeams] = useState<TeamRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // Filters
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [selectedTeam, setSelectedTeam] = useState<string>('all')
  const [selectedCompany, setSelectedCompany] = useState<string>('all')
  const [selectedUnit, setSelectedUnit] = useState<string>('all')
  const [selectedAssignee, setSelectedAssignee] = useState<string>('all')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedProduct, setSelectedProduct] = useState<string>('all')
  const [selectedPriority, setSelectedPriority] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [searchFilter, setSearchFilter] = useState('')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    setHasError(false)
    try {
      const [tList, teamList] = await Promise.all([
        ticketsService.list('', '-created'),
        ticketsService.getTeams(),
      ])
      setTickets(tList)
      setTeams(teamList)
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard', err)
      setHasError(true)
      setErrorMessage(err instanceof Error ? err.message : 'Falha ao conectar ao banco de dados')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (selectedTeam !== 'all' && t.team_id !== selectedTeam) return false
      if (selectedCompany !== 'all' && t.company !== selectedCompany) return false
      if (selectedUnit !== 'all' && t.unit !== selectedUnit) return false
      if (selectedAssignee !== 'all' && t.assigned_to !== selectedAssignee) return false
      if (selectedCategory !== 'all' && t.category_id !== selectedCategory) return false
      if (selectedProduct !== 'all' && t.product !== selectedProduct) return false
      if (selectedPriority !== 'all' && t.priority !== selectedPriority) return false
      if (selectedStatus !== 'all' && t.status !== selectedStatus) return false
      if (searchFilter) {
        const term = searchFilter.toLowerCase()
        const matchCode = t.code.toLowerCase().includes(term)
        const matchTitle = t.title.toLowerCase().includes(term)
        const matchReq = (t.requester_name || '').toLowerCase().includes(term)
        if (!matchCode && !matchTitle && !matchReq) return false
      }

      if (selectedPeriod !== 'all') {
        const ticketDate = new Date(t.created).getTime()
        if (selectedPeriod === 'today') {
          const startOfDay = new Date()
          startOfDay.setHours(0, 0, 0, 0)
          if (ticketDate < startOfDay.getTime()) return false
        } else if (selectedPeriod === 'week') {
          const oneWeek = 7 * 24 * 3600 * 1000
          if (Date.now() - ticketDate > oneWeek) return false
        } else if (selectedPeriod === 'month') {
          const oneMonth = 30 * 24 * 3600 * 1000
          if (Date.now() - ticketDate > oneMonth) return false
        } else if (selectedPeriod === 'year') {
          const startOfYear = new Date(new Date().getFullYear(), 0, 1)
          if (ticketDate < startOfYear.getTime()) return false
        } else if (selectedPeriod === 'custom') {
          if (customStart) {
            const start = new Date(customStart + 'T00:00:00').getTime()
            if (ticketDate < start) return false
          }
          if (customEnd) {
            const end = new Date(customEnd + 'T23:59:59').getTime()
            if (ticketDate > end) return false
          }
        }
      }

      return true
    })
  }, [
    tickets,
    selectedTeam,
    selectedCompany,
    selectedUnit,
    selectedAssignee,
    selectedCategory,
    selectedProduct,
    selectedPriority,
    selectedStatus,
    searchFilter,
    selectedPeriod,
    customStart,
    customEnd,
  ])

  // ── Indicators ─────────────────────────────────────────────
  const overdueTickets = filteredTickets.filter(
    (t) =>
      t.sla_status === 'breached' ||
      (t.sla_resolution_due &&
        new Date(t.sla_resolution_due).getTime() < Date.now() &&
        !['concluido', 'encerrado'].includes(t.status)),
  )
  const criticalTickets = filteredTickets.filter(
    (t) => t.priority === 'critical' || t.priority === 'urgent',
  )
  const slaWarningTickets = filteredTickets.filter((t) => t.sla_status === 'warning')
  const reabertos = filteredTickets.filter((t) => (t.reopened_count ?? 0) > 0)
  const comImpedimento = filteredTickets.filter((t) => !!t.impediment_reason)
  const semResponsavel = filteredTickets.filter((t) => !t.assigned_to)
  const concluidos = filteredTickets.filter((t) => ['concluido', 'encerrado'].includes(t.status))
  const abertosNaoConcluidos = filteredTickets.filter(
    (t) => !['concluido', 'encerrado'].includes(t.status),
  )

  const cardCounts: Record<string, number> = {
    total: filteredTickets.length,
    aberto: filteredTickets.filter((t) => t.status === 'aberto').length,
    triagem: filteredTickets.filter((t) => t.status === 'triagem').length,
    em_atendimento: filteredTickets.filter((t) => t.status === 'em_atendimento').length,
    programado: filteredTickets.filter((t) => t.status === 'programado').length,
    aguardando_terceiros: comImpedimento.filter((t) => t.impediment_reason === 'terceiros').length,
    aguardando_solicitante: filteredTickets.filter((t) => t.status === 'em_validacao').length,
    aguardando_aprovacao: filteredTickets.filter((t) => t.status === 'concluido').length,
    com_impedimento: comImpedimento.length,
    concluidos: concluidos.length,
    atrasados: overdueTickets.length,
    criticos: criticalTickets.length,
    reabertos: reabertos.length,
    sem_responsavel: semResponsavel.length,
    sla_warning: slaWarningTickets.length,
  }

  const handleCardClick = (card: StatusCardDef) => {
    const params = new URLSearchParams()
    Object.entries(card.query).forEach(([k, v]) => params.set(k, v))
    // carry over the dashboard's own filters
    if (selectedTeam !== 'all') params.set('team', selectedTeam)
    if (selectedPriority !== 'all') params.set('priority', selectedPriority)
    navigate(`/chamados?${params.toString()}`)
  }

  // ── Chart data ─────────────────────────────────────────────
  const byStatus = useMemo(
    () =>
      (
        [
          'aberto',
          'triagem',
          'programado',
          'em_atendimento',
          'em_validacao',
          'concluido',
          'encerrado',
        ] as TicketStatus[]
      )
        .map((st) => ({
          name: STATUS_LABELS[st],
          value: filteredTickets.filter((t) => t.status === st).length,
        }))
        .filter((d) => d.value > 0),
    [filteredTickets],
  )

  const byPriority = useMemo(
    () =>
      (['critical', 'urgent', 'high', 'medium', 'low'] as TicketPriority[])
        .map((p) => ({
          name: PRIORITY_LABELS[p].label,
          value: filteredTickets.filter((t) => t.priority === p).length,
        }))
        .filter((d) => d.value > 0),
    [filteredTickets],
  )

  const byTeam = useMemo(() => {
    const teamMap = new Map<string, { name: string; abertos: number; concluidos: number }>()
    teams.forEach((team) => teamMap.set(team.id, { name: team.name, abertos: 0, concluidos: 0 }))
    filteredTickets.forEach((t) => {
      if (!t.team_id) return
      const entry = teamMap.get(t.team_id)
      if (!entry) return
      if (['concluido', 'encerrado'].includes(t.status)) entry.concluidos++
      else entry.abertos++
    })
    return Array.from(teamMap.values())
  }, [filteredTickets, teams])

  const byAssignee = useMemo(() => {
    const assigneeMap = new Map<string, number>()
    filteredTickets.forEach((t) => {
      const name = t.expand?.assigned_to?.name || 'Sem responsável'
      assigneeMap.set(name, (assigneeMap.get(name) || 0) + 1)
    })
    return Array.from(assigneeMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
  }, [filteredTickets])

  const byCategory = useMemo(() => {
    const catMap = new Map<string, number>()
    filteredTickets.forEach((t) => {
      const name = t.expand?.category_id?.name || 'Sem categoria'
      catMap.set(name, (catMap.get(name) || 0) + 1)
    })
    return Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)
  }, [filteredTickets])

  const slaCompliance = useMemo(() => {
    const withSla = filteredTickets.filter((t) => !!t.sla_resolution_due)
    const onTime = withSla.filter(
      (t) =>
        t.sla_status === 'normal' ||
        (['concluido', 'encerrado'].includes(t.status) &&
          t.resolved_at &&
          new Date(t.resolved_at).getTime() <= new Date(t.sla_resolution_due!).getTime()),
    )
    const pct = withSla.length > 0 ? Math.round((onTime.length / withSla.length) * 100) : 0
    return {
      pct,
      onTime: onTime.length,
      total: withSla.length,
      chart: [
        { name: 'No Prazo', value: onTime.length },
        { name: 'Fora do Prazo', value: withSla.length - onTime.length },
      ],
    }
  }, [filteredTickets])

  const trendData = useMemo(() => {
    // Evolution: opened vs completed per day in the last 14 days
    const days: { date: string; abertos: number; concluidos: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      d.setHours(0, 0, 0, 0)
      const start = d.getTime()
      const end = start + 24 * 3600 * 1000
      days.push({
        date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        abertos: tickets.filter((t) => {
          const c = new Date(t.created).getTime()
          return c >= start && c < end
        }).length,
        concluidos: tickets.filter((t) => {
          if (!t.resolved_at && !t.closed_at) return false
          const c = new Date(t.resolved_at || t.closed_at!).getTime()
          return c >= start && c < end
        }).length,
      })
    }
    return days
  }, [tickets])

  const backlogData = useMemo(() => {
    // Backlog evolution: cumulative open tickets over the last 14 days
    const days: { date: string; backlog: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      d.setHours(23, 59, 59, 0)
      const end = d.getTime()
      days.push({
        date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        backlog: tickets.filter((t) => {
          const created = new Date(t.created).getTime()
          const resolved = t.resolved_at || t.closed_at
          const resolvedTime = resolved ? new Date(resolved).getTime() : Infinity
          return created <= end && resolvedTime > end
        }).length,
      })
    }
    return days
  }, [tickets])

  const agingData = useMemo(() => {
    // Aging: how long open tickets have been waiting
    const buckets = [
      { name: '0-2 dias', min: 0, max: 2 },
      { name: '3-7 dias', min: 3, max: 7 },
      { name: '8-15 dias', min: 8, max: 15 },
      { name: '16-30 dias', min: 16, max: 30 },
      { name: '+30 dias', min: 31, max: Infinity },
    ]
    return buckets.map((b) => ({
      name: b.name,
      value: abertosNaoConcluidos.filter((t) => {
        const days = (Date.now() - new Date(t.created).getTime()) / (24 * 3600 * 1000)
        return days >= b.min && days <= b.max
      }).length,
    }))
  }, [abertosNaoConcluidos])

  const hoursData = useMemo(() => {
    const teamsWithHours = new Map<string, { est: number; real: number }>()
    filteredTickets.forEach((t) => {
      const name = t.expand?.team_id?.name || 'Sem equipe'
      const entry = teamsWithHours.get(name) || { est: 0, real: 0 }
      entry.est += t.estimated_hours || 0
      entry.real += t.spent_hours || 0
      teamsWithHours.set(name, entry)
    })
    return Array.from(teamsWithHours.entries())
      .map(([name, v]) => ({ name, Estimadas: v.est, Realizadas: v.real }))
      .slice(0, 8)
  }, [filteredTickets])

  // Filter option lists
  const companies = Array.from(new Set(tickets.map((t) => t.company).filter(Boolean))) as string[]
  const units = Array.from(new Set(tickets.map((t) => t.unit).filter(Boolean))) as string[]
  const products = Array.from(new Set(tickets.map((t) => t.product).filter(Boolean))) as string[]
  const assignees = useMemo(() => {
    const map = new Map<string, string>()
    tickets.forEach((t) => {
      if (t.assigned_to) map.set(t.assigned_to, t.expand?.assigned_to?.name || t.assigned_to)
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [tickets])
  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>()
    tickets.forEach((t) => {
      if (t.category_id) map.set(t.category_id, t.expand?.category_id?.name || t.category_id)
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [tickets])

  const isEmptyDatabase = !isLoading && !hasError && tickets.length === 0

  // ── Render states ─────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-6 pb-12" aria-busy="true" aria-live="polite">
        <div className="border-b pb-5">
          <Skeleton className="h-8 w-96" />
          <Skeleton className="h-4 w-72 mt-2" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
        <span className="sr-only">Carregando dashboard...</span>
      </div>
    )
  }

  if (hasError) {
    return (
      <div className="space-y-6 pb-12">
        <Card className="border-rose-300 dark:border-rose-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
              Não foi possível carregar o dashboard
            </CardTitle>
            <CardDescription>
              Ocorreu um erro ao consultar os chamados no banco de dados. Verifique sua conexão e
              tente novamente.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground font-mono bg-rose-50 dark:bg-rose-950/30 p-3 rounded border border-rose-200">
              {errorMessage}
            </p>
            <Button onClick={loadData} className="bg-indigo-600 text-white">
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isEmptyDatabase) {
    return (
      <div className="space-y-6 pb-12">
        <div className="border-b pb-5">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-indigo-600" />
            Visão Geral & Indicadores de Chamados
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Painel executivo de chamados das unidades Ciafal
          </p>
        </div>
        <Card className="border-dashed border-2">
          <CardContent className="py-16 text-center space-y-4">
            <Inbox className="h-12 w-12 text-slate-300 mx-auto" />
            <div>
              <div className="text-lg font-semibold">Nenhum chamado registrado ainda</div>
              <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1">
                Os indicadores e gráficos aparecerão assim que o primeiro chamado for aberto. Todos
                os contadores estão zerados.
              </p>
            </div>
            <Button onClick={() => navigate('/abrir-chamado')} className="bg-indigo-600 text-white">
              Abrir Primeiro Chamado
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Main render ────────────────────────────────────────────
  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-indigo-600" />
            Visão Geral & Indicadores de Chamados
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Painel executivo com cards clicáveis por status, SLA e criticidade para controle de
            todas as unidades Ciafal
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => navigate('/abrir-chamado')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
          >
            Abrir Novo Chamado
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/ia-chat')}
            className="border-purple-300 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40"
          >
            <Sparkles className="h-4 w-4 mr-1.5 text-purple-600" />
            Análise com IA
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 bg-white dark:bg-slate-900 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label
              htmlFor="period-filter"
              className="text-xs font-semibold text-muted-foreground block mb-1"
            >
              Período de Abertura
            </label>
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger id="period-filter" className="text-xs h-9">
                <SelectValue placeholder="Selecione o período" />
              </SelectTrigger>
              <SelectContent>
                {PERIOD_OPTIONS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedPeriod === 'custom' && (
            <>
              <div>
                <label
                  htmlFor="custom-start"
                  className="text-xs font-semibold text-muted-foreground block mb-1"
                >
                  Data Inicial
                </label>
                <Input
                  id="custom-start"
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-end"
                  className="text-xs font-semibold text-muted-foreground block mb-1"
                >
                  Data Final
                </label>
                <Input
                  id="custom-end"
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="company-filter"
              className="text-xs font-semibold text-muted-foreground block mb-1"
            >
              Empresa / Filial
            </label>
            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
              <SelectTrigger id="company-filter" className="text-xs h-9">
                <SelectValue placeholder="Todas as unidades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Empresas</SelectItem>
                {companies.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label
              htmlFor="unit-filter"
              className="text-xs font-semibold text-muted-foreground block mb-1"
            >
              Unidade / Galpão
            </label>
            <Select value={selectedUnit} onValueChange={setSelectedUnit}>
              <SelectTrigger id="unit-filter" className="text-xs h-9">
                <SelectValue placeholder="Todas as unidades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Unidades</SelectItem>
                {units.map((u) => (
                  <SelectItem key={u} value={u}>
                    {u}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label
              htmlFor="team-filter"
              className="text-xs font-semibold text-muted-foreground block mb-1"
            >
              Equipe Responsável
            </label>
            <Select value={selectedTeam} onValueChange={setSelectedTeam}>
              <SelectTrigger id="team-filter" className="text-xs h-9">
                <SelectValue placeholder="Todas as equipes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Equipes</SelectItem>
                {teams.map((team) => (
                  <SelectItem key={team.id} value={team.id}>
                    {team.name} ({team.code || 'EQUIPE'})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label
              htmlFor="assignee-filter"
              className="text-xs font-semibold text-muted-foreground block mb-1"
            >
              Responsável
            </label>
            <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
              <SelectTrigger id="assignee-filter" className="text-xs h-9">
                <SelectValue placeholder="Todos os responsáveis" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Responsáveis</SelectItem>
                {assignees.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label
              htmlFor="product-filter"
              className="text-xs font-semibold text-muted-foreground block mb-1"
            >
              Produto
            </label>
            <Select value={selectedProduct} onValueChange={setSelectedProduct}>
              <SelectTrigger id="product-filter" className="text-xs h-9">
                <SelectValue placeholder="Todos os produtos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Produtos</SelectItem>
                {products.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label
              htmlFor="search-filter"
              className="text-xs font-semibold text-muted-foreground block mb-1"
            >
              Buscar
            </label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="search-filter"
                placeholder="Código, título ou solicitante..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-8 text-xs h-9"
              />
            </div>
          </div>
        </div>

        {/* Advanced filters toggle */}
        <button
          type="button"
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          className="mt-3 text-xs font-medium text-indigo-600 dark:text-indigo-400 flex items-center gap-1 hover:underline"
        >
          <Filter className="h-3 w-3" />
          {showAdvancedFilters
            ? 'Ocultar filtros avançados'
            : 'Mais filtros (categoria, prioridade, status)'}
        </button>

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t">
            <div>
              <label
                htmlFor="category-filter"
                className="text-xs font-semibold text-muted-foreground block mb-1"
              >
                Categoria
              </label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger id="category-filter" className="text-xs h-9">
                  <SelectValue placeholder="Todas as categorias" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Categorias</SelectItem>
                  {categoryOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label
                htmlFor="priority-filter"
                className="text-xs font-semibold text-muted-foreground block mb-1"
              >
                Prioridade
              </label>
              <Select value={selectedPriority} onValueChange={setSelectedPriority}>
                <SelectTrigger id="priority-filter" className="text-xs h-9">
                  <SelectValue placeholder="Todas as prioridades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Prioridades</SelectItem>
                  <SelectItem value="critical">Crítica (P1)</SelectItem>
                  <SelectItem value="urgent">Urgente (P2)</SelectItem>
                  <SelectItem value="high">Alta (P3)</SelectItem>
                  <SelectItem value="medium">Média (P4)</SelectItem>
                  <SelectItem value="low">Baixa (P5)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label
                htmlFor="status-filter"
                className="text-xs font-semibold text-muted-foreground block mb-1"
              >
                Status
              </label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger id="status-filter" className="text-xs h-9">
                  <SelectValue placeholder="Todos os status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Status</SelectItem>
                  {Object.entries(STATUS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedPeriod('all')
                  setCustomStart('')
                  setCustomEnd('')
                  setSelectedCompany('all')
                  setSelectedUnit('all')
                  setSelectedTeam('all')
                  setSelectedAssignee('all')
                  setSelectedCategory('all')
                  setSelectedProduct('all')
                  setSelectedPriority('all')
                  setSelectedStatus('all')
                  setSearchFilter('')
                }}
                className="text-xs text-muted-foreground hover:text-rose-600"
              >
                <X className="h-3 w-3 mr-1" />
                Limpar todos os filtros
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Status cards grid */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Cards de Indicadores (clique para ver a lista filtrada)
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {STATUS_CARDS.map((card) => {
            const Icon = card.icon
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => handleCardClick(card)}
                className="text-left p-3 rounded-lg border bg-card hover:border-indigo-400 hover:shadow-sm transition flex items-center justify-between gap-2 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none"
              >
                <div className="min-w-0">
                  <div className={`text-[11px] font-medium leading-tight ${card.color}`}>
                    {card.label}
                  </div>
                  <div className="text-2xl font-extrabold mt-0.5">{cardCounts[card.key]}</div>
                </div>
                <Icon className="h-5 w-5 shrink-0 text-slate-300 dark:text-slate-600" />
              </button>
            )
          })}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Opened vs Closed trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              Abertos vs Concluídos (últimos 14 dias)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="abertos"
                  name="Abertos"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="concluidos"
                  name="Concluídos"
                  stroke="#059669"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Backlog evolution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Layers className="h-4 w-4 text-orange-600" />
              Evolução do Backlog (últimos 14 dias)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={backlogData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="backlog"
                  name="Backlog"
                  stroke="#ea580c"
                  fill="#fed7aa"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By Status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Chamados por Status</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {byStatus.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Nenhum chamado no filtro atual
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byStatus}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
                  >
                    {byStatus.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* By Priority */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Chamados por Prioridade</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {byPriority.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                Nenhum chamado no filtro atual
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byPriority}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
                  >
                    {byPriority.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[(i + 3) % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* By Team */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">
              Abertos vs Concluídos por Equipe
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byTeam}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="abertos" name="Abertos" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="concluidos" name="Concluídos" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By Assignee */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Chamados por Responsável</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byAssignee} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="value" name="Chamados" fill="#7c3aed" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By Category */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Chamados por Categoria</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="value" name="Chamados" fill="#0891b2" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* SLA compliance */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Cumprimento de SLA</CardTitle>
          </CardHeader>
          <CardContent className="h-64 space-y-2">
            <div className="text-center">
              <div className="text-4xl font-extrabold text-emerald-600">{slaCompliance.pct}%</div>
              <p className="text-xs text-muted-foreground">
                {slaCompliance.onTime} de {slaCompliance.total} chamados dentro do prazo
              </p>
            </div>
            {slaCompliance.total === 0 ? (
              <div className="h-28 flex items-center justify-center text-xs text-muted-foreground">
                Nenhum chamado com SLA definido
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slaCompliance.chart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                  >
                    <Cell fill="#059669" />
                    <Cell fill="#dc2626" />
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Aging */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Aging (tempo em aberto)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="value" name="Chamados" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Estimated vs Realized hours */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">
              Horas Estimadas vs Realizadas (por equipe)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hoursData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Estimadas" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Realizadas" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Operational queue table */}
      <Card>
        <CardHeader className="p-5 pb-3 border-b">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">
                Fila Operacional de Chamados
              </CardTitle>
              <CardDescription className="text-xs">
                Visualização rápida com status, equipe, SLA e prioridade em estrelas
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/chamados')}
              className="text-xs flex items-center gap-1"
            >
              <span>Abrir Quadro Completo</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredTickets.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Nenhum chamado corresponde aos filtros aplicados.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900 uppercase text-muted-foreground border-b font-medium">
                  <tr>
                    <th className="p-3">Código</th>
                    <th className="p-3">Título do Chamado</th>
                    <th className="p-3">Equipe</th>
                    <th className="p-3">Prioridade</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Solicitante</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredTickets.slice(0, 8).map((ticket) => {
                    const prio = PRIORITY_LABELS[ticket.priority]
                    return (
                      <tr
                        key={ticket.id}
                        onClick={() => navigate(`/chamados/${ticket.id}`)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition cursor-pointer"
                      >
                        <td className="p-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {ticket.code}
                        </td>
                        <td className="p-3 font-medium text-slate-900 dark:text-slate-100 max-w-xs truncate">
                          {ticket.title}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {ticket.expand?.team_id?.name || 'Geral'}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${prio.color}`}
                          >
                            {prio.label} ({'★'.repeat(prio.stars)})
                          </span>
                        </td>
                        <td className="p-3">
                          <Badge variant="secondary" className="text-[10px]">
                            {STATUS_LABELS[ticket.status]}
                          </Badge>
                        </td>
                        <td className="p-3 text-muted-foreground">{ticket.requester_name}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
