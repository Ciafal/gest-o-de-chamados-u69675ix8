migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
    const teamsCol = app.findCollectionByNameOrId('teams')
    const categoriesCol = app.findCollectionByNameOrId('ticket_categories')
    const slaCol = app.findCollectionByNameOrId('sla_policies')
    const ticketsCol = app.findCollectionByNameOrId('tickets')
    const historyCol = app.findCollectionByNameOrId('ticket_history')
    const kbCol = app.findCollectionByNameOrId('knowledge_articles')

    // 1. Seed or get admin user
    let adminUser
    try {
      adminUser = app.findAuthRecordByEmail('_pb_users_auth_', 'ciafal@ciafal.com.br')
    } catch (_) {
      adminUser = new Record(usersCol)
      adminUser.setEmail('ciafal@ciafal.com.br')
      adminUser.setPassword('Skip@Pass')
      adminUser.setVerified(true)
      adminUser.set('name', 'Administrador Ciafal')
      adminUser.set('role', 'admin')
      adminUser.set('department', 'Tecnologia da Informação')
      adminUser.set('phone', '(11) 98765-4321')
      app.save(adminUser)
    }

    // Seed sample team coordinator / technician
    let techUser
    try {
      techUser = app.findAuthRecordByEmail('_pb_users_auth_', 'carlos.silva@ciafal.com.br')
    } catch (_) {
      techUser = new Record(usersCol)
      techUser.setEmail('carlos.silva@ciafal.com.br')
      techUser.setPassword('Skip@Pass')
      techUser.setVerified(true)
      techUser.set('name', 'Carlos Silva')
      techUser.set('role', 'technician')
      techUser.set('department', 'Suporte Técnico')
      techUser.set('phone', '(11) 97123-4567')
      app.save(techUser)
    }

    let requesterUser
    try {
      requesterUser = app.findAuthRecordByEmail('_pb_users_auth_', 'mariana.costa@ciafal.com.br')
    } catch (_) {
      requesterUser = new Record(usersCol)
      requesterUser.setEmail('mariana.costa@ciafal.com.br')
      requesterUser.setPassword('Skip@Pass')
      requesterUser.setVerified(true)
      requesterUser.set('name', 'Mariana Costa')
      requesterUser.set('role', 'requester')
      requesterUser.set('department', 'Controladoria')
      requesterUser.set('phone', '(11) 98222-3344')
      app.save(requesterUser)
    }

    // 2. Seed Teams
    let teamTi
    try {
      teamTi = app.findFirstRecordByData('teams', 'name', 'Suporte TI & Sistemas')
    } catch (_) {
      teamTi = new Record(teamsCol)
      teamTi.set('name', 'Suporte TI & Sistemas')
      teamTi.set('code', 'TI')
      teamTi.set(
        'description',
        'Atendimento de chamados de hardware, redes, ERP, sistemas e infraestrutura.',
      )
      teamTi.set('leader_id', adminUser.id)
      teamTi.set('members', [adminUser.id, techUser.id])
      teamTi.set('active', true)
      teamTi.set('working_hours', '08:00 às 18:00 (Seg a Sex)')
      teamTi.set('auto_assign_rule', 'least_busy')
      app.save(teamTi)
    }

    let teamManutencao
    try {
      teamManutencao = app.findFirstRecordByData('teams', 'name', 'Manutenção Industrial & Predial')
    } catch (_) {
      teamManutencao = new Record(teamsCol)
      teamManutencao.set('name', 'Manutenção Industrial & Predial')
      teamManutencao.set('code', 'MANUT')
      teamManutencao.set(
        'description',
        'Manutenção mecânica, elétrica, ar-condicionado e civil da fábrica.',
      )
      teamManutencao.set('leader_id', techUser.id)
      teamManutencao.set('members', [techUser.id])
      teamManutencao.set('active', true)
      teamManutencao.set('working_hours', '07:00 às 17:00 (Seg a Sex)')
      teamManutencao.set('auto_assign_rule', 'round_robin')
      app.save(teamManutencao)
    }

    let teamRh
    try {
      teamRh = app.findFirstRecordByData('teams', 'name', 'Gente & Gestão (RH)')
    } catch (_) {
      teamRh = new Record(teamsCol)
      teamRh.set('name', 'Gente & Gestão (RH)')
      teamRh.set('code', 'RH')
      teamRh.set('description', 'Benefícios, ponto, admissão, folha e solicitações internas.')
      teamRh.set('leader_id', adminUser.id)
      teamRh.set('members', [adminUser.id])
      teamRh.set('active', true)
      teamRh.set('working_hours', '08:00 às 17:00 (Seg a Sex)')
      teamRh.set('auto_assign_rule', 'manual')
      app.save(teamRh)
    }

    // 3. Seed SLAs
    const slas = [
      { name: 'SLA Crítico (P1)', priority: 'critical', resp: 1, res: 4, warn: 75 },
      { name: 'SLA Urgente (P2)', priority: 'urgent', resp: 2, res: 8, warn: 80 },
      { name: 'SLA Alto (P3)', priority: 'high', resp: 4, res: 24, warn: 80 },
      { name: 'SLA Médio (P4)', priority: 'medium', resp: 8, res: 48, warn: 80 },
      { name: 'SLA Baixo (P5)', priority: 'low', resp: 24, res: 72, warn: 80 },
    ]

    const createdSlaMap = {}
    for (const s of slas) {
      try {
        const existing = app.findFirstRecordByData('sla_policies', 'name', s.name)
        createdSlaMap[s.priority] = existing.id
      } catch (_) {
        const rec = new Record(slaCol)
        rec.set('name', s.name)
        rec.set('priority', s.priority)
        rec.set('first_response_limit_hours', s.resp)
        rec.set('start_limit_hours', s.resp * 2)
        rec.set('resolution_limit_hours', s.res)
        rec.set('validation_limit_hours', 24)
        rec.set('business_hours_only', true)
        rec.set('escalation_warning_percent', s.warn)
        rec.set('active', true)
        app.save(rec)
        createdSlaMap[s.priority] = rec.id
      }
    }

    // 4. Seed Categories
    let catSistemas
    try {
      catSistemas = app.findFirstRecordByData(
        'ticket_categories',
        'name',
        'Sistemas Corporativos & ERP',
      )
    } catch (_) {
      catSistemas = new Record(categoriesCol)
      catSistemas.set('name', 'Sistemas Corporativos & ERP')
      catSistemas.set(
        'description',
        'Erros, acessos, notas fiscais e relatórios no sistema ERP Ciafal.',
      )
      catSistemas.set('team_id', teamTi.id)
      catSistemas.set(
        'subcategories',
        JSON.stringify([
          'Emissão de NF-e',
          'Fechamento Contábil',
          'Cadastro de Produtos',
          'Lentidão no Banco',
        ]),
      )
      catSistemas.set('default_priority', 'high')
      catSistemas.set('sla_first_response_hours', 4)
      catSistemas.set('sla_resolution_hours', 24)
      catSistemas.set(
        'checklist_template',
        JSON.stringify([
          'Identificar mensagem de erro exata e print de tela',
          'Verificar permissões no cadastro do usuário',
          'Testar em ambiente de homologação',
          'Confirmar validação com o solicitante',
        ]),
      )
      catSistemas.set('active', true)
      app.save(catSistemas)
    }

    let catHardware
    try {
      catHardware = app.findFirstRecordByData(
        'ticket_categories',
        'name',
        'Hardware & Equipamentos',
      )
    } catch (_) {
      catHardware = new Record(categoriesCol)
      catHardware.set('name', 'Hardware & Equipamentos')
      catHardware.set('description', 'Notebooks, impressoras de etiquetas, coletores e monitores.')
      catHardware.set('team_id', teamTi.id)
      catHardware.set(
        'subcategories',
        JSON.stringify([
          'Impressora Zebra travada',
          'Notebook não liga',
          'Troca de periféricos',
          'Coletor de dados',
        ]),
      )
      catHardware.set('default_priority', 'medium')
      catHardware.set('sla_first_response_hours', 8)
      catHardware.set('sla_resolution_hours', 48)
      catHardware.set(
        'checklist_template',
        JSON.stringify([
          'Checar cabos de energia e rede',
          'Verificar fila de spooler e driver',
          'Trocar suprimento/etiqueta',
        ]),
      )
      catHardware.set('active', true)
      app.save(catHardware)
    }

    let catPredial
    try {
      catPredial = app.findFirstRecordByData(
        'ticket_categories',
        'name',
        'Manutenção Predial & Fábrica',
      )
    } catch (_) {
      catPredial = new Record(categoriesCol)
      catPredial.set('name', 'Manutenção Predial & Fábrica')
      catPredial.set(
        'description',
        'Infraestrutura da fábrica, pontes rolantes, compressores e elétrica.',
      )
      catPredial.set('team_id', teamManutencao.id)
      catPredial.set(
        'subcategories',
        JSON.stringify([
          'Elétrica Industrial',
          'Pneumática',
          'Civil / Hidráulica',
          'Ar-condicionado Sala de Controle',
        ]),
      )
      catPredial.set('default_priority', 'urgent')
      catPredial.set('sla_first_response_hours', 2)
      catPredial.set('sla_resolution_hours', 8)
      catPredial.set(
        'checklist_template',
        JSON.stringify([
          'Bloqueio e etiquetagem de segurança (LOTO)',
          'Inspeção visual preliminar',
          'Troca do componente defeituoso',
          'Teste operacional assistido',
        ]),
      )
      catPredial.set('active', true)
      app.save(catPredial)
    }

    // 5. Seed Initial Tickets for Immediate Rich Preview
    const now = new Date()
    const pastDay = new Date(now.getTime() - 24 * 3600 * 1000)
    const twoDaysAgo = new Date(now.getTime() - 48 * 3600 * 1000)
    const futureDay = new Date(now.getTime() + 24 * 3600 * 1000)
    const overdueDay = new Date(now.getTime() - 4 * 3600 * 1000)

    const sampleTickets = [
      {
        code: 'CIAF-0001',
        seq: 1,
        title: 'Erro de validação SEFAZ na emissão de NF-e na Expedição',
        description:
          'Ao faturar a carga do caminhão 14, o sistema trava com erro Rejeição 539: Duplicidade de NF-e. Expedição parada aguardando liberação.',
        company: 'Ciafal Matriz',
        unit: 'Unidade Industrial 01',
        department: 'Expedição / Faturamento',
        status: 'em_atendimento',
        priority: 'critical',
        categoryId: catSistemas.id,
        subcategory: 'Emissão de NF-e',
        teamId: teamTi.id,
        assignedTo: techUser.id,
        requesterId: requesterUser.id,
        requesterName: 'Mariana Costa',
        requesterEmail: 'mariana.costa@ciafal.com.br',
        impact: 'high',
        urgency: 'high',
        slaId: createdSlaMap['critical'],
        slaRespDue: pastDay.toISOString(),
        slaResDue: overdueDay.toISOString(), // Breached! For IA and SLA card tests
        slaStatus: 'breached',
        estimatedHours: 4,
        spentHours: 3.5,
        scheduledDate: now.toISOString().slice(0, 10),
      },
      {
        code: 'CIAF-0002',
        seq: 2,
        title: 'Impressora de etiquetas de bobinas da linha 2 travada',
        description:
          'A impressora Zebra ZT411 do galpão de laminação está piscando luz vermelha e não puxa o rolo térmico.',
        company: 'Ciafal Matriz',
        unit: 'Linha de Laminação',
        department: 'Produção',
        status: 'programado',
        priority: 'high',
        categoryId: catHardware.id,
        subcategory: 'Impressora Zebra travada',
        teamId: teamTi.id,
        assignedTo: techUser.id,
        requesterId: adminUser.id,
        requesterName: 'Carlos Silva (Operação)',
        requesterEmail: 'carlos.silva@ciafal.com.br',
        impact: 'medium',
        urgency: 'high',
        slaId: createdSlaMap['high'],
        slaRespDue: now.toISOString(),
        slaResDue: futureDay.toISOString(),
        slaStatus: 'warning',
        estimatedHours: 2,
        spentHours: 0.5,
        scheduledDate: futureDay.toISOString().slice(0, 10),
      },
      {
        code: 'CIAF-0003',
        seq: 3,
        title: 'Manutenção preventiva da ponte rolante 04 do estoque',
        description:
          'Revisão periódica dos cabos de aço e freios eletromagnéticos conforme plano semestral.',
        company: 'Ciafal Matriz',
        unit: 'Estoque Central',
        department: 'Logística',
        status: 'triagem',
        priority: 'medium',
        categoryId: catPredial.id,
        subcategory: 'Elétrica Industrial',
        teamId: teamManutencao.id,
        assignedTo: null,
        requesterId: requesterUser.id,
        requesterName: 'Mariana Costa',
        requesterEmail: 'mariana.costa@ciafal.com.br',
        impact: 'medium',
        urgency: 'medium',
        slaId: createdSlaMap['medium'],
        slaRespDue: futureDay.toISOString(),
        slaResDue: new Date(now.getTime() + 48 * 3600 * 1000).toISOString(),
        slaStatus: 'normal',
        estimatedHours: 6,
        spentHours: 0,
        scheduledDate: new Date(now.getTime() + 48 * 3600 * 1000).toISOString().slice(0, 10),
      },
      {
        code: 'CIAF-0004',
        seq: 4,
        title: 'Novo chamado aguardando classificação: Atualização de perfil fiscal',
        description:
          'Solicito liberação da rotina de conferência de CFOP para a nova filial de Curitiba.',
        company: 'Ciafal Filial PR',
        unit: 'Administrativo',
        department: 'Fiscal',
        status: 'aberto',
        priority: 'low',
        categoryId: catSistemas.id,
        subcategory: 'Fechamento Contábil',
        teamId: teamTi.id,
        assignedTo: null,
        requesterId: requesterUser.id,
        requesterName: 'Mariana Costa',
        requesterEmail: 'mariana.costa@ciafal.com.br',
        impact: 'low',
        urgency: 'low',
        slaId: createdSlaMap['low'],
        slaRespDue: futureDay.toISOString(),
        slaResDue: new Date(now.getTime() + 72 * 3600 * 1000).toISOString(),
        slaStatus: 'normal',
        estimatedHours: 1,
        spentHours: 0,
      },
      {
        code: 'CIAF-0005',
        seq: 5,
        title: 'Troca de filtro de óleo no compressor Schulz do setor 3',
        description:
          'Serviço realizado com sucesso. Aguardando conferência do solicitante para fechamento.',
        company: 'Ciafal Matriz',
        unit: 'Setor 3 Usinagem',
        department: 'Manutenção',
        status: 'em_validacao',
        priority: 'high',
        categoryId: catPredial.id,
        subcategory: 'Pneumática',
        teamId: teamManutencao.id,
        assignedTo: techUser.id,
        requesterId: adminUser.id,
        requesterName: 'Administrador Ciafal',
        requesterEmail: 'ciafal@ciafal.com.br',
        impact: 'medium',
        urgency: 'high',
        slaId: createdSlaMap['high'],
        slaRespDue: twoDaysAgo.toISOString(),
        slaResDue: pastDay.toISOString(),
        slaStatus: 'normal',
        estimatedHours: 3,
        spentHours: 3,
        resolutionNotes:
          'Filtro e óleo trocados conforme especificação do fabricante. Nível e pressão normalizados em 8,5 bar.',
      },
      {
        code: 'CIAF-0006',
        seq: 6,
        title: 'Configuração de VPN e e-mail para nova analista de suprimentos',
        description: 'Atendimento concluído e testado. Avaliação do solicitante 5 estrelas.',
        company: 'Ciafal Matriz',
        unit: 'Escritório Central',
        department: 'Suprimentos',
        status: 'concluido',
        priority: 'medium',
        categoryId: catSistemas.id,
        subcategory: 'Acessos e Segurança',
        teamId: teamTi.id,
        assignedTo: adminUser.id,
        requesterId: requesterUser.id,
        requesterName: 'Mariana Costa',
        requesterEmail: 'mariana.costa@ciafal.com.br',
        impact: 'low',
        urgency: 'medium',
        slaId: createdSlaMap['medium'],
        slaRespDue: twoDaysAgo.toISOString(),
        slaResDue: pastDay.toISOString(),
        slaStatus: 'normal',
        estimatedHours: 2,
        spentHours: 1.5,
        resolutionNotes: 'Acesso liberado no FortiClient VPN e e-mail configurado no cliente web.',
        ratingScore: 5,
        ratingComment: 'Excelente atendimento, rápido e muito prestativo!',
      },
    ]

    for (const st of sampleTickets) {
      try {
        app.findFirstRecordByData('tickets', 'code', st.code)
      } catch (_) {
        const rec = new Record(ticketsCol)
        rec.set('code', st.code)
        rec.set('sequential_number', st.seq)
        rec.set('title', st.title)
        rec.set('description', st.description)
        rec.set('company', st.company)
        rec.set('unit', st.unit)
        rec.set('department', st.department)
        rec.set('status', st.status)
        rec.set('priority', st.priority)
        rec.set('category_id', st.categoryId)
        rec.set('subcategory', st.subcategory)
        rec.set('team_id', st.teamId)
        if (st.assignedTo) rec.set('assigned_to', st.assignedTo)
        rec.set('requester_id', st.requesterId)
        rec.set('requester_name', st.requesterName)
        rec.set('requester_email', st.requesterEmail)
        rec.set('impact', st.impact)
        rec.set('urgency', st.urgency)
        if (st.slaId) rec.set('sla_policy_id', st.slaId)
        if (st.slaRespDue) rec.set('sla_first_response_due', st.slaRespDue)
        if (st.slaResDue) rec.set('sla_resolution_due', st.slaResDue)
        rec.set('sla_status', st.slaStatus)
        rec.set('estimated_hours', st.estimatedHours || 0)
        rec.set('spent_hours', st.spentHours || 0)
        if (st.scheduledDate) rec.set('scheduled_date', st.scheduledDate)
        if (st.resolutionNotes) rec.set('resolution_notes', st.resolutionNotes)
        if (st.ratingScore) rec.set('rating_score', st.ratingScore)
        if (st.ratingComment) rec.set('rating_comment', st.ratingComment)
        app.save(rec)

        // Audit history
        const hist = new Record(historyCol)
        hist.set('ticket_id', rec.id)
        hist.set('user_id', st.requesterId)
        hist.set('user_name', st.requesterName)
        hist.set('action', 'abertura_chamado')
        hist.set('previous_status', '')
        hist.set('new_status', st.status)
        hist.set('notes', 'Chamado aberto via portal HUB Ciafal')
        app.save(hist)
      }
    }

    // 6. Seed Knowledge Articles
    const articles = [
      {
        title: 'Como destravar a impressora térmica Zebra ZT411',
        summary:
          'Procedimento passo a passo para limpeza de sensor de etiqueta e troca de rolo térmico na expedição.',
        category: 'Hardware & Equipamentos',
        tags: JSON.stringify(['impressora', 'zebra', 'etiquetas', 'expedicao']),
        content: `### Procedimento de Limpeza e Calibração Zebra ZT411

1. Abra a tampa lateral levantando a trava verde.
2. Remova o rolo de etiquetas e verifique se há acúmulo de poeira nos sensores infravermelhos.
3. Passe um algodão com álcool isopropílico na cabeça térmica.
4. Recarregue o rolo alinhando as guias amarelas sem forçar.
5. Feche a tampa e mantenha pressionado o botão PAUSE + CANCEL por 3 segundos para autocalibração.
6. A luz deve ficar verde contínua.`,
        views: 45,
        helpful: 12,
      },
      {
        title: 'Solução para Rejeição SEFAZ 539: Duplicidade de NF-e',
        summary:
          'Passos fiscais para sincronizar numeração pendente no ERP sem duplicar faturamento.',
        category: 'Sistemas Corporativos & ERP',
        tags: JSON.stringify(['fiscal', 'nfe', 'sefaz', 'erp', 'duplicidade']),
        content: `### Resolução de Rejeição 539 no ERP Ciafal

1. Acesse o menu **Fiscal > Monitor de Documentos Eletrônicos**.
2. Filtre pela chave da nota que apresentou a rejeição.
3. Clique em **Consultar Status na SEFAZ**. Se o status na SEFAZ constar como "Autorizada", use a função **Importar Protocolo de Autorização**.
4. Se na SEFAZ constar como inexistente, altere o número da fatura no botão **Inutilizar / Avançar Numeração** e retransmita a carga.`,
        views: 89,
        helpful: 34,
      },
      {
        title: 'Norma de Segurança LOTO para Manutenção de Pontes Rolantes',
        summary:
          'Diretrizes obrigatórias de bloqueio de energia elétrica e sinalização antes de qualquer subida na viga.',
        category: 'Manutenção Predial & Fábrica',
        tags: JSON.stringify(['seguranca', 'loto', 'ponte rolante', 'nr10', 'nr12']),
        content: `### Procedimento LOTO Obrigatório

- Desligar o disjuntor principal no painel QGBT-03.
- Inserir o cadeado individual amarelo e a etiqueta com nome do técnico e ramal.
- Testar a ausência de tensão com voltímetro calibrado.
- Delimitar o solo abaixo da ponte com fita zebrada e cones de alerta.`,
        views: 120,
        helpful: 58,
      },
    ]

    for (const art of articles) {
      try {
        app.findFirstRecordByData('knowledge_articles', 'title', art.title)
      } catch (_) {
        const rec = new Record(kbCol)
        rec.set('title', art.title)
        rec.set('summary', art.summary)
        rec.set('content', art.content)
        rec.set('category', art.category)
        rec.set('tags', art.tags)
        rec.set('author_id', adminUser.id)
        rec.set('views', art.views)
        rec.set('helpful_count', art.helpful)
        rec.set('is_public', true)
        app.save(rec)
      }
    }
  },
  (app) => {
    // down migration
  },
)
