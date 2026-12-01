import pb from '@/lib/pocketbase/client'
import type {
  TicketRecord,
  TicketHistoryRecord,
  TicketMessageRecord,
  TicketTimelogRecord,
  TicketTaskRecord,
  TicketCategoryRecord,
  TeamRecord,
  SlaPolicyRecord,
  KnowledgeArticleRecord,
  SystemNotificationRecord,
  TicketAttachmentRecord,
  UserRecord,
  TicketStatus,
} from '@/types/tickets'

export const ticketsService = {
  async list(filter = '', sort = '-created', limit = 100): Promise<TicketRecord[]> {
    return pb.collection('tickets').getFullList<TicketRecord>({
      filter,
      sort,
      expand: 'category_id,team_id,assigned_to,requester_id,sla_policy_id',
      requestKey: null,
    })
  },

  async getById(id: string): Promise<TicketRecord> {
    return pb.collection('tickets').getOne<TicketRecord>(id, {
      expand: 'category_id,team_id,assigned_to,requester_id,sla_policy_id',
      requestKey: null,
    })
  },

  async create(data: Partial<TicketRecord>): Promise<TicketRecord> {
    // Generate sequential number and code if not present
    let nextCode = data.code
    let nextSeq = data.sequential_number

    if (!nextCode) {
      try {
        const highest = await pb.collection('tickets').getList<TicketRecord>(1, 1, {
          sort: '-sequential_number',
          fields: 'sequential_number',
        })
        const max = highest.items[0]?.sequential_number || 0
        nextSeq = max + 1
        nextCode = `CIAF-${String(nextSeq).padStart(4, '0')}`
      } catch (_) {
        nextSeq = 1
        nextCode = 'CIAF-0001'
      }
    }

    const created = await pb.collection('tickets').create<TicketRecord>({
      ...data,
      code: nextCode,
      sequential_number: nextSeq,
    })

    // Register initial audit trail
    const currentUser = pb.authStore.record as unknown as UserRecord | null
    await pb.collection('ticket_history').create<TicketHistoryRecord>({
      ticket_id: created.id,
      user_id: currentUser?.id || created.requester_id,
      user_name: currentUser?.name || created.requester_name || 'Solicitante',
      action: 'abertura_chamado',
      previous_status: '',
      new_status: created.status,
      notes: 'Chamado registrado no HUB Ciafal',
    })

    return created
  },

  async updateStatus(
    id: string,
    newStatus: TicketStatus,
    notes?: string,
    additionalUpdates: Partial<TicketRecord> = {},
  ): Promise<TicketRecord> {
    const current = await this.getById(id)
    const prevStatus = current.status

    const updates: Record<string, unknown> = {
      ...additionalUpdates,
      status: newStatus,
    }

    if (newStatus === 'em_atendimento' && !current.first_responded_at) {
      updates.first_responded_at = new Date().toISOString()
    }

    if (newStatus === 'concluido' && !current.resolved_at) {
      updates.resolved_at = new Date().toISOString()
    }

    if (newStatus === 'encerrado' && !current.closed_at) {
      updates.closed_at = new Date().toISOString()
    }

    const updated = await pb.collection('tickets').update<TicketRecord>(id, updates, {
      expand: 'category_id,team_id,assigned_to,requester_id,sla_policy_id',
    })

    // Log history
    const currentUser = pb.authStore.record as unknown as UserRecord | null
    await pb.collection('ticket_history').create<TicketHistoryRecord>({
      ticket_id: id,
      user_id: currentUser?.id,
      user_name: currentUser?.name || 'Sistema / Técnico',
      action: 'mudanca_status',
      previous_status: prevStatus,
      new_status: newStatus,
      notes: notes || `Status alterado de ${prevStatus} para ${newStatus}`,
    })

    return updated
  },

  async update(id: string, data: Partial<TicketRecord>): Promise<TicketRecord> {
    return pb.collection('tickets').update<TicketRecord>(id, data, {
      expand: 'category_id,team_id,assigned_to,requester_id,sla_policy_id',
    })
  },

  async delete(id: string): Promise<boolean> {
    return pb.collection('tickets').delete(id)
  },

  // Audit history
  async getHistory(ticketId: string): Promise<TicketHistoryRecord[]> {
    return pb.collection('ticket_history').getFullList<TicketHistoryRecord>({
      filter: `ticket_id = "${ticketId}"`,
      sort: '-created',
      requestKey: null,
    })
  },

  // Messages / Chatter
  async getMessages(ticketId: string): Promise<TicketMessageRecord[]> {
    return pb.collection('ticket_messages').getFullList<TicketMessageRecord>({
      filter: `ticket_id = "${ticketId}"`,
      sort: 'created',
      expand: 'user_id',
      requestKey: null,
    })
  },

  async addMessage(
    ticketId: string,
    message: string,
    type: 'external' | 'internal' | 'system' = 'internal',
  ): Promise<TicketMessageRecord> {
    const currentUser = pb.authStore.record as unknown as UserRecord | null
    return pb.collection('ticket_messages').create<TicketMessageRecord>({
      ticket_id: ticketId,
      user_id: currentUser?.id,
      user_name: currentUser?.name || 'Usuário',
      type,
      message,
    })
  },

  // Timelogs
  async getTimelogs(ticketId: string): Promise<TicketTimelogRecord[]> {
    return pb.collection('ticket_timelogs').getFullList<TicketTimelogRecord>({
      filter: `ticket_id = "${ticketId}"`,
      sort: '-date',
      expand: 'user_id',
      requestKey: null,
    })
  },

  async addTimelog(
    ticketId: string,
    data: Partial<TicketTimelogRecord>,
  ): Promise<TicketTimelogRecord> {
    const currentUser = pb.authStore.record as unknown as UserRecord | null
    const timelog = await pb.collection('ticket_timelogs').create<TicketTimelogRecord>({
      ticket_id: ticketId,
      user_id: currentUser?.id,
      user_name: currentUser?.name || 'Técnico',
      date: data.date || new Date().toISOString(),
      duration_minutes: data.duration_minutes || 0,
      description: data.description || '',
      billable: data.billable ?? true,
      approved: data.approved ?? false,
    })

    // Recalculate spent hours on ticket
    try {
      const allLogs = await this.getTimelogs(ticketId)
      const totalMinutes = allLogs.reduce((acc, curr) => acc + (curr.duration_minutes || 0), 0)
      const spentHours = Math.round((totalMinutes / 60) * 10) / 10
      await pb.collection('tickets').update(ticketId, { spent_hours: spentHours })
    } catch {
      /* intentionally ignored */
    }

    return timelog
  },

  // Tasks / Checklists
  async getTasks(ticketId: string): Promise<TicketTaskRecord[]> {
    return pb.collection('ticket_tasks').getFullList<TicketTaskRecord>({
      filter: `ticket_id = "${ticketId}"`,
      sort: 'order,created',
      requestKey: null,
    })
  },

  async addTask(ticketId: string, title: string): Promise<TicketTaskRecord> {
    return pb.collection('ticket_tasks').create<TicketTaskRecord>({
      ticket_id: ticketId,
      title,
      done: false,
      order: Date.now(),
    })
  },

  async toggleTask(taskId: string, done: boolean): Promise<TicketTaskRecord> {
    return pb.collection('ticket_tasks').update<TicketTaskRecord>(taskId, { done })
  },

  async deleteTask(taskId: string): Promise<boolean> {
    return pb.collection('ticket_tasks').delete(taskId)
  },

  // Attachments
  async getAttachments(ticketId: string): Promise<TicketAttachmentRecord[]> {
    return pb.collection('ticket_attachments').getFullList<TicketAttachmentRecord>({
      filter: `ticket_id = "${ticketId}"`,
      sort: '-created',
      expand: 'uploader_id',
      requestKey: null,
    })
  },

  async uploadAttachment(ticketId: string, file: File): Promise<TicketAttachmentRecord> {
    const currentUser = pb.authStore.record as unknown as UserRecord | null
    const formData = new FormData()
    formData.append('ticket_id', ticketId)
    formData.append('file', file)
    formData.append('file_name', file.name)
    formData.append('file_size', String(file.size))
    formData.append('content_type', file.type || 'application/octet-stream')
    if (currentUser?.id) {
      formData.append('uploader_id', currentUser.id)
    }

    return pb.collection('ticket_attachments').create<TicketAttachmentRecord>(formData)
  },

  // Metadata / Lookup Lists
  async getTeams(): Promise<TeamRecord[]> {
    return pb.collection('teams').getFullList<TeamRecord>({
      filter: 'active = true',
      sort: 'name',
      expand: 'leader_id,members',
      requestKey: null,
    })
  },

  async getCategories(): Promise<TicketCategoryRecord[]> {
    return pb.collection('ticket_categories').getFullList<TicketCategoryRecord>({
      filter: 'active = true',
      sort: 'name',
      expand: 'team_id',
      requestKey: null,
    })
  },

  async getSlaPolicies(): Promise<SlaPolicyRecord[]> {
    return pb.collection('sla_policies').getFullList<SlaPolicyRecord>({
      filter: 'active = true',
      sort: 'name',
      requestKey: null,
    })
  },

  async getUsers(): Promise<UserRecord[]> {
    return pb.collection('users').getFullList<UserRecord>({
      sort: 'name',
      requestKey: null,
    })
  },

  async getKnowledgeArticles(search = ''): Promise<KnowledgeArticleRecord[]> {
    const filter = search
      ? `title ~ "${search}" || summary ~ "${search}" || content ~ "${search}"`
      : ''
    return pb.collection('knowledge_articles').getFullList<KnowledgeArticleRecord>({
      filter,
      sort: '-views,-created',
      expand: 'author_id',
      requestKey: null,
    })
  },

  async getNotifications(): Promise<SystemNotificationRecord[]> {
    const currentUser = pb.authStore.record as unknown as UserRecord | null
    if (!currentUser?.id) return []
    return pb.collection('system_notifications').getFullList<SystemNotificationRecord>({
      filter: `user_id = "${currentUser.id}" && read = false`,
      sort: '-created',
      requestKey: null,
    })
  },
}
