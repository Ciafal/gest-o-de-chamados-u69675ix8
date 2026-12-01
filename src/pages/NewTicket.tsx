import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import {
  PlusCircle,
  Upload,
  Image as ImageIcon,
  Star,
  Clock,
  Sparkles,
  Paperclip,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  X,
  FileText,
  Building,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

import { ticketsService } from '@/services/ticketsService'
import { useAuth } from '@/context/AuthContext'
import type {
  TeamRecord,
  TicketCategoryRecord,
  SlaPolicyRecord,
  TicketPriority,
  UserRecord,
} from '@/types/tickets'
import { PRIORITY_LABELS } from '@/types/tickets'
import {
  newTicketSchema,
  type NewTicketFormValues,
  REQUIRABLE_FIELD_LABELS,
  parseRequiredFields,
  isEmptyFieldValue,
  parseTags,
  createAttachmentItem,
  revokeAttachmentItem,
  MAX_ATTACHMENT_BYTES,
  type AttachmentItem,
} from '@/components/tickets/ticketFormModel'
import { TicketExtraFields } from '@/components/tickets/TicketExtraFields'

export default function NewTicket() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [teams, setTeams] = useState<TeamRecord[]>([])
  const [categories, setCategories] = useState<TicketCategoryRecord[]>([])
  const [slaPolicies, setSlaPolicies] = useState<SlaPolicyRecord[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [attachments, setAttachments] = useState<AttachmentItem[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Load select options
  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [tList, cList, sList, uList] = await Promise.all([
          ticketsService.getTeams(),
          ticketsService.getCategories(),
          ticketsService.getSlaPolicies(),
          ticketsService.getUsers().catch(() => [] as UserRecord[]),
        ])
        setTeams(tList)
        setCategories(cList)
        setSlaPolicies(sList)
        setUsers(uList)
      } catch (err) {
        console.error('Erro ao carregar listas de suporte', err)
      }
    }
    loadLookups()
  }, [])

  const form = useForm<NewTicketFormValues>({
    resolver: zodResolver(newTicketSchema),
    mode: 'onTouched',
    defaultValues: {
      title: '',
      description: '',
      company: 'Ciafal Matriz',
      unit: 'Unidade Industrial 01',
      department: user?.department || 'Operações',
      team_id: '',
      category_id: '',
      subcategory: '',
      priority: 'high',
      impact: 'medium',
      urgency: 'high',
      scheduled_date: '',
      estimated_hours: 2,
      assigned_to: '',
      phone: '',
      customer: '',
      product: '',
      tags: '',
      additional_info: '',
      expected_start_date: '',
      expected_end_date: '',
      observers: [],
      additional_assignees: [],
    },
  })

  // Watch selected category to sync team and SLA defaults
  const watchedCategoryId = form.watch('category_id')
  const watchedPriority = form.watch('priority')
  const watchedTeamId = form.watch('team_id')

  const selectedCategory = categories.find((c) => c.id === watchedCategoryId)
  const selectedTeam = teams.find((t) => t.id === watchedTeamId)
  const selectedSlaPolicy = slaPolicies.find((s) => s.priority === watchedPriority)

  // Campos obrigatórios: parametrização da categoria somada à da equipe
  const requiredKeys = Array.from(
    new Set([
      ...parseRequiredFields(selectedCategory?.required_fields),
      ...parseRequiredFields(selectedTeam?.required_fields),
    ]),
  )

  useEffect(() => {
    if (selectedCategory && selectedCategory.team_id) {
      form.setValue('team_id', selectedCategory.team_id)
    }
    if (selectedCategory && selectedCategory.default_priority) {
      form.setValue('priority', selectedCategory.default_priority)
    }
  }, [watchedCategoryId, selectedCategory])

  // Colagem de imagem na descrição: a imagem vira anexo do chamado
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile()
        if (file) {
          setAttachments((prev) => [...prev, createAttachmentItem(file)])
          toast.success('Imagem colada e adicionada aos anexos!')
        }
      }
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files)
      const tooBig = newFiles.filter((f) => f.size > MAX_ATTACHMENT_BYTES)
      if (tooBig.length > 0) {
        toast.error(
          `Arquivo acima de 200MB não foi anexado: ${tooBig.map((f) => f.name).join(', ')}`,
        )
      }
      const accepted = newFiles.filter((f) => f.size <= MAX_ATTACHMENT_BYTES)
      setAttachments((prev) => [...prev, ...accepted.map(createAttachmentItem)])
      e.target.value = ''
    }
  }

  const removeAttachment = (id: string) => {
    const target = attachments.find((a) => a.id === id)
    if (target) revokeAttachmentItem(target)
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  const onSubmit = async (values: NewTicketFormValues) => {
    // Validação dos campos marcados como obrigatórios na parametrização
    const missing = requiredKeys.filter((key) =>
      isEmptyFieldValue(values[key as keyof NewTicketFormValues]),
    )
    if (missing.length > 0) {
      missing.forEach((key) =>
        form.setError(key as keyof NewTicketFormValues, {
          type: 'required',
          message: 'Campo obrigatório para esta categoria ou equipe',
        }),
      )
      toast.error(
        `Preencha os campos obrigatórios: ${missing.map((k) => REQUIRABLE_FIELD_LABELS[k] ?? k).join(', ')}`,
      )
      return
    }

    setIsSubmitting(true)
    try {
      // Calculate SLA due dates based on policy
      const now = new Date()
      let slaRespDue = new Date(now.getTime() + 4 * 3600 * 1000).toISOString()
      let slaResDue = new Date(now.getTime() + 24 * 3600 * 1000).toISOString()

      if (selectedSlaPolicy) {
        slaRespDue = new Date(
          now.getTime() + selectedSlaPolicy.first_response_limit_hours * 3600 * 1000,
        ).toISOString()
        slaResDue = new Date(
          now.getTime() + selectedSlaPolicy.resolution_limit_hours * 3600 * 1000,
        ).toISOString()
      }

      const created = await ticketsService.create({
        title: values.title,
        description: values.description,
        company: values.company,
        unit: values.unit,
        department: values.department,
        status: 'aberto',
        priority: values.priority as TicketPriority,
        category_id: values.category_id,
        subcategory: values.subcategory,
        team_id: values.team_id,
        requester_id: user?.id,
        requester_name: user?.name || 'Colaborador Ciafal',
        requester_email: user?.email || 'contato@ciafal.com.br',
        impact: values.impact,
        urgency: values.urgency,
        sla_policy_id: selectedSlaPolicy?.id,
        sla_first_response_due: slaRespDue,
        sla_resolution_due: slaResDue,
        sla_status: 'normal',
        estimated_hours: values.estimated_hours || 0,
        spent_hours: 0,
        scheduled_date: values.scheduled_date || undefined,
        assigned_to: values.assigned_to || undefined,
        phone: values.phone || undefined,
        customer: values.customer || undefined,
        product: values.product || undefined,
        tags: parseTags(values.tags),
        additional_info: values.additional_info || undefined,
        expected_start_date: values.expected_start_date || undefined,
        expected_end_date: values.expected_end_date || undefined,
        observers: values.observers ?? [],
        additional_assignees: values.additional_assignees ?? [],
      })

      // Upload any attachments attached
      for (const item of attachments) {
        try {
          await ticketsService.uploadAttachment(created.id, item.file)
        } catch (attErr) {
          console.error('Falha ao subir anexo:', attErr)
        }
      }

      toast.success(`Chamado ${created.code} aberto com sucesso!`)
      navigate(`/chamados/${created.id}`)
    } catch (err: any) {
      console.error('Erro ao abrir chamado', err)
      toast.error('Ocorreu um erro ao registrar o chamado. Verifique os dados.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Parse subcategories if JSON
  const subcategoryOptions: string[] = selectedCategory
    ? typeof selectedCategory.subcategories === 'string'
      ? JSON.parse(selectedCategory.subcategories || '[]')
      : selectedCategory.subcategories || []
    : []

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(-1)}
            aria-label="Voltar à tela anterior"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <PlusCircle className="h-6 w-6 text-indigo-600" />
              Abrir Novo Chamado
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Preencha as informações para encaminhar sua solicitação à equipe técnica responsável
            </p>
          </div>
        </div>
      </div>

      <Form {...form}>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Section 1: Dados Gerais e Localização */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">1. Unidade e Localização</CardTitle>
              <CardDescription className="text-xs">
                Identifique onde o problema está ocorrendo na Ciafal
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa / Razão Social</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a empresa" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Ciafal Matriz">Ciafal Matriz (SP)</SelectItem>
                        <SelectItem value="Ciafal Filial PR">
                          Ciafal Filial Curitiba (PR)
                        </SelectItem>
                        <SelectItem value="Ciafal Filial MG">Ciafal Filial Betim (MG)</SelectItem>
                        <SelectItem value="Ciafal Aços Especiais">Ciafal Aços Especiais</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidade / Galpão</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Unidade 01, Laminação..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Setor / Centro de Custo</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Expedição, Usinagem, TI..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Section 2: Classificação e Equipe */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                2. Classificação & Equipe de Atendimento
              </CardTitle>
              <CardDescription className="text-xs">
                Selecione a categoria para definir automaticamente o fluxo e o SLA correspondente
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Categoria do Chamado</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a categoria" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="subcategory"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subcategoria / Tipo Específico</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a subcategoria" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {subcategoryOptions.map((sub) => (
                            <SelectItem key={sub} value={sub}>
                              {sub}
                            </SelectItem>
                          ))}
                          <SelectItem value="Outros">Outros / Não Listado</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="team_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipe Destino</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a equipe" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {teams.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name} ({t.code || 'EQUIPE'})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* SLA Preview Banner */}
              {selectedSlaPolicy && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-900 dark:text-indigo-200">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-indigo-600" />
                    <span>
                      <strong>SLA Estimado:</strong> Resposta inicial em até{' '}
                      <strong>{selectedSlaPolicy.first_response_limit_hours}h</strong> | Resolução
                      em até <strong>{selectedSlaPolicy.resolution_limit_hours}h</strong>
                    </span>
                  </div>
                  <Badge variant="outline" className="text-[10px] bg-white dark:bg-slate-900">
                    {selectedSlaPolicy.name}
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 3: Prioridade por Estrelas e Matriz de Impacto */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                3. Criticidade e Prioridade por Estrelas
              </CardTitle>
              <CardDescription className="text-xs">
                Selecione o nível de prioridade (de 1 a 5 estrelas) conforme o impacto operacional
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel>Nível de Prioridade</FormLabel>
                    <FormControl>
                      <RadioGroup
                        value={field.value}
                        onValueChange={field.onChange}
                        className="grid grid-cols-1 sm:grid-cols-5 gap-2"
                      >
                        {(['low', 'medium', 'high', 'urgent', 'critical'] as TicketPriority[]).map(
                          (pKey) => {
                            const pInfo = PRIORITY_LABELS[pKey]
                            const isSelected = field.value === pKey

                            return (
                              <label
                                key={pKey}
                                className={`flex flex-col items-center justify-center p-3 rounded-lg border text-center cursor-pointer transition ${
                                  isSelected
                                    ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 font-bold ring-2 ring-indigo-500'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-900'
                                }`}
                              >
                                <RadioGroupItem value={pKey} className="sr-only" />
                                <div className="flex gap-0.5 text-amber-400 mb-1">
                                  {[...Array(pInfo.stars)].map((_, i) => (
                                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                                  ))}
                                </div>
                                <span className="text-xs">{pInfo.label}</span>
                              </label>
                            )
                          },
                        )}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <FormField
                  control={form.control}
                  name="impact"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Impacto no Negócio</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">Baixo (1 usuário ou local isolado)</SelectItem>
                          <SelectItem value="medium">Médio (Setor ou processo pontual)</SelectItem>
                          <SelectItem value="high">Alto (Toda a fábrica ou expedição)</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="urgency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Urgência Operacional</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">Baixa (Pode aguardar dias)</SelectItem>
                          <SelectItem value="medium">Média (Aguardar até 24h)</SelectItem>
                          <SelectItem value="high">Alta (Linha parada / Imediato)</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="scheduled_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data Programada (opcional)</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Section 4: Detalhes, Anexos e Colagem de Imagem */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">
                4. Descrição do Problema & Evidências
              </CardTitle>
              <CardDescription className="text-xs">
                Você pode colar prints com <strong>Ctrl+V</strong> diretamente na caixa de texto ou
                anexar imagens, vídeos, PDFs e planilhas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Título Resumido do Chamado</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: Erro ao faturar NF-e de bobina na expedição"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição Detalhada & Procedimento (Suporta Ctrl+V)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Descreva detalhadamente o ocorrido, mensagens de erro apresentadas e tentativas realizadas. Pressione Ctrl+V aqui para colar prints..."
                        rows={5}
                        onPaste={handlePaste}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* File Upload Zone */}
              <div className="border-2 border-dashed rounded-lg p-4 text-center hover:border-indigo-400 transition bg-slate-50/50 dark:bg-slate-900/50">
                <label className="cursor-pointer flex flex-col items-center space-y-1 rounded-md focus-within:ring-2 focus-within:ring-indigo-500">
                  <Upload className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Clique para selecionar arquivos ou arraste aqui
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Imagens, vídeos, PDFs, planilhas e documentos (até 200MB cada)
                  </span>
                  <input
                    type="file"
                    multiple
                    className="sr-only"
                    onChange={handleFileUpload}
                    accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.zip"
                  />
                </label>
              </div>

              {/* Lista de anexos (imagens coladas e arquivos selecionados) */}
              {attachments.length > 0 && (
                <div className="space-y-1">
                  <span className="text-xs font-medium">
                    Arquivos Anexados ({attachments.length}):
                  </span>
                  <ul className="space-y-1">
                    {attachments.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between p-2 rounded bg-slate-100 dark:bg-slate-800 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {item.previewUrl ? (
                            <img
                              src={item.previewUrl}
                              alt=""
                              width={40}
                              height={40}
                              className="h-10 w-10 rounded object-cover shrink-0"
                            />
                          ) : (
                            <FileText
                              className="h-4 w-4 text-indigo-500 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{item.file.name}</span>
                          <span className="text-muted-foreground text-[10px] shrink-0">
                            ({(item.file.size / 1024).toFixed(0)} KB)
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeAttachment(item.id)}
                          className="h-6 w-6 text-slate-400 hover:text-rose-500"
                          aria-label={`Remover anexo ${item.file.name}`}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 5: Campos complementares e de gestão */}
          <TicketExtraFields form={form} users={users} requiredKeys={requiredKeys} />

          {/* Submit Action Bar */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => navigate('/chamados')}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-6"
            >
              {isSubmitting ? 'Registrando Chamado...' : 'Confirmar e Abrir Chamado'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
