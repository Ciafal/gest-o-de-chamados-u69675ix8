import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Clock,
  Play,
  Square,
  CheckCircle2,
  AlertTriangle,
  Send,
  Paperclip,
  CheckSquare,
  History,
  MessageSquare,
  FileText,
  User,
  Building,
  Calendar,
  Star,
  ShieldCheck,
  ChevronRight,
  MoreVertical,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { ticketsService } from '@/services/ticketsService'
import { useAuth } from '@/context/AuthContext'
import type {
  TicketRecord,
  TicketHistoryRecord,
  TicketMessageRecord,
  TicketTimelogRecord,
  TicketTaskRecord,
  TicketAttachmentRecord,
  TicketStatus,
  UserRecord,
} from '@/types/tickets'
import { STATUS_LABELS, STATUS_ORDER, PRIORITY_LABELS, SLA_STATUS_LABELS } from '@/types/tickets'

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [ticket, setTicket] = useState<TicketRecord | null>(null)
  const [history, setHistory] = useState<TicketHistoryRecord[]>([])
  const [messages, setMessages] = useState<TicketMessageRecord[]>([])
  const [timelogs, setTimelogs] = useState<TicketTimelogRecord[]>([])
  const [tasks, setTasks] = useState<TicketTaskRecord[]>([])
  const [attachments, setAttachments] = useState<TicketAttachmentRecord[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Chatter message input
  const [newMessage, setNewMessage] = useState('')
  const [messageType, setMessageType] = useState<'internal' | 'external'>('internal')

  // Timer state for timelog stopwatch
  const [isTimerRunning, setIsTimerRunning] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState(0)
  const [timerDescription, setTimerDescription] = useState('Atendimento técnico')

  // Manual timelog dialog
  const [isTimelogDialogOpen, setIsTimelogDialogOpen] = useState(false)
  const [manualMinutes, setManualMinutes] = useState('30')
  const [manualDescription, setManualDescription] = useState('')

  // New task input
  const [newTaskTitle, setNewTaskTitle] = useState('')

  // Resolution / Closing dialog
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false)
  const [resolutionNotes, setResolutionNotes] = useState('')

  // Load ticket and related sub-collections
  const loadTicketData = async () => {
    if (!id) return
    setIsLoading(true)
    try {
      const [tData, hData, mData, lData, taskData, attData, uData] = await Promise.all([
        ticketsService.getById(id),
        ticketsService.getHistory(id),
        ticketsService.getMessages(id),
        ticketsService.getTimelogs(id),
        ticketsService.getTasks(id),
        ticketsService.getAttachments(id),
        ticketsService.getUsers(),
      ])
      setTicket(tData)
      setHistory(hData)
      setMessages(mData)
      setTimelogs(lData)
      setTasks(taskData)
      setAttachments(attData)
      setUsers(uData)
    } catch (err) {
      console.error('Erro ao carregar detalhes do chamado', err)
      toast.error('Chamado não encontrado ou acesso não autorizado')
      navigate('/chamados')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadTicketData()
  }, [id])

  // Stopwatch effect
  useEffect(() => {
    let interval: any = null
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1)
      }, 1000)
    } else {
      clearInterval(interval)
    }
    return () => clearInterval(interval)
  }, [isTimerRunning])

  const formatTimer = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600)
    const mins = Math.floor((totalSeconds % 3600) / 60)
    const secs = totalSeconds % 60
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const stopTimerAndSave = async () => {
    if (!ticket) return
    setIsTimerRunning(false)
    const minutes = Math.max(1, Math.round(timerSeconds / 60))
    try {
      await ticketsService.addTimelog(ticket.id, {
        duration_minutes: minutes,
        description: timerDescription || 'Apontamento via cronômetro de atendimento',
        billable: true,
      })
      toast.success(`Apontamento de ${minutes} minuto(s) registrado com sucesso!`)
      setTimerSeconds(0)
      loadTicketData()
    } catch {
      toast.error('Erro ao salvar apontamento de horas do cronômetro')
    }
  }

  const handleManualTimelog = async () => {
    if (!ticket) return
    const mins = parseInt(manualMinutes, 10)
    if (!mins || mins <= 0) {
      toast.error('Informe uma duração válida em minutos')
      return
    }

    try {
      await ticketsService.addTimelog(ticket.id, {
        duration_minutes: mins,
        description: manualDescription || 'Atividade manual registrada',
        billable: true,
      })
      toast.success('Horas apontadas com sucesso!')
      setIsTimelogDialogOpen(false)
      setManualDescription('')
      loadTicketData()
    } catch {
      toast.error('Erro ao registrar horas')
    }
  }

  // Change Status / Stage
  const handleStageChange = async (targetStatus: TicketStatus) => {
    if (!ticket || ticket.status === targetStatus) return

    if (targetStatus === 'concluido' && !ticket.resolution_notes) {
      setIsResolveDialogOpen(true)
      return
    }

    try {
      await ticketsService.updateStatus(ticket.id, targetStatus)
      toast.success(`Chamado movido para etapa ${STATUS_LABELS[targetStatus]}`)
      loadTicketData()
    } catch {
      toast.error('Falha ao atualizar etapa do chamado')
    }
  }

  const handleConfirmResolve = async () => {
    if (!ticket) return
    if (!resolutionNotes.trim()) {
      toast.error('Informe as notas ou procedimento de resolução')
      return
    }

    try {
      await ticketsService.updateStatus(ticket.id, 'concluido', resolutionNotes, {
        resolution_notes: resolutionNotes,
      })
      toast.success('Chamado marcado como Concluído!')
      setIsResolveDialogOpen(false)
      loadTicketData()
    } catch {
      toast.error('Falha ao concluir o chamado')
    }
  }

  // Send message in Chatter
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticket || !newMessage.trim()) return

    try {
      await ticketsService.addMessage(ticket.id, newMessage, messageType)
      setNewMessage('')
      toast.success(
        messageType === 'internal'
          ? 'Nota interna adicionada ao chamado'
          : 'Mensagem enviada ao solicitante',
      )
      const refreshedMessages = await ticketsService.getMessages(ticket.id)
      setMessages(refreshedMessages)
    } catch {
      toast.error('Erro ao enviar mensagem no chatter')
    }
  }

  // Add Task
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticket || !newTaskTitle.trim()) return

    try {
      await ticketsService.addTask(ticket.id, newTaskTitle)
      setNewTaskTitle('')
      toast.success('Item de checklist adicionado')
      const refreshedTasks = await ticketsService.getTasks(ticket.id)
      setTasks(refreshedTasks)
    } catch {
      toast.error('Erro ao adicionar tarefa')
    }
  }

  const handleToggleTask = async (taskId: string, currentDone: boolean) => {
    try {
      await ticketsService.toggleTask(taskId, !currentDone)
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, done: !currentDone } : t)))
    } catch {
      toast.error('Erro ao atualizar tarefa')
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    try {
      await ticketsService.deleteTask(taskId)
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
      toast.success('Item removido')
    } catch {
      toast.error('Erro ao remover tarefa')
    }
  }

  // Upload attachment directly in details
  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!ticket || !e.target.files || e.target.files.length === 0) return
    const file = e.target.files[0]
    try {
      await ticketsService.uploadAttachment(ticket.id, file)
      toast.success('Anexo adicionado com sucesso!')
      const refreshed = await ticketsService.getAttachments(ticket.id)
      setAttachments(refreshed)
    } catch {
      toast.error('Erro ao enviar anexo')
    }
  }

  // Assign technician
  const handleAssignTechnician = async (techId: string) => {
    if (!ticket) return
    try {
      await ticketsService.update(ticket.id, { assigned_to: techId })
      toast.success('Responsável atualizado com sucesso!')
      loadTicketData()
    } catch {
      toast.error('Falha ao atribuir responsável')
    }
  }

  if (isLoading || !ticket) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando detalhes do chamado...</p>
        </div>
      </div>
    )
  }

  const currentStageIndex = STATUS_ORDER.indexOf(ticket.status)
  const prio = PRIORITY_LABELS[ticket.priority]
  const sla = SLA_STATUS_LABELS[ticket.sla_status || 'normal']

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Bar Navigation & Quick Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate('/chamados')}
            aria-label="Voltar para a lista de chamados"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {ticket.code}
              </span>
              <Badge variant="outline" className={`text-xs ${sla.badge}`}>
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${sla.dot}`} />
                {sla.label}
              </Badge>
              <span className={`text-xs px-2 py-0.5 rounded font-medium ${prio.color}`}>
                {prio.label}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
              {ticket.title}
            </h1>
          </div>
        </div>

        {/* Stopwatch Header Component */}
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900 p-2 rounded-lg border">
          <div className="font-mono text-base font-bold px-2 text-indigo-600 dark:text-indigo-400">
            {formatTimer(timerSeconds)}
          </div>
          {isTimerRunning ? (
            <Button
              size="sm"
              variant="destructive"
              onClick={stopTimerAndSave}
              className="h-8 text-xs flex items-center gap-1"
            >
              <Square className="h-3.5 w-3.5" />
              Parar & Apontar
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => setIsTimerRunning(true)}
              className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1"
            >
              <Play className="h-3.5 w-3.5" />
              Iniciar Timer
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsTimelogDialogOpen(true)}
            className="h-8 text-xs"
          >
            Apontar Manual
          </Button>
        </div>
      </div>

      {/* Acceptance 2: Barra de Etapas do Fluxo (Aberto -> Triagem -> Programado -> Em Atendimento -> Em Validação -> Concluído -> Encerrado) */}
      <Card className="bg-slate-50/50 dark:bg-slate-950">
        <CardContent className="p-3">
          <div className="flex items-center overflow-x-auto pb-1">
            {STATUS_ORDER.map((statusKey, index) => {
              const isPast = index < currentStageIndex
              const isCurrent = index === currentStageIndex
              const isNext = index > currentStageIndex

              let btnStyle =
                'text-slate-500 bg-white dark:bg-slate-900 border-slate-200 hover:border-indigo-300'
              if (isCurrent) {
                btnStyle = 'bg-indigo-600 text-white font-bold border-indigo-600 shadow-sm'
              } else if (isPast) {
                btnStyle =
                  'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300'
              }

              return (
                <React.Fragment key={statusKey}>
                  <button
                    type="button"
                    onClick={() => handleStageChange(statusKey)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs border transition whitespace-nowrap ${btnStyle}`}
                  >
                    {isPast ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <span className="w-4 h-4 rounded-full bg-black/10 dark:bg-white/10 text-[10px] flex items-center justify-center font-mono">
                        {index + 1}
                      </span>
                    )}
                    <span>{STATUS_LABELS[statusKey]}</span>
                  </button>
                  {index < STATUS_ORDER.length - 1 && (
                    <ChevronRight className="h-4 w-4 text-slate-300 dark:text-slate-700 mx-1 shrink-0" />
                  )}
                </React.Fragment>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Layout Split: Left Main Details & Tabs, Right Chatter */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col (2 cols): Details, Hours, Tasks, Attachments, Audit Trail */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main Info Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Descrição do Problema</CardTitle>
                <Badge variant="outline" className="text-xs">
                  {ticket.company} • {ticket.unit}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {ticket.description || 'Nenhuma descrição fornecida.'}
              </div>

              {ticket.resolution_notes && (
                <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm">
                  <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="h-4 w-4" />
                    Procedimento e Solução Aplicada:
                  </div>
                  <div className="text-emerald-900 dark:text-emerald-200">
                    {ticket.resolution_notes}
                  </div>
                </div>
              )}

              {ticket.rating_score ? (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 text-sm flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-amber-800">Avaliação do Solicitante:</span>{' '}
                    <span className="italic text-slate-700 dark:text-slate-300">
                      "{ticket.rating_comment || 'Sem comentário adicional'}"
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < (ticket.rating_score || 0)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Tabs: Apontamentos de Horas, Subtarefas, Anexos, Histórico */}
          <Tabs defaultValue="hours" className="w-full">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="hours" className="text-xs">
                Horas ({timelogs.length})
              </TabsTrigger>
              <TabsTrigger value="tasks" className="text-xs">
                Checklist ({tasks.filter((t) => t.done).length}/{tasks.length})
              </TabsTrigger>
              <TabsTrigger value="attachments" className="text-xs">
                Anexos ({attachments.length})
              </TabsTrigger>
              <TabsTrigger value="history" className="text-xs">
                Auditoria ({history.length})
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: HORAS */}
            <TabsContent value="hours" className="space-y-4 pt-3">
              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold">
                      Apontamento de Horas de Atendimento
                    </CardTitle>
                    <CardDescription>
                      Comparativo de horas estimadas ({ticket.estimated_hours || 0}h) vs realizadas
                      ({ticket.spent_hours || 0}h)
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsTimelogDialogOpen(true)}
                    className="text-xs flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Novo Apontamento
                  </Button>
                </CardHeader>
                <CardContent>
                  {timelogs.length === 0 ? (
                    <div className="text-center py-6 text-xs text-muted-foreground">
                      Nenhum apontamento de horas registrado ainda. Use o cronômetro no topo ou o
                      botão acima.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 dark:bg-slate-900 border-b text-muted-foreground uppercase">
                          <tr>
                            <th className="p-2">Data</th>
                            <th className="p-2">Colaborador</th>
                            <th className="p-2">Duração</th>
                            <th className="p-2">Descrição</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {timelogs.map((tl) => (
                            <tr key={tl.id}>
                              <td className="p-2">
                                {new Date(tl.date).toLocaleDateString('pt-BR')}
                              </td>
                              <td className="p-2 font-medium">{tl.user_name || 'Técnico'}</td>
                              <td className="p-2 font-bold text-indigo-600">
                                {Math.floor(tl.duration_minutes / 60)}h {tl.duration_minutes % 60}m
                              </td>
                              <td className="p-2 text-slate-700 dark:text-slate-300">
                                {tl.description}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 2: TASKS / CHECKLIST */}
            <TabsContent value="tasks" className="space-y-4 pt-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Subtarefas & Checklist Operacional
                  </CardTitle>
                  <CardDescription>
                    Critérios e passos para conclusão técnica deste chamado
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <form onSubmit={handleAddTask} className="flex gap-2">
                    <Input
                      placeholder="Adicionar novo item de checklist..."
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      className="text-xs h-9"
                    />
                    <Button type="submit" size="sm" className="h-9 text-xs">
                      Adicionar
                    </Button>
                  </form>

                  <div className="space-y-2 pt-2">
                    {tasks.length === 0 ? (
                      <div className="text-center py-6 text-xs text-muted-foreground">
                        Nenhuma subtarefa criada.
                      </div>
                    ) : (
                      tasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex items-center justify-between p-2.5 rounded-lg border bg-slate-50/50 dark:bg-slate-900/50"
                        >
                          <div className="flex items-center gap-2">
                            <Checkbox
                              checked={task.done}
                              onCheckedChange={() => handleToggleTask(task.id, task.done)}
                            />
                            <span
                              className={`text-xs ${
                                task.done
                                  ? 'line-through text-muted-foreground'
                                  : 'text-slate-800 dark:text-slate-200 font-medium'
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteTask(task.id)}
                            className="h-6 w-6 text-slate-400 hover:text-red-500"
                            aria-label={`Remover tarefa ${task.title}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 3: ANEXOS */}
            <TabsContent value="attachments" className="space-y-4 pt-3">
              <Card>
                <CardHeader className="pb-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-semibold">
                    Documentos & Arquivos Anexos
                  </CardTitle>
                  <label className="cursor-pointer">
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="h-8 text-xs flex items-center gap-1.5"
                    >
                      <span>
                        <Upload className="h-3.5 w-3.5" />
                        Anexar Arquivo
                      </span>
                    </Button>
                    <input
                      type="file"
                      className="sr-only"
                      onChange={handleAttachmentUpload}
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                    />
                  </label>
                </CardHeader>
                <CardContent>
                  {attachments.length === 0 ? (
                    <div className="text-center py-6 text-xs text-muted-foreground">
                      Nenhum anexo associado a este chamado.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {attachments.map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-slate-50 dark:hover:bg-slate-900 transition"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="h-5 w-5 text-indigo-500 shrink-0" />
                            <div className="truncate">
                              <p className="text-xs font-medium truncate">{att.file_name}</p>
                              <p className="text-[10px] text-muted-foreground">
                                {(att.file_size ? att.file_size / 1024 : 0).toFixed(0)} KB
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs text-indigo-600"
                            onClick={() =>
                              window.open(
                                `${import.meta.env.VITE_POCKETBASE_URL}/api/files/ticket_attachments/${att.id}/${att.file}`,
                                '_blank',
                              )
                            }
                          >
                            Abrir
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 4: AUDITORIA / HISTÓRICO */}
            <TabsContent value="history" className="space-y-4 pt-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Trilha de Auditoria & Registro de Ações
                  </CardTitle>
                  <CardDescription>
                    Registro automático de usuário, data/hora e mudanças de status (Acceptance 2)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                    {history.map((h) => (
                      <div key={h.id} className="relative text-xs">
                        <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-indigo-600 ring-4 ring-white dark:ring-slate-950" />
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {h.user_name || 'Sistema'} •{' '}
                          <span className="text-muted-foreground font-normal">
                            {new Date(h.created).toLocaleString('pt-BR')}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 mt-0.5">{h.notes}</p>
                        {h.previous_status && h.new_status && (
                          <div className="flex items-center gap-1.5 mt-1 font-mono text-[11px]">
                            <Badge variant="outline">{h.previous_status}</Badge>
                            <span>→</span>
                            <Badge variant="secondary">{h.new_status}</Badge>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Col: Chatter Lateral (Mensagens ao Solicitante e Notas Internas) */}
        <div className="space-y-6">
          {/* Metadata Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Detalhes Operacionais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <span className="text-muted-foreground">Responsável Técnico:</span>
                <Select value={ticket.assigned_to || ''} onValueChange={handleAssignTechnician}>
                  <SelectTrigger className="h-8 text-xs mt-1">
                    <SelectValue placeholder="Não atribuído" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({u.role || 'Usuário'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Solicitante:</span>
                <span className="font-medium">{ticket.requester_name}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Setor:</span>
                <span className="font-medium">{ticket.department}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Prazo Resolução (SLA):</span>
                <span className="font-mono font-medium text-rose-600 dark:text-rose-400">
                  {ticket.sla_resolution_due
                    ? new Date(ticket.sla_resolution_due).toLocaleString('pt-BR')
                    : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Data de Criação:</span>
                <span>{new Date(ticket.created).toLocaleString('pt-BR')}</span>
              </div>
            </CardContent>
          </Card>

          {/* Lateral Chatter Box */}
          <Card className="flex flex-col h-[600px]">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-semibold text-sm">
                  <MessageSquare className="h-4 w-4 text-indigo-600" />
                  <span>Chatter do Chamado</span>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  {messages.length} mensagens
                </Badge>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  size="sm"
                  variant={messageType === 'internal' ? 'default' : 'outline'}
                  className={`text-[11px] h-7 flex-1 ${messageType === 'internal' ? 'bg-amber-600 hover:bg-amber-700' : ''}`}
                  onClick={() => setMessageType('internal')}
                >
                  Nota Interna
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={messageType === 'external' ? 'default' : 'outline'}
                  className={`text-[11px] h-7 flex-1 ${messageType === 'external' ? 'bg-indigo-600 hover:bg-indigo-700' : ''}`}
                  onClick={() => setMessageType('external')}
                >
                  Mensagem Solicitante
                </Button>
              </div>
            </CardHeader>

            {/* Chatter Feed */}
            <CardContent className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.length === 0 ? (
                <div className="text-center py-10 text-xs text-muted-foreground">
                  Nenhuma mensagem ainda. Inicie a conversa com a equipe ou solicitante.
                </div>
              ) : (
                messages.map((msg) => {
                  const isInternal = msg.type === 'internal'

                  return (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-lg text-xs space-y-1 border ${
                        isInternal
                          ? 'bg-amber-50/60 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800'
                          : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {msg.user_name || 'Usuário'}
                        </span>
                        <div className="flex items-center gap-1">
                          <Badge
                            variant="secondary"
                            className={`text-[9px] px-1 py-0 ${
                              isInternal
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                                : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                            }`}
                          >
                            {isInternal ? 'Interno' : 'Solicitante'}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(msg.created).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-normal">
                        {msg.message}
                      </p>
                    </div>
                  )
                })
              )}
            </CardContent>

            {/* Chatter Input */}
            <div className="p-3 border-t bg-slate-50 dark:bg-slate-900/60">
              <form onSubmit={handleSendMessage} className="space-y-2">
                <Textarea
                  placeholder={
                    messageType === 'internal'
                      ? 'Adicionar nota interna (visível apenas para a equipe)...'
                      : 'Enviar resposta ou pedir informações ao solicitante...'
                  }
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="text-xs min-h-[60px]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground">
                    {messageType === 'internal'
                      ? '🔒 Visível apenas para técnicos'
                      : '🌐 Notifica o solicitante'}
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Send className="h-3.5 w-3.5 mr-1" />
                    Enviar
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        </div>
      </div>

      {/* Manual Timelog Dialog */}
      <Dialog open={isTimelogDialogOpen} onOpenChange={setIsTimelogDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Apontamento Manual de Horas</DialogTitle>
            <DialogDescription>
              Informe o tempo gasto e a atividade realizada neste chamado
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <label className="text-xs font-medium">Tempo Gasto (em minutos)</label>
              <Input
                type="number"
                min="1"
                step="5"
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Descrição da Atividade</label>
              <Textarea
                placeholder="Ex: Análise de log e correção de parâmetro no servidor"
                value={manualDescription}
                onChange={(e) => setManualDescription(e.target.value)}
                className="mt-1"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTimelogDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleManualTimelog} className="bg-indigo-600 text-white">
              Salvar Apontamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Resolution Dialog */}
      <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Concluir Chamado</DialogTitle>
            <DialogDescription>
              Descreva a solução aplicada e orientações para o solicitante validar
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold">Resumo da Solução Técnica</label>
            <Textarea
              placeholder="Descreva o que foi corrigido, peças substituídas ou parametrizações feitas..."
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsResolveDialogOpen(false)}>
              Voltar
            </Button>
            <Button
              onClick={handleConfirmResolve}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Confirmar Conclusão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
