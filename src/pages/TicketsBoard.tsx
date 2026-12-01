import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  KanbanSquare,
  List,
  Calendar as CalendarIcon,
  Plus,
  Search,
  Filter,
  Clock,
  Star,
  User,
  AlertTriangle,
  Building,
  CheckCircle2,
  ChevronRight,
  MoreHorizontal,
  ArrowUpDown,
  MoveRight,
} from 'lucide-react'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { ticketsService } from '@/services/ticketsService'
import type { TicketRecord, TicketStatus, TeamRecord } from '@/types/tickets'
import { STATUS_LABELS, STATUS_ORDER, PRIORITY_LABELS, SLA_STATUS_LABELS } from '@/types/tickets'

export default function TicketsBoard() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'calendar'>('kanban')
  const [tickets, setTickets] = useState<TicketRecord[]>([])
  const [teams, setTeams] = useState<TeamRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filtering states
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTeam, setSelectedTeam] = useState<string>('all')
  const [selectedPriority, setSelectedPriority] = useState<string>('all')
  const [draggedTicketId, setDraggedTicketId] = useState<string | null>(null)
  const [dragOverCol, setDragOverCol] = useState<string | null>(null)

  // URL query parameter filters (e.g. from Overview cards)
  const filterParam = searchParams.get('filter')
  const statusParam = searchParams.get('status')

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
      console.error(err)
      toast.error('Erro ao carregar chamados')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Filter application
  const filteredTickets = tickets.filter((ticket) => {
    // 1. Text search
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      const matchCode = ticket.code.toLowerCase().includes(term)
      const matchTitle = ticket.title.toLowerCase().includes(term)
      const matchReq = (ticket.requester_name || '').toLowerCase().includes(term)
      if (!matchCode && !matchTitle && !matchReq) return false
    }

    // 2. Team filter
    if (selectedTeam !== 'all' && ticket.team_id !== selectedTeam) return false

    // 3. Priority filter
    if (selectedPriority !== 'all' && ticket.priority !== selectedPriority) return false

    // 4. URL query status filter
    if (statusParam && ticket.status !== statusParam) return false

    // 5. URL special filters (overdue, critical, sla_warning)
    if (filterParam === 'overdue') {
      const isOverdue =
        ticket.sla_status === 'breached' ||
        (ticket.sla_resolution_due &&
          new Date(ticket.sla_resolution_due).getTime() < Date.now() &&
          !['concluido', 'encerrado'].includes(ticket.status))
      if (!isOverdue) return false
    } else if (filterParam === 'critical') {
      if (ticket.priority !== 'critical' && ticket.priority !== 'urgent') return false
    } else if (filterParam === 'sla_warning') {
      if (ticket.sla_status !== 'warning') return false
    }

    return true
  })

  // Drag and Drop handlers for Acceptance 3:
  // "No Kanban consigo arrastar e soltar um card entre colunas e o status do chamado muda, registrando usuário, data e status anterior"
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, ticketId: string) => {
    e.dataTransfer.setData('text/plain', ticketId)
    e.dataTransfer.effectAllowed = 'move'
    setDraggedTicketId(ticketId)
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, colKey: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverCol !== colKey) {
      setDragOverCol(colKey)
    }
  }

  const handleDragLeave = () => {
    setDragOverCol(null)
  }

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>, newStatus: TicketStatus) => {
    e.preventDefault()
    setDragOverCol(null)
    const ticketId = e.dataTransfer.getData('text/plain') || draggedTicketId
    if (!ticketId) return

    const currentTicket = tickets.find((t) => t.id === ticketId)
    if (!currentTicket || currentTicket.status === newStatus) {
      setDraggedTicketId(null)
      return
    }

    const previousStatus = currentTicket.status

    // Optimistic UI update
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status: newStatus } : t)))

    try {
      await ticketsService.updateStatus(
        ticketId,
        newStatus,
        `Movimentado no Kanban de ${STATUS_LABELS[previousStatus]} para ${STATUS_LABELS[newStatus]}`,
      )
      toast.success(
        `Chamado ${currentTicket.code} movido para ${STATUS_LABELS[newStatus]} com histórico registrado!`,
      )
    } catch (err) {
      console.error(err)
      toast.error('Erro ao mover chamado. Revertendo alteração...')
      loadData()
    } finally {
      setDraggedTicketId(null)
    }
  }

  // Quick move via dropdown on mobile or without drag
  const handleMoveViaMenu = async (ticket: TicketRecord, targetStatus: TicketStatus) => {
    if (ticket.status === targetStatus) return
    const prev = ticket.status

    setTickets((prevList) =>
      prevList.map((t) => (t.id === ticket.id ? { ...t, status: targetStatus } : t)),
    )

    try {
      await ticketsService.updateStatus(
        ticket.id,
        targetStatus,
        `Movimentado via menu de ${STATUS_LABELS[prev]} para ${STATUS_LABELS[targetStatus]}`,
      )
      toast.success(`${ticket.code} agora está em ${STATUS_LABELS[targetStatus]}`)
    } catch {
      toast.error('Erro ao atualizar status')
      loadData()
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <KanbanSquare className="h-6 w-6 text-indigo-600" />
              Quadro de Chamados
            </h1>
            {filterParam && (
              <Badge
                variant="outline"
                className="bg-indigo-50 border-indigo-200 text-indigo-700 text-xs flex items-center gap-1"
              >
                <span>Filtro Ativo: {filterParam}</span>
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="hover:text-rose-600 ml-1"
                >
                  ×
                </button>
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Mova chamados entre etapas arrastando os cards (Jira / Odoo) com auditoria automática de
            responsável e histórico
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border">
            <Button
              size="sm"
              variant={viewMode === 'kanban' ? 'default' : 'ghost'}
              onClick={() => setViewMode('kanban')}
              className={`h-8 text-xs flex items-center gap-1.5 ${viewMode === 'kanban' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : ''}`}
            >
              <KanbanSquare className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              onClick={() => setViewMode('list')}
              className={`h-8 text-xs flex items-center gap-1.5 ${viewMode === 'list' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : ''}`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Lista</span>
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'calendar' ? 'default' : 'ghost'}
              onClick={() => setViewMode('calendar')}
              className={`h-8 text-xs flex items-center gap-1.5 ${viewMode === 'calendar' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : ''}`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              <span>Calendário</span>
            </Button>
          </div>

          <Button
            onClick={() => navigate('/abrir-chamado')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Abrir Chamado</span>
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filtrar por código, título ou solicitante..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Select value={selectedTeam} onValueChange={setSelectedTeam}>
            <SelectTrigger className="h-9 text-xs w-44">
              <SelectValue placeholder="Equipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as Equipes</SelectItem>
              {teams.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedPriority} onValueChange={setSelectedPriority}>
            <SelectTrigger className="h-9 text-xs w-36">
              <SelectValue placeholder="Prioridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas Prioridades</SelectItem>
              <SelectItem value="critical">Crítica (P1)</SelectItem>
              <SelectItem value="urgent">Urgente (P2)</SelectItem>
              <SelectItem value="high">Alta (P3)</SelectItem>
              <SelectItem value="medium">Média (P4)</SelectItem>
              <SelectItem value="low">Baixa (P5)</SelectItem>
            </SelectContent>
          </Select>

          {(filterParam || statusParam || selectedTeam !== 'all' || selectedPriority !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedTeam('all')
                setSelectedPriority('all')
                setSearchParams({})
              }}
              className="text-xs text-muted-foreground hover:text-rose-600"
            >
              Limpar Filtros
            </Button>
          )}
        </div>
      </div>

      {/* VIEW 1: KANBAN COM DRAG AND DROP (Acceptance 3) */}
      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-6 pt-1 items-start min-h-[650px]">
          {STATUS_ORDER.map((colStatus) => {
            const colTickets = filteredTickets.filter((t) => t.status === colStatus)
            const isTarget = dragOverCol === colStatus

            return (
              <div
                key={colStatus}
                onDragOver={(e) => handleDragOver(e, colStatus)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, colStatus)}
                className={`w-72 shrink-0 rounded-xl flex flex-col transition border ${
                  isTarget
                    ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 ring-2 ring-indigo-400'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/40'
                }`}
              >
                {/* Column Header */}
                <div className="p-3 border-b flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                      {STATUS_LABELS[colStatus]}
                    </span>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 font-mono">
                      {colTickets.length}
                    </Badge>
                  </div>
                  <span className="text-[10px] text-muted-foreground">Arraste aqui</span>
                </div>

                {/* Column Cards Drop Area */}
                <div className="p-2 space-y-2.5 min-h-[450px] max-h-[calc(100vh-280px)] overflow-y-auto">
                  {colTickets.length === 0 ? (
                    <div className="h-32 border-2 border-dashed border-slate-300 dark:border-slate-700/60 rounded-lg flex items-center justify-center text-[11px] text-muted-foreground">
                      Solte o card aqui
                    </div>
                  ) : (
                    colTickets.map((ticket) => {
                      const prio = PRIORITY_LABELS[ticket.priority]
                      const sla = SLA_STATUS_LABELS[ticket.sla_status || 'normal']

                      return (
                        <div
                          key={ticket.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, ticket.id)}
                          onClick={() => navigate(`/chamados/${ticket.id}`)}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 shadow-sm hover:shadow-md hover:border-indigo-400 transition cursor-grab active:cursor-grabbing group space-y-2.5"
                        >
                          {/* Card Top: Code + SLA badge */}
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                              {ticket.code}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[9px] px-1.5 py-0 ${sla.badge}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full mr-1 ${sla.dot}`} />
                              {sla.label}
                            </Badge>
                          </div>

                          {/* Card Title */}
                          <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition leading-snug line-clamp-2">
                            {ticket.title}
                          </h4>

                          {/* Priority and Category */}
                          <div className="flex items-center justify-between text-[10px] pt-1 border-t text-muted-foreground">
                            <span className={`px-1.5 py-0.5 rounded font-medium ${prio.color}`}>
                              {'★'.repeat(prio.stars)} {prio.label}
                            </span>
                            <span className="truncate max-w-[120px]">
                              {ticket.company} • {ticket.department}
                            </span>
                          </div>

                          {/* Card Bottom: Assigned Technician & Quick Move Menu */}
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              <User className="h-3 w-3" />
                              <span className="truncate max-w-[120px]">
                                {ticket.expand?.assigned_to?.name || 'Não atribuído'}
                              </span>
                            </div>

                            {/* Dropdown to move column on touch devices */}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-slate-400 hover:text-slate-700"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="text-xs w-44">
                                <DropdownMenuLabel>Mover para etapa</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {STATUS_ORDER.map((st) => (
                                  <DropdownMenuItem
                                    key={st}
                                    disabled={st === ticket.status}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleMoveViaMenu(ticket, st)
                                    }}
                                  >
                                    <MoveRight className="h-3 w-3 mr-1.5 text-indigo-500" />
                                    <span>{STATUS_LABELS[st]}</span>
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* VIEW 2: LISTA DE CHAMADOS */}
      {viewMode === 'list' && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900 uppercase text-muted-foreground border-b font-medium">
                  <tr>
                    <th className="p-3">Código</th>
                    <th className="p-3">Título</th>
                    <th className="p-3">Equipe</th>
                    <th className="p-3">Prioridade</th>
                    <th className="p-3">SLA Resolução</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Responsável</th>
                    <th className="p-3">Horas (Est/Real)</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredTickets.map((t) => {
                    const prio = PRIORITY_LABELS[t.priority]
                    const sla = SLA_STATUS_LABELS[t.sla_status || 'normal']

                    return (
                      <tr
                        key={t.id}
                        onClick={() => navigate(`/chamados/${t.id}`)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition cursor-pointer"
                      >
                        <td className="p-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {t.code}
                        </td>
                        <td className="p-3 font-semibold max-w-sm truncate text-slate-900 dark:text-slate-100">
                          {t.title}
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {t.expand?.team_id?.name || 'Geral'}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${prio.color}`}
                          >
                            {prio.label}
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
                            {STATUS_LABELS[t.status]}
                          </Badge>
                        </td>
                        <td className="p-3 font-medium">
                          {t.expand?.assigned_to?.name || 'Sem responsável'}
                        </td>
                        <td className="p-3 font-mono">
                          {t.estimated_hours || 0}h / {t.spent_hours || 0}h
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* VIEW 3: CALENDÁRIO DE PROGRAMAÇÃO */}
      {viewMode === 'calendar' && (
        <Card className="p-6">
          <CardHeader className="p-0 pb-4">
            <CardTitle className="text-base font-semibold">
              Calendário de Atendimentos e Manutenções Programadas
            </CardTitle>
          </CardHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTickets.map((t) => (
              <div
                key={t.id}
                onClick={() => navigate(`/chamados/${t.id}`)}
                className="p-3 rounded-lg border bg-card hover:border-indigo-400 transition cursor-pointer space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-indigo-600">{t.code}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {t.scheduled_date
                      ? new Date(t.scheduled_date).toLocaleDateString('pt-BR')
                      : 'Não agendado'}
                  </Badge>
                </div>
                <h4 className="text-xs font-semibold leading-snug">{t.title}</h4>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t">
                  <span>{t.company}</span>
                  <Badge variant="secondary" className="text-[9px]">
                    {STATUS_LABELS[t.status]}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
