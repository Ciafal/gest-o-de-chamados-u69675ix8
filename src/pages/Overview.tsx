import React, { useState, useEffect } from 'react'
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
  ArrowUpRight,
  TrendingUp,
  Filter,
  Users,
  Building,
  RotateCcw,
  Sparkles,
  Calendar,
  Layers,
  ChevronRight,
  Search,
} from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { ticketsService } from '@/services/ticketsService'
import type { TicketRecord, TeamRecord, TicketStatus } from '@/types/tickets'
import { STATUS_LABELS, PRIORITY_LABELS, SLA_STATUS_LABELS } from '@/types/tickets'

export default function Overview() {
  const navigate = useNavigate()

  const [tickets, setTickets] = useState<TicketRecord[]>([])
  const [teams, setTeams] = useState<TeamRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filters
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all')
  const [selectedTeam, setSelectedTeam] = useState<string>('all')
  const [selectedCompany, setSelectedCompany] = useState<string>('all')
  const [searchFilter, setSearchFilter] = useState('')

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [tList, teamList] = await Promise.all([
        ticketsService.list('', '-created'),
        ticketsService.getTeams(),
      ])
      setTickets(tList)
      setTeams(teamList)
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Filtered tickets
  const filteredTickets = tickets.filter((t) => {
    if (selectedTeam !== 'all' && t.team_id !== selectedTeam) return false
    if (selectedCompany !== 'all' && t.company !== selectedCompany) return false
    if (searchFilter) {
      const term = searchFilter.toLowerCase()
      const matchCode = t.code.toLowerCase().includes(term)
      const matchTitle = t.title.toLowerCase().includes(term)
      const matchReq = (t.requester_name || '').toLowerCase().includes(term)
      if (!matchCode && !matchTitle && !matchReq) return false
    }

    if (selectedPeriod !== 'all') {
      const ticketDate = new Date(t.created).getTime()
      const now = Date.now()
      if (selectedPeriod === 'today') {
        const oneDay = 24 * 3600 * 1000
        if (now - ticketDate > oneDay) return false
      } else if (selectedPeriod === 'week') {
        const oneWeek = 7 * 24 * 3600 * 1000
        if (now - ticketDate > oneWeek) return false
      } else if (selectedPeriod === 'month') {
        const oneMonth = 30 * 24 * 3600 * 1000
        if (now - ticketDate > oneMonth) return false
      }
    }

    return true
  })

  // Acceptance 2 Metrics:
  // 1. Atrasados (sla_status === 'breached' ou SLA estourado sem conclusão)
  const overdueTickets = filteredTickets.filter(
    (t) =>
      t.sla_status === 'breached' ||
      (t.sla_resolution_due &&
        new Date(t.sla_resolution_due).getTime() < Date.now() &&
        !['concluido', 'encerrado'].includes(t.status)),
  )

  // 2. Críticos (priority === 'critical' ou 'urgent')
  const criticalTickets = filteredTickets.filter(
    (t) => t.priority === 'critical' || t.priority === 'urgent',
  )

  // 3. SLA Próximo do Vencimento / Em Risco (sla_status === 'warning')
  const slaWarningTickets = filteredTickets.filter((t) => t.sla_status === 'warning')

  // Status groupings
  const openTickets = filteredTickets.filter((t) =>
    ['aberto', 'triagem', 'programado'].includes(t.status),
  )
  const inProgressTickets = filteredTickets.filter((t) => t.status === 'em_atendimento')
  const validationTickets = filteredTickets.filter((t) => t.status === 'em_validacao')
  const closedTickets = filteredTickets.filter((t) => ['concluido', 'encerrado'].includes(t.status))

  // Companies list from data
  const companies = Array.from(new Set(tickets.map((t) => t.company).filter(Boolean)))

  return (
    <div className="space-y-6 pb-12">
      {/* Header with Title and Quick Action */}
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

      {/* Filter Toolbar: Período, Equipe, Empresa, Busca */}
      <Card className="p-4 bg-white dark:bg-slate-900 shadow-sm border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">
              Período de Abertura
            </label>
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="text-xs h-9">
                <SelectValue placeholder="Selecione o período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todo o Histórico</SelectItem>
                <SelectItem value="today">Últimas 24 Horas</SelectItem>
                <SelectItem value="week">Últimos 7 Dias</SelectItem>
                <SelectItem value="month">Últimos 30 Dias</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">
              Equipe Responsável
            </label>
            <Select value={selectedTeam} onValueChange={setSelectedTeam}>
              <SelectTrigger className="text-xs h-9">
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
            <label className="text-xs font-semibold text-muted-foreground block mb-1">
              Empresa / Filial
            </label>
            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
              <SelectTrigger className="text-xs h-9">
                <SelectValue placeholder="Todas as unidades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Unidades</SelectItem>
                {companies.map((c) => (
                  <SelectItem key={c as string} value={c as string}>
                    {c as string}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">
              Buscar por Título / Código
            </label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Ex: CIAF-0001, NF-e, Zebra..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-8 text-xs h-9"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Acceptance 2: Cards Clicáveis do Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Atrasados (breached) */}
        <Card
          onClick={() => navigate('/chamados?filter=overdue')}
          className="border-l-4 border-l-rose-500 hover:shadow-md hover:border-rose-400 transition cursor-pointer group bg-rose-50/20 dark:bg-rose-950/10"
        >
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Chamados Atrasados
              </span>
              <AlertOctagon className="h-4 w-4 text-rose-600 group-hover:scale-110 transition" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-extrabold text-rose-600 dark:text-rose-400">
                {overdueTickets.length}
              </div>
              <span className="text-[11px] text-rose-600 font-medium flex items-center">
                Ver no Kanban <ArrowUpRight className="h-3 w-3 ml-0.5" />
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              SLA de resolução ultrapassado ou não concluído no prazo
            </p>
          </CardContent>
        </Card>

        {/* Card 2: Críticos / Urgentes */}
        <Card
          onClick={() => navigate('/chamados?filter=critical')}
          className="border-l-4 border-l-red-500 hover:shadow-md hover:border-red-400 transition cursor-pointer group bg-red-50/20 dark:bg-red-950/10"
        >
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-red-700 dark:text-red-400">
                Críticos & Urgentes (P1/P2)
              </span>
              <ShieldAlert className="h-4 w-4 text-red-600 group-hover:scale-110 transition" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-extrabold text-red-600 dark:text-red-400">
                {criticalTickets.length}
              </div>
              <span className="text-[11px] text-red-600 font-medium flex items-center">
                Ver no Kanban <ArrowUpRight className="h-3 w-3 ml-0.5" />
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Impacto alto na fábrica ou expedição da Ciafal
            </p>
          </CardContent>
        </Card>

        {/* Card 3: SLA Próximo do Vencimento (Warning) */}
        <Card
          onClick={() => navigate('/chamados?filter=sla_warning')}
          className="border-l-4 border-l-amber-500 hover:shadow-md hover:border-amber-400 transition cursor-pointer group bg-amber-50/20 dark:bg-amber-950/10"
        >
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                SLA Próximo do Vencimento
              </span>
              <Clock className="h-4 w-4 text-amber-600 group-hover:scale-110 transition" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                {slaWarningTickets.length}
              </div>
              <span className="text-[11px] text-amber-600 font-medium flex items-center">
                Ver no Kanban <ArrowUpRight className="h-3 w-3 ml-0.5" />
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Atingiu 75% a 80% do tempo limite da política
            </p>
          </CardContent>
        </Card>

        {/* Card 4: Em Atendimento */}
        <Card
          onClick={() => navigate('/chamados?status=em_atendimento')}
          className="border-l-4 border-l-indigo-500 hover:shadow-md hover:border-indigo-400 transition cursor-pointer group bg-indigo-50/20 dark:bg-indigo-950/10"
        >
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Em Atendimento Ativo
              </span>
              <PlayCircle className="h-4 w-4 text-indigo-600 group-hover:scale-110 transition" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="flex items-baseline justify-between">
              <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {inProgressTickets.length}
              </div>
              <span className="text-[11px] text-indigo-600 font-medium flex items-center">
                Ver no Kanban <ArrowUpRight className="h-3 w-3 ml-0.5" />
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Técnicos executando e registrando horas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Operational Pipeline Strip (Cards by Status) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => navigate('/chamados?status=aberto')}
          className="text-left p-3 rounded-lg border bg-card hover:bg-slate-50 dark:hover:bg-slate-900 transition flex items-center justify-between"
        >
          <div>
            <div className="text-xs text-muted-foreground font-medium">Abertos / Triagem</div>
            <div className="text-xl font-bold mt-0.5">{openTickets.length}</div>
          </div>
          <Inbox className="h-5 w-5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/chamados?status=em_validacao')}
          className="text-left p-3 rounded-lg border bg-card hover:bg-slate-50 dark:hover:bg-slate-900 transition flex items-center justify-between"
        >
          <div>
            <div className="text-xs text-muted-foreground font-medium">Em Validação</div>
            <div className="text-xl font-bold mt-0.5 text-purple-600">
              {validationTickets.length}
            </div>
          </div>
          <AlertTriangle className="h-5 w-5 text-purple-400" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/chamados?status=concluido')}
          className="text-left p-3 rounded-lg border bg-card hover:bg-slate-50 dark:hover:bg-slate-900 transition flex items-center justify-between"
        >
          <div>
            <div className="text-xs text-muted-foreground font-medium">Concluídos / Encerrados</div>
            <div className="text-xl font-bold mt-0.5 text-emerald-600">{closedTickets.length}</div>
          </div>
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/chamados')}
          className="text-left p-3 rounded-lg border bg-card hover:bg-slate-50 dark:hover:bg-slate-900 transition flex items-center justify-between"
        >
          <div>
            <div className="text-xs text-muted-foreground font-medium">Total no Filtro</div>
            <div className="text-xl font-bold mt-0.5 text-slate-900 dark:text-slate-100">
              {filteredTickets.length}
            </div>
          </div>
          <Layers className="h-5 w-5 text-indigo-500" />
        </button>
      </div>

      {/* Chamados Prioritários da Fila Table */}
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
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-900 uppercase text-muted-foreground border-b font-medium">
                <tr>
                  <th className="p-3">Código</th>
                  <th className="p-3">Título do Chamado</th>
                  <th className="p-3">Equipe</th>
                  <th className="p-3">Prioridade</th>
                  <th className="p-3">SLA / Prazo</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Solicitante</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredTickets.slice(0, 8).map((ticket) => {
                  const prio = PRIORITY_LABELS[ticket.priority]
                  const sla = SLA_STATUS_LABELS[ticket.sla_status || 'normal']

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
                        <Badge variant="outline" className={`text-[10px] ${sla.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1 ${sla.dot}`} />
                          {sla.label}
                        </Badge>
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
        </CardContent>
      </Card>
    </div>
  )
}
