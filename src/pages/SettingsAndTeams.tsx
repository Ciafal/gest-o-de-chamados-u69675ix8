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

  // Category Modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [catName, setCatName] = useState('')
  const [catTeamId, setCatTeamId] = useState('')
  const [catDesc, setCatDesc] = useState('')
  const [catRespHours, setCatRespHours] = useState('4')
  const [catResHours, setCatResHours] = useState('24')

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

  // Create Category
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) {
      toast.error('Nome da categoria é obrigatório')
      return
    }

    try {
      await pb.collection('ticket_categories').create({
        name: catName,
        description: catDesc,
        team_id: catTeamId || undefined,
        sla_first_response_hours: parseInt(catRespHours, 10) || 4,
        sla_resolution_hours: parseInt(catResHours, 10) || 24,
        active: true,
      })
      toast.success('Categoria cadastrada com sucesso!')
      setIsCategoryModalOpen(false)
      setCatName('')
      setCatDesc('')
      loadAll()
    } catch {
      toast.error('Erro ao cadastrar categoria')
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
            {teams.map((team) => (
              <Card key={team.id} className="hover:shadow-md transition">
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
              </Card>
            ))}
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
              onClick={() => setIsCategoryModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Nova Categoria
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((cat) => (
              <Card key={cat.id}>
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-base font-semibold">{cat.name}</CardTitle>
                  <CardDescription className="text-xs">{cat.description}</CardDescription>
                </CardHeader>
                <CardContent className="p-4 pt-2 text-xs space-y-2">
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
                </CardContent>
              </Card>
            ))}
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

      {/* New Category Modal */}
      <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSaveCategory}>
            <DialogHeader>
              <DialogTitle>Nova Categoria de Chamado</DialogTitle>
              <DialogDescription>
                Adicione uma nova categoria de problema ou solicitação
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Nome da Categoria</label>
                <Input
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
                <label className="font-semibold block mb-1">Prazo de Resolução (Horas)</label>
                <Input
                  type="number"
                  value={catResHours}
                  onChange={(e) => setCatResHours(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCategoryModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-indigo-600 text-white">
                Salvar Categoria
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
