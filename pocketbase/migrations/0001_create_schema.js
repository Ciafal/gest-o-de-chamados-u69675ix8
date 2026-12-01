migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    // Add role, department, phone to users
    if (!users.fields.getByName('role')) {
      users.fields.add(
        new SelectField({
          name: 'role',
          values: ['admin', 'coordinator', 'technician', 'requester'],
          maxSelect: 1,
        }),
      )
    }

    if (!users.fields.getByName('department')) {
      users.fields.add(
        new TextField({
          name: 'department',
        }),
      )
    }

    if (!users.fields.getByName('phone')) {
      users.fields.add(
        new TextField({
          name: 'phone',
        }),
      )
    }

    // Adjust rules so authenticated users can view teammates/coordinators for assignment and requests
    users.listRule = "@request.auth.id != ''"
    users.viewRule = "@request.auth.id != ''"
    users.updateRule = 'id = @request.auth.id && @request.body.role:changed = false'
    app.save(users)

    // 1. Equipes (teams)
    const teams = new Collection({
      name: 'teams',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'code', type: 'text' },
        { name: 'description', type: 'text' },
        { name: 'leader_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'members', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 50 },
        { name: 'active', type: 'bool' },
        { name: 'working_hours', type: 'text' },
        {
          name: 'auto_assign_rule',
          type: 'select',
          values: ['round_robin', 'least_busy', 'manual'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(teams)

    // 2. Categorias (categories)
    const categories = new Collection({
      name: 'ticket_categories',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'team_id', type: 'relation', collectionId: teams.id, maxSelect: 1 },
        { name: 'subcategories', type: 'json' }, // array of strings
        {
          name: 'default_priority',
          type: 'select',
          values: ['low', 'medium', 'high', 'urgent', 'critical'],
          maxSelect: 1,
        },
        { name: 'sla_first_response_hours', type: 'number' },
        { name: 'sla_resolution_hours', type: 'number' },
        { name: 'checklist_template', type: 'json' }, // array of default checklist items
        { name: 'active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(categories)

    // 3. SLAs (sla_policies)
    const slaPolicies = new Collection({
      name: 'sla_policies',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'description', type: 'text' },
        {
          name: 'priority',
          type: 'select',
          values: ['low', 'medium', 'high', 'urgent', 'critical'],
          maxSelect: 1,
        },
        { name: 'first_response_limit_hours', type: 'number', required: true },
        { name: 'start_limit_hours', type: 'number' },
        { name: 'resolution_limit_hours', type: 'number', required: true },
        { name: 'validation_limit_hours', type: 'number' },
        { name: 'business_hours_only', type: 'bool' },
        { name: 'escalation_warning_percent', type: 'number' }, // e.g. 80% (yellow warning)
        { name: 'active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(slaPolicies)

    // 4. Chamados (tickets)
    const tickets = new Collection({
      name: 'tickets',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'code', type: 'text', required: true }, // e.g. CIAF-0001
        { name: 'sequential_number', type: 'number' },
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' }, // rich html or markdown
        { name: 'company', type: 'text' }, // e.g. Ciafal Matriz, Ciafal Filial
        { name: 'unit', type: 'text' }, // Unidade
        { name: 'department', type: 'text' }, // Setor do solicitante
        {
          name: 'status',
          type: 'select',
          values: [
            'aberto',
            'triagem',
            'programado',
            'em_atendimento',
            'em_validacao',
            'concluido',
            'encerrado',
          ],
          maxSelect: 1,
          required: true,
        },
        {
          name: 'priority',
          type: 'select',
          values: ['low', 'medium', 'high', 'urgent', 'critical'],
          maxSelect: 1,
          required: true,
        }, // 1 to 5 stars
        { name: 'category_id', type: 'relation', collectionId: categories.id, maxSelect: 1 },
        { name: 'subcategory', type: 'text' },
        { name: 'team_id', type: 'relation', collectionId: teams.id, maxSelect: 1 },
        { name: 'assigned_to', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        {
          name: 'requester_id',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          required: true,
        },
        { name: 'requester_name', type: 'text' },
        { name: 'requester_email', type: 'text' },
        { name: 'impact', type: 'select', values: ['low', 'medium', 'high'], maxSelect: 1 },
        { name: 'urgency', type: 'select', values: ['low', 'medium', 'high'], maxSelect: 1 },
        { name: 'sla_policy_id', type: 'relation', collectionId: slaPolicies.id, maxSelect: 1 },
        { name: 'sla_first_response_due', type: 'date' },
        { name: 'sla_resolution_due', type: 'date' },
        { name: 'first_responded_at', type: 'date' },
        { name: 'resolved_at', type: 'date' },
        { name: 'closed_at', type: 'date' },
        {
          name: 'sla_status',
          type: 'select',
          values: ['normal', 'warning', 'breached', 'paused'],
          maxSelect: 1,
        },
        { name: 'estimated_hours', type: 'number' },
        { name: 'spent_hours', type: 'number' },
        { name: 'scheduled_date', type: 'date' },
        { name: 'resolution_notes', type: 'text' },
        { name: 'rating_score', type: 'number' }, // 1 to 5 stars from requester
        { name: 'rating_comment', type: 'text' },
        { name: 'reopened_count', type: 'number' },
        { name: 'impediment_reason', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_tickets_code ON tickets (code)'],
    })
    app.save(tickets)

    // 5. Histórico de Etapas / Auditoria (ticket_history)
    const ticketHistory = new Collection({
      name: 'ticket_history',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'ticket_id',
          type: 'relation',
          collectionId: tickets.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'user_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'user_name', type: 'text' },
        { name: 'action', type: 'text', required: true }, // e.g. 'status_change', 'assigned', 'priority_change', 'impediment'
        { name: 'previous_status', type: 'text' },
        { name: 'new_status', type: 'text' },
        { name: 'notes', type: 'text' },
        { name: 'metadata', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(ticketHistory)

    // 6. Mensagens e Chatter (ticket_messages)
    const ticketMessages = new Collection({
      name: 'ticket_messages',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'ticket_id',
          type: 'relation',
          collectionId: tickets.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'user_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'user_name', type: 'text' },
        {
          name: 'type',
          type: 'select',
          values: ['external', 'internal', 'system'],
          maxSelect: 1,
          required: true,
        },
        { name: 'message', type: 'text', required: true },
        { name: 'attachments', type: 'json' }, // URLs or references
        { name: 'mentions', type: 'json' }, // user ids mentioned
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(ticketMessages)

    // 7. Apontamentos de Horas (ticket_timelogs)
    const ticketTimelogs = new Collection({
      name: 'ticket_timelogs',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'ticket_id',
          type: 'relation',
          collectionId: tickets.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        {
          name: 'user_id',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          required: true,
        },
        { name: 'user_name', type: 'text' },
        { name: 'date', type: 'date', required: true },
        { name: 'duration_minutes', type: 'number', required: true },
        { name: 'description', type: 'text', required: true },
        { name: 'billable', type: 'bool' },
        { name: 'approved', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(ticketTimelogs)

    // 8. Subtarefas e Checklists (ticket_tasks)
    const ticketTasks = new Collection({
      name: 'ticket_tasks',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'ticket_id',
          type: 'relation',
          collectionId: tickets.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'title', type: 'text', required: true },
        { name: 'done', type: 'bool' },
        { name: 'assigned_to', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'due_date', type: 'date' },
        { name: 'order', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(ticketTasks)

    // 9. Base de Conhecimento (knowledge_articles)
    const knowledgeArticles = new Collection({
      name: 'knowledge_articles',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'summary', type: 'text' },
        { name: 'content', type: 'text', required: true },
        { name: 'category', type: 'text' },
        { name: 'tags', type: 'json' },
        { name: 'source_ticket_id', type: 'relation', collectionId: tickets.id, maxSelect: 1 },
        { name: 'author_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'views', type: 'number' },
        { name: 'helpful_count', type: 'number' },
        { name: 'is_public', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(knowledgeArticles)

    // 10. Notificações internas (system_notifications)
    const systemNotifications = new Collection({
      name: 'system_notifications',
      type: 'base',
      listRule: "@request.auth.id != '' && user_id = @request.auth.id",
      viewRule: "@request.auth.id != '' && user_id = @request.auth.id",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user_id = @request.auth.id",
      fields: [
        {
          name: 'user_id',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          required: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true },
        { name: 'message', type: 'text', required: true },
        { name: 'ticket_id', type: 'relation', collectionId: tickets.id, maxSelect: 1 },
        { name: 'read', type: 'bool' },
        { name: 'link', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(systemNotifications)

    // 11. Arquivos Anexos (ticket_attachments)
    const ticketAttachments = new Collection({
      name: 'ticket_attachments',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'ticket_id',
          type: 'relation',
          collectionId: tickets.id,
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'file', type: 'file', maxSelect: 1, maxSize: 20971520 }, // 20MB
        { name: 'file_name', type: 'text', required: true },
        { name: 'file_size', type: 'number' },
        { name: 'content_type', type: 'text' },
        { name: 'uploader_id', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(ticketAttachments)
  },
  (app) => {
    const toDelete = [
      'ticket_attachments',
      'system_notifications',
      'knowledge_articles',
      'ticket_tasks',
      'ticket_timelogs',
      'ticket_messages',
      'ticket_history',
      'tickets',
      'sla_policies',
      'ticket_categories',
      'teams',
    ]
    for (const name of toDelete) {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.delete(col)
      } catch (_) {}
    }
  },
)
