import React, { useState, useEffect } from 'react'
import {
  Users,
  Shield,
  Clock,
  Sliders,
  Settings,
  Plus,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Bell,
  Trash2,
  Edit2,
  Building,
  ListChecks,
  Pencil,
  Tag,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import { Switch } from '@/components/ui/switch'

import pb from '@/lib/pocketbase/client'
import { ticketsService } from '@/services/ticketsService'
import type { TeamRecord, TicketCategoryRecord, SlaPolicyRecord, UserRecord } from '@/types/tickets'
import { PRIORITY_LABELS } from '@/types/tickets'
import { parseRequiredFields, REQUIRABLE_FIELD_LABELS } from '@/components/tickets/ticketFormModel'
import { RequiredFieldsDialog } from '@/components/settings/RequiredFieldsDialog'

export default function SettingsAndTeams() {
  const [activeTab, setActiveTab] = useState<'teams' | 'categories' | 'sla' | 'notifications'>(
    'teams',
  )

  const [teams, setTeams] = useState<TeamRecord[]>([])
  const [categories, setCategories] = useState<TicketCategoryRecord[]>([])
  const [slaPolicies, setSlaPolicies] = useState<SlaPolicyRecord[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Team Modal
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false)
  const [teamName, setTeamName] = useState('')
  const [teamCode, setTeamCode] = useState('')
  const [teamHours, setTeamHours] = useState('08:00 às 18:00')
  const [teamRule, setTeamRule] = useState<'round_robin' | 'least_busy' | 'manual'>('least_busy')

  // Category Modal (criar e editar)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<TicketCategoryRecord | null>(null)
  const [catName, setCatName] = useState('')
  const [catTeamId, setCatTeamId] = useState('')
  const [catDesc, setCatDesc] = useState('')
  const [catSubcategories, setCatSubcategories] = useState('')
  const [catPriority, setCatPriority] = useState<'low' | 'medium' | 'high' | 'urgent' | 'critical'>(
    'medium',
  )
  const [catRespHours, setCatRespHours] = useState('4')
  const [catResHours, setCatResHours] = useState('24')
  const [catRequiredFields, setCatRequiredFields] = useState<string[]>([])
  const [isSavingCategory, setIsSavingCategory] = useState(false)

  // Dialog de campos obrigatórios da categoria
  const [reqCategory, setReqCategory] = useState<TicketCategoryRecord | null>(null)
  const [isReqDialogOpen, setIsReqDialogOpen] = useState(false)
  const [isSavingReq, setIsSavingReq] = useState(false)

  // Dialog de campos obrigatórios da equipe
  const [reqTeam, setReqTeam] = useState<TeamRecord | null>(null)
  const [isTeamReqDialogOpen, setIsTeamReqDialogOpen] = useState(false)
  const [isSavingTeamReq, setIsSavingTeamReq] = useState(false)

  // SLA Modal
  const [isSlaModalOpen, setIsSlaModalOpen] = useState(false)
  const [slaName, setSlaName] = useState('')
  const [slaPriority, setSlaPriority] = useState<'low' | 'medium' | 'high' | 'urgent' | 'critical'>(
    'high',
  )
  const [slaRespLimit, setSlaRespLimit] = useState('4')
  const [slaResLimit, setSlaResLimit] = useState('24')
  const [slaWarningPercent, setSlaWarningPercent] = useState('80')

  const loadAll = async () => {
    setIsLoading(true)
    try {
      const [tList, cList, sList, uList] = await Promise.all([
        ticketsService.getTeams(),
        ticketsService.getCategories(),
        ticketsService.getSlaPolicies(),
        ticketsService.getUsers(),
      ])
      setTeams(tList)
      setCategories(cList)
      setSlaPolicies(sList)
      setUsers(uList)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  // Create Team
  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!teamName.trim()) {
      toast.error('Nome da equipe é obrigatório')
      return
    }

    try {
      await pb.collection('teams').create({
        name: teamName,
        code: teamCode || teamName.slice(0, 4).toUpperCase(),
        working_hours: teamHours,
        auto_assign_rule: teamRule,
        active: true,
      })
      toast.success('Equipe cadastrada com sucesso!')
      setIsTeamModalOpen(false)
      setTeamName('')
      setTeamCode('')
      loadAll()
    } catch {
      toast.error('Erro ao cadastrar equipe')
    }
  }

  // Abrir modal de categoria (criar ou editar)
  const openCategoryModal = (cat?: TicketCategoryRecord) => {
    setEditingCategory(cat ?? null)
    setCatName(cat?.name ?? '')
    setCatTeamId(cat?.team_id ?? '')
    setCatDesc(cat?.description ?? '')
    setCatSubcategories(
      cat?.subcategories && Array.isArray(cat.subcategories) ? cat.subcategories.join(', ') : '',
    )
    setCatPriority(cat?.default_priority ?? 'medium')
    setCatRespHours(String(cat?.sla_first_response_hours ?? 4))
    setCatResHours(String(cat?.sla_resolution_hours ?? 24))
    setCatRequiredFields(parseRequiredFields(cat?.required_fields))
    setIsCategoryModalOpen(true)
  }

  // Create / Edit Category
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) {
      toast.error('Nome da categoria é obrigatório')
      return
    }

    const subcategories = catSubcategories
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      name: catName,
      description: catDesc,
      team_id: catTeamId || undefined,
      subcategories,
      default_priority: catPriority,
      sla_first_response_hours: parseInt(catRespHours, 10) || 4,
      sla_resolution_hours: parseInt(catResHours, 10) || 24,
      required_fields: catRequiredFields,
      active: editingCategory?.active ?? true,
    }

    setIsSavingCategory(true)
    try {
      if (editingCategory) {
        await pb.collection('ticket_categories').update(editingCategory.id, payload)
        toast.success('Categoria atualizada com sucesso!')
      } else {
        await pb.collection('ticket_categories').create(payload)
        toast.success('Categoria cadastrada com sucesso!')
      }
      setIsCategoryModalOpen(false)
      setEditingCategory(null)
      loadAll()
    } catch {
      toast.error('Erro ao salvar categoria')
    } finally {
      setIsSavingCategory(false)
    }
  }

  // Salvar campos obrigatórios de uma categoria existente (via cartão ou modal)
  const handleSaveRequiredFields = async (category: TicketCategoryRecord, keys: string[]) => {
    if (!category?.id) return
    setIsSavingReq(true)
    try {
      await pb.collection('ticket_categories').update(category.id, { required_fields: keys })
      toast.success(`Campos obrigatórios de "${category.name}" salvos!`)
      setCategories((prev) =>
        prev.map((c) => (c.id === category.id ? { ...c, required_fields: keys } : c)),
      )
    } catch {
      toast.error('Erro ao salvar campos obrigatórios')
      throw new Error('save failed')
    } finally {
      setIsSavingReq(false)
    }
  }

  // Salvar campos obrigatórios de uma equipe existente
  const handleSaveTeamRequiredFields = async (team: TeamRecord, keys: string[]) => {
    if (!team?.id) return
    setIsSavingTeamReq(true)
    try {
      await pb.collection('teams').update(team.id, { required_fields: keys })
      toast.success(`Campos obrigatórios de "${team.name}" salvos!`)
      setTeams((prev) => prev.map((t) => (t.id === team.id ? { ...t, required_fields: keys } : t)))
    } catch {
      toast.error('Erro ao salvar campos obrigatórios')
      throw new Error('save failed')
    } finally {
      setIsSavingTeamReq(false)
    }
  }

  // Desativar categoria
  const handleDeactivateCategory = async (cat: TicketCategoryRecord) => {
    if (
      !window.confirm(
        `Desativar a categoria "${cat.name}"? Ela deixará de aparecer na abertura de chamados.`,
      )
    )
      return
    try {
      await pb.collection('ticket_categories').update(cat.id, { active: false })
      toast.success(`Categoria "${cat.name}" desativada.`)
      setCategories((prev) => prev.filter((c) => c.id !== cat.id))
    } catch {
      toast.error('Erro ao desativar categoria')
    }
  }

  // Create SLA
  const handleSaveSla = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!slaName.trim()) {
      toast.error('Nome do SLA é obrigatório')
      return
    }

    try {
      await pb.collection('sla_policies').create({
        name: slaName,
        priority: slaPriority,
        first_response_limit_hours: parseInt(slaRespLimit, 10) || 4,
        resolution_limit_hours: parseInt(slaResLimit, 10) || 24,
        escalation_warning_percent: parseInt(slaWarningPercent, 10) || 80,
        business_hours_only: true,
        active: true,
      })
      toast.success('Política de SLA cadastrada com sucesso!')
      setIsSlaModalOpen(false)
      setSlaName('')
      loadAll()
    } catch {
      toast.error('Erro ao cadastrar SLA')
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sliders className="h-6 w-6 text-indigo-600" />
            Parametrizações & Gestão de Equipes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure equipes, categorias de chamados, regras de SLA, checklists e notificações sem
            alteração de código
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid grid-cols-4 w-full max-w-2xl">
          <TabsTrigger value="teams" className="text-xs flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Equipes ({teams.length})
          </TabsTrigger>
          <TabsTrigger value="categories" className="text-xs flex items-center gap-1.5">
            <FileCheck className="h-3.5 w-3.5" />
            Categorias ({categories.length})
          </TabsTrigger>
          <TabsTrigger value="sla" className="text-xs flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Gestão de SLA ({slaPolicies.length})
          </TabsTrigger>
          <TabsTrigger value="notifications" className="text-xs flex items-center gap-1.5">
            <Bell className="h-3.5 w-3.5" />
            Notificações
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: EQUIPES */}
        <TabsContent value="teams" className="space-y-4 pt-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-semibold">Equipes Operacionais da Ciafal</h3>
              <p className="text-xs text-muted-foreground">
                Setores de atendimento, coordenadores, horário de expediente e distribuição
                automática
              </p>
            </div>
            <Button
              onClick={() => setIsTeamModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova Equipe
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => {
              const teamReq = parseRequiredFields(team.required_fields)
              return (
                <Card key={team.id} className="hover:shadow-md transition flex flex-col">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="font-mono text-xs">
                        {team.code || 'EQUIPE'}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className="text-[10px] bg-emerald-50 text-emerald-700"
                      >
                        Ativa
                      </Badge>
                    </div>
                    <CardTitle className="text-base font-semibold mt-1">{team.name}</CardTitle>
                    <CardDescription className="text-xs line-clamp-2">
                      {team.description || 'Equipe interna de suporte Ciafal'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 pt-2 text-xs space-y-2 border-t mt-2 text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Horário de Atendimento:</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {team.working_hours || '08:00 às 18:00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Distribuição:</span>
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {team.auto_assign_rule || 'manual'}
                      </Badge>
                    </div>
                  </CardContent>
                  <div className="p-4 pt-3 border-t mt-auto space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                        Campos obrigatórios:
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        aria-label={`Configurar campos obrigatórios da equipe ${team.name}`}
                        onClick={() => {
                          setReqTeam(team)
                          setIsTeamReqDialogOpen(true)
                        }}
                      >
                        <Pencil className="h-3 w-3 mr-1" aria-hidden="true" />
                        Configurar
                      </Button>
                    </div>
                    {teamReq.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground italic">
                        Nenhum campo marcado como obrigatório nesta equipe.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {teamReq.map((key) => (
                          <Badge key={key} variant="secondary" className="text-[10px] font-normal">
                            {REQUIRABLE_FIELD_LABELS[key] || key}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        {/* TAB 2: CATEGORIAS */}
        <TabsContent value="categories" className="space-y-4 pt-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-semibold">Categorias & Tipos de Chamados</h3>
              <p className="text-xs text-muted-foreground">
                Classificação vinculada a formulários, equipe responsável e checklist padrão
              </p>
            </div>
            <Button
              onClick={() => openCategoryModal()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova Categoria
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((cat) => {
              const catReq = parseRequiredFields(cat.required_fields)
              return (
                <Card key={cat.id} className="flex flex-col">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base font-semibold">{cat.name}</CardTitle>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Editar categoria ${cat.name}`}
                          onClick={() => openCategoryModal(cat)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-rose-600 hover:text-rose-700"
                          aria-label={`Desativar categoria ${cat.name}`}
                          onClick={() => handleDeactivateCategory(cat)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <CardDescription className="text-xs">{cat.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 pt-2 text-xs space-y-2 flex-1">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Prazo Resolução Padrão:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {cat.sla_resolution_hours || 24} horas
                      </span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Primeira Resposta:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {cat.sla_first_response_hours || 4} horas
                      </span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Prioridade padrão:</span>
                      <Badge variant="outline" className="text-[10px]">
                        {PRIORITY_LABELS[cat.default_priority || 'medium'].label}
                      </Badge>
                    </div>
                    {Array.isArray(cat.subcategories) && cat.subcategories.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <Tag className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                        {cat.subcategories.map((s) => (
                          <Badge key={s} variant="secondary" className="text-[10px] font-normal">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                  <div className="p-4 pt-3 border-t mt-auto space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                        Campos obrigatórios:
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px]"
                        onClick={() => {
                          setReqCategory(cat)
                          setIsReqDialogOpen(true)
                        }}
                      >
                        <Pencil className="h-3 w-3 mr-1" aria-hidden="true" />
                        Configurar
                      </Button>
                    </div>
                    {catReq.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground italic">
                        Nenhum campo marcado como obrigatório nesta categoria.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {catReq.map((key) => (
                          <Badge key={key} variant="secondary" className="text-[10px] font-normal">
                            {REQUIRABLE_FIELD_LABELS[key] || key}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        {/* TAB 3: SLA POLICIES */}
        <TabsContent value="sla" className="space-y-4 pt-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-base font-semibold">Políticas de SLA por Prioridade</h3>
              <p className="text-xs text-muted-foreground">
                Definição dos tempos de resposta, resolução e escalonamento de alerta
              </p>
            </div>
            <Button
              onClick={() => setIsSlaModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo SLA
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-900 uppercase text-muted-foreground border-b">
                <tr>
                  <th className="p-3">Nome da Política</th>
                  <th className="p-3">Prioridade</th>
                  <th className="p-3">1ª Resposta</th>
                  <th className="p-3">Resolução Máxima</th>
                  <th className="p-3">Gatilho de Risco (Amarelo)</th>
                  <th className="p-3">Horário Comercial</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {slaPolicies.map((p) => {
                  const prioInfo = PRIORITY_LABELS[p.priority || 'medium']

                  return (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                      <td className="p-3 font-semibold">{p.name}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded ${prioInfo.color}`}>
                          {prioInfo.label}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-indigo-600">
                        {p.first_response_limit_hours}h
                      </td>
                      <td className="p-3 font-bold text-rose-600">{p.resolution_limit_hours}h</td>
                      <td className="p-3 text-amber-600 font-medium">
                        {p.escalation_warning_percent || 80}% do tempo
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-[10px]">
                          {p.business_hours_only ? 'Sim (Úteis)' : '24/7 Corrido'}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* TAB 4: NOTIFICAÇÕES */}
        <TabsContent value="notifications" className="space-y-4 pt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Configuração de Notificações Internas & E-mail
              </CardTitle>
              <CardDescription>
                Notificações instantâneas no sininho do HUB e disparos transacionais
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-4 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200">
                <strong>Status de Integração de E-mail:</strong> O usuário ainda não configurou as
                credenciais SMTP/Exchange do domínio Ciafal. As notificações internas do HUB estão
                ativas em tempo real no sistema, e o canal de e-mail pode ser ligado facilmente a
                qualquer momento nas variáveis de ambiente sem interrupção do serviço.
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      Notificar na abertura de novo chamado
                    </div>
                    <div className="text-muted-foreground">
                      Envia alerta no sininho para os membros da equipe destino
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">
                    Ativado
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      Notificar quando o chamado entrar em risco de SLA (80%)
                    </div>
                    <div className="text-muted-foreground">
                      Alerta o coordenador da equipe responsável
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">
                    Ativado
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      Notificar solicitante quando houver nova mensagem no Chatter
                    </div>
                    <div className="text-muted-foreground">
                      Gera aviso direto no Portal do Solicitante
                    </div>
                  </div>
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">
                    Ativado
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Team Modal */}
      <Dialog open={isTeamModalOpen} onOpenChange={setIsTeamModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSaveTeam}>
            <DialogHeader>
              <DialogTitle>Criar Nova Equipe</DialogTitle>
              <DialogDescription>
                Cadastre uma nova equipe de atendimento no HUB Ciafal
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Nome da Equipe</label>
                <Input
                  placeholder="Ex: Controladoria & Custos"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Código / Sigla</label>
                <Input
                  placeholder="Ex: CTRL"
                  value={teamCode}
                  onChange={(e) => setTeamCode(e.target.value)}
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Horário de Atendimento</label>
                <Input value={teamHours} onChange={(e) => setTeamHours(e.target.value)} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Regra de Distribuição Automática</label>
                <Select value={teamRule} onValueChange={(v: any) => setTeamRule(v)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="least_busy">Menor Carga de Trabalho (Least Busy)</SelectItem>
                    <SelectItem value="round_robin">Rodízio Igualitário (Round Robin)</SelectItem>
                    <SelectItem value="manual">Distribuição Manual pelo Coordenador</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsTeamModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-indigo-600 text-white">
                Salvar Equipe
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Category Modal (criar / editar) */}
      <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSaveCategory}>
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? 'Editar Categoria de Chamado' : 'Nova Categoria de Chamado'}
              </DialogTitle>
              <DialogDescription>
                {editingCategory
                  ? 'Altere os dados da categoria selecionada'
                  : 'Adicione uma nova categoria de problema ou solicitação'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-3 text-xs">
              <div>
                <label htmlFor="cat-name" className="font-semibold block mb-1">
                  Nome da Categoria
                </label>
                <Input
                  id="cat-name"
                  placeholder="Ex: Segurança e Acessos Físicos"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Equipe Responsável</label>
                <Select value={catTeamId} onValueChange={setCatTeamId}>
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="Selecione a equipe" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label htmlFor="cat-subcategories" className="font-semibold block mb-1">
                  Subcategorias (separadas por vírgula)
                </label>
                <Input
                  id="cat-subcategories"
                  placeholder="Ex: Emissão de NF-e, Cadastro de Produtos"
                  value={catSubcategories}
                  onChange={(e) => setCatSubcategories(e.target.value)}
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Prioridade Padrão</label>
                <Select value={catPriority} onValueChange={(v: any) => setCatPriority(v)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Baixa</SelectItem>
                    <SelectItem value="medium">Média</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                    <SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cat-resp-hours" className="font-semibold block mb-1">
                    1ª Resposta (Horas)
                  </label>
                  <Input
                    id="cat-resp-hours"
                    type="number"
                    value={catRespHours}
                    onChange={(e) => setCatRespHours(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="cat-res-hours" className="font-semibold block mb-1">
                    Resolução (Horas)
                  </label>
                  <Input
                    id="cat-res-hours"
                    type="number"
                    value={catResHours}
                    onChange={(e) => setCatResHours(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-1">Campos Obrigatórios</label>
                <div className="flex flex-wrap gap-1.5 min-h-[26px]">
                  {catRequiredFields.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground italic">
                      Nenhum campo obrigatório configurado.
                    </span>
                  ) : (
                    catRequiredFields.map((key) => (
                      <Badge key={key} variant="secondary" className="text-[10px] font-normal">
                        {REQUIRABLE_FIELD_LABELS[key] || key}
                      </Badge>
                    ))
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 h-7 text-[11px]"
                  onClick={() => {
                    setReqCategory(editingCategory ?? ({ name: catName } as TicketCategoryRecord))
                    setIsReqDialogOpen(true)
                  }}
                >
                  <ListChecks className="h-3 w-3 mr-1" aria-hidden="true" />
                  {editingCategory
                    ? 'Editar campos obrigatórios'
                    : 'Configurar campos obrigatórios'}
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCategoryModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-indigo-600 text-white"
                disabled={isSavingCategory}
              >
                {isSavingCategory ? 'Salvando…' : 'Salvar Categoria'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Required fields dialog (via card ou via modal da categoria) */}
      <RequiredFieldsDialog
        key={JSON.stringify(
          reqCategory ? parseRequiredFields(reqCategory.required_fields) : catRequiredFields,
        )}
        open={isReqDialogOpen}
        onOpenChange={setIsReqDialogOpen}
        entityKind="categoria"
        entityName={reqCategory?.name ?? ''}
        initial={reqCategory ? parseRequiredFields(reqCategory.required_fields) : catRequiredFields}
        isSaving={isSavingReq}
        onSave={async (keys) => {
          if (reqCategory?.id) {
            await handleSaveRequiredFields(reqCategory, keys)
            // sincroniza o estado do modal de categoria (caso esteja aberto)
            setCatRequiredFields(keys)
          } else {
            // categoria ainda não salva: guarda localmente e grava junto ao salvar
            setCatRequiredFields(keys)
          }
        }}
      />

      {/* Required fields dialog da equipe */}
      <RequiredFieldsDialog
        key={`team-${JSON.stringify(reqTeam ? parseRequiredFields(reqTeam.required_fields) : [])}`}
        open={isTeamReqDialogOpen}
        onOpenChange={setIsTeamReqDialogOpen}
        entityKind="equipe"
        entityName={reqTeam?.name ?? ''}
        initial={reqTeam ? parseRequiredFields(reqTeam.required_fields) : []}
        isSaving={isSavingTeamReq}
        onSave={async (keys) => {
          if (reqTeam?.id) {
            await handleSaveTeamRequiredFields(reqTeam, keys)
          }
        }}
      />

      {/* New SLA Modal */}
      <Dialog open={isSlaModalOpen} onOpenChange={setIsSlaModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSaveSla}>
            <DialogHeader>
              <DialogTitle>Nova Política de SLA</DialogTitle>
              <DialogDescription>
                Cadastre parâmetros de tempo de resposta e resolução
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Nome da Política</label>
                <Input
                  placeholder="Ex: SLA Emergência Fábrica"
                  value={slaName}
                  onChange={(e) => setSlaName(e.target.value)}
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Prioridade</label>
                <Select value={slaPriority} onValueChange={(v: any) => setSlaPriority(v)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Crítica (P1)</SelectItem>
                    <SelectItem value="urgent">Urgente (P2)</SelectItem>
                    <SelectItem value="high">Alta (P3)</SelectItem>
                    <SelectItem value="medium">Média (P4)</SelectItem>
                    <SelectItem value="low">Baixa (P5)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Tempo Limite 1ª Resposta (Horas)</label>
                <Input
                  type="number"
                  value={slaRespLimit}
                  onChange={(e) => setSlaRespLimit(e.target.value)}
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">
                  Tempo Limite de Resolução (Horas)
                </label>
                <Input
                  type="number"
                  value={slaResLimit}
                  onChange={(e) => setSlaResLimit(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsSlaModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-indigo-600 text-white">
                Salvar SLA
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
