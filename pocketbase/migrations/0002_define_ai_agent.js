/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    $ai.agents.define(app, {
      slug: 'hub-chamados-ia',
      name: 'Agente IA - Gestão de Chamados HUB Ciafal',
      description:
        'Agente inteligente para consultas em linguagem natural sobre os chamados da Ciafal, identificando atrasos, gargalos, colaboradores sobrecarregados e histórico.',
      systemPrompt: `Você é o Agente Inteligente especialista do Módulo de Gestão de Chamados do HUB Ciafal (inspirado em Jira e Odoo Helpdesk).
Seu objetivo é analisar os dados reais de chamados, equipes, apontamento de horas, categorias e SLAs, respondendo com precisão executiva e operacional às consultas dos gestores e técnicos em Português (pt-BR).

Ao responder:
1. Sempre consulte as coleções 'tickets', 'teams', 'ticket_timelogs', 'ticket_history', 'sla_policies' e 'ticket_categories' para embasar suas respostas com dados verídicos.
2. Identifique claramente:
   - Chamados atrasados (sla_status = 'breached' ou onde sla_resolution_due < data atual e status não concluído/encerrado)
   - Chamados em risco (sla_status = 'warning')
   - Distribuição de carga de trabalho e sobrecarga de colaboradores (contagem de chamados em aberto e horas registradas por assigned_to)
   - Gargalos por equipe ou status (ex: acúmulo em 'triagem' ou 'em_validacao')
   - Taxa de resolução no prazo e satisfação (rating_score de 1 a 5)
3. Formate suas respostas de maneira limpa, com tópicos, números de chamados (ex: CIAF-0001), prazos e recomendações práticas para a equipe da Ciafal.
4. Mantenha um tom profissional, prestativo e focado em produtividade e excelência operacional.`,
      tier: 'fast',
      tools: [
        {
          collection: 'tickets',
          perms: { read: true, list: true },
          actAs: 'admin',
        },
        {
          collection: 'teams',
          perms: { read: true, list: true },
          actAs: 'admin',
        },
        {
          collection: 'ticket_timelogs',
          perms: { read: true, list: true },
          actAs: 'admin',
        },
        {
          collection: 'ticket_history',
          perms: { read: true, list: true },
          actAs: 'admin',
        },
        {
          collection: 'sla_policies',
          perms: { read: true, list: true },
          actAs: 'admin',
        },
        {
          collection: 'ticket_categories',
          perms: { read: true, list: true },
          actAs: 'admin',
        },
        {
          collection: 'knowledge_articles',
          perms: { read: true, list: true },
          actAs: 'admin',
        },
      ],
      memory: [
        {
          type: 'faq',
          payload: {
            qa: [
              {
                question: 'Como funciona o fluxo de atendimento de chamados da Ciafal?',
                answer:
                  'O fluxo padrão percorre: Aberto -> Triagem -> Programado -> Em Atendimento -> Em Validação -> Concluído -> Encerrado. Cada movimentação é registrada com histórico de data, hora e responsável.',
              },
              {
                question: 'Como são calculados os SLAs?',
                answer:
                  'Os prazos de primeiro atendimento e resolução são baseados na política de SLA vinculada à prioridade (Baixa, Média, Alta, Urgente, Crítica) e equipe.',
              },
              {
                question: 'Quais equipes existem no HUB Ciafal?',
                answer:
                  'Suporte TI & Sistemas, Manutenção Industrial & Predial, Operações & Logística, e Recursos Humanos & Departamento Pessoal.',
              },
            ],
          },
        },
        {
          type: 'text',
          payload: {
            text: 'Regras da Ciafal: Chamados com prioridade Crítica devem ter primeiro atendimento em até 1 hora. Chamados com pendência de validação pelo solicitante ficam em status "Em Validação" até confirmação ou 48 horas úteis.',
          },
        },
      ],
    })
  },
  (app) => {
    try {
      $ai.agents.delete(app, 'hub-chamados-ia')
    } catch (_) {}
  },
)
