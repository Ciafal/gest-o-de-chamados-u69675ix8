migrate(
  (app) => {
    const tickets = app.findCollectionByNameOrId('tickets')
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    const categories = app.findCollectionByNameOrId('ticket_categories')
    const teams = app.findCollectionByNameOrId('teams')
    const attachments = app.findCollectionByNameOrId('ticket_attachments')

    const addField = (collection, name, field) => {
      if (!collection.fields.getByName(name)) {
        collection.fields.add(field)
      }
    }

    // Campos complementares do formulário de abertura de chamado
    addField(tickets, 'phone', new TextField({ name: 'phone' }))
    addField(tickets, 'customer', new TextField({ name: 'customer' }))
    addField(tickets, 'product', new TextField({ name: 'product' }))
    addField(tickets, 'tags', new JSONField({ name: 'tags' }))
    addField(tickets, 'additional_info', new TextField({ name: 'additional_info' }))
    addField(tickets, 'expected_start_date', new DateField({ name: 'expected_start_date' }))
    addField(tickets, 'expected_end_date', new DateField({ name: 'expected_end_date' }))
    addField(tickets, 'actual_start_date', new DateField({ name: 'actual_start_date' }))
    addField(tickets, 'actual_end_date', new DateField({ name: 'actual_end_date' }))
    addField(
      tickets,
      'completion_percent',
      new NumberField({ name: 'completion_percent', min: 0, max: 100 }),
    )
    addField(
      tickets,
      'observers',
      new RelationField({ name: 'observers', collectionId: users.id, maxSelect: 50 }),
    )
    addField(
      tickets,
      'additional_assignees',
      new RelationField({ name: 'additional_assignees', collectionId: users.id, maxSelect: 50 }),
    )
    addField(
      tickets,
      'parent_ticket_id',
      new RelationField({ name: 'parent_ticket_id', collectionId: tickets.id, maxSelect: 1 }),
    )
    addField(
      tickets,
      'related_ticket_ids',
      new RelationField({ name: 'related_ticket_ids', collectionId: tickets.id, maxSelect: 50 }),
    )
    app.save(tickets)

    // Parametrização de campos obrigatórios por categoria e por equipe
    addField(categories, 'required_fields', new JSONField({ name: 'required_fields' }))
    app.save(categories)
    addField(teams, 'required_fields', new JSONField({ name: 'required_fields' }))
    app.save(teams)

    // Anexos: limite de 200MB para aceitar vídeos e planilhas grandes
    const fileField = attachments.fields.getByName('file')
    if (fileField) {
      fileField.maxSize = 209715200
    }
    app.save(attachments)
  },
  (app) => {
    const tickets = app.findCollectionByNameOrId('tickets')
    const categories = app.findCollectionByNameOrId('ticket_categories')
    const teams = app.findCollectionByNameOrId('teams')

    const ticketFields = [
      'phone',
      'customer',
      'product',
      'tags',
      'additional_info',
      'expected_start_date',
      'expected_end_date',
      'actual_start_date',
      'actual_end_date',
      'completion_percent',
      'observers',
      'additional_assignees',
      'parent_ticket_id',
      'related_ticket_ids',
    ]
    for (const name of ticketFields) {
      try {
        tickets.fields.removeByName(name)
      } catch (_) {}
    }
    app.save(tickets)

    for (const col of [categories, teams]) {
      try {
        col.fields.removeByName('required_fields')
        app.save(col)
      } catch (_) {}
    }
  },
)
