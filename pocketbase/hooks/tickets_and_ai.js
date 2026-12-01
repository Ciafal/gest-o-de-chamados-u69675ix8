/// <reference path="../pb_data/types.d.ts" />

// 1. Auto-generate sequential ticket code if not passed
onRecordCreate((e) => {
  const record = e.record
  if (!record.getString('code')) {
    // Find highest sequential_number
    let nextSeq = 1
    try {
      const highest = $app.findRecordsByFilter('tickets', '1=1', '-sequential_number', 1, 0)
      if (highest && highest.length > 0) {
        nextSeq = (highest[0].getInt('sequential_number') || 0) + 1
      }
    } catch (_) {
      nextSeq = 1
    }
    const pad = String(nextSeq).padStart(4, '0')
    record.set('code', `CIAF-${pad}`)
    record.set('sequential_number', nextSeq)
  }
}, 'tickets')

// 2. Chat / Ask Support Agent Endpoint using native Skip Cloud Agent
routerAdd(
  'POST',
  '/backend/v1/ask',
  (e) => {
    try {
      const body = e.requestInfo().body || {}
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('Autenticação necessária')
      if (!body.message || !body.message.trim()) return e.badRequestError('Mensagem obrigatória')

      const result = $ai.agent('hub-chamados-ia').chat({
        user_id: userId,
        conversation_id: body.conversation_id || null,
        message: body.message,
      })

      return e.json(200, {
        conversation_id: result.conversation_id,
        content: result.content,
        citations: result.citations,
        message_id: result.message_id,
        iterations: result.iterations,
      })
    } catch (err) {
      if (err instanceof SkipAiConfigError)
        return e.json(503, { error: 'IA temporariamente indisponível' })
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, {
          error: status >= 500 ? 'Falha no processamento do agente' : err.message,
        })
      }
      if (err instanceof SkipAiError) {
        const status = err.status || 502
        return e.json(status, {
          error: status >= 500 ? 'IA temporariamente indisponível' : err.message,
        })
      }
      return e.json(500, { error: String(err?.message || err) })
    }
  },
  $apis.requireAuth(),
)

// 3. Streaming Chat endpoint for real-time natural language answers
routerAdd(
  'POST',
  '/backend/v1/ask-stream',
  (e) => {
    try {
      const body = e.requestInfo().body || {}
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('Autenticação necessária')
      if (!body.message || !body.message.trim()) return e.badRequestError('Mensagem obrigatória')

      const conv = $ai.agent('hub-chamados-ia').getOrCreateConversation({
        user_id: userId,
        id: body.conversation_id || null,
      })

      const iter = $ai.agent('hub-chamados-ia').chat({
        user_id: userId,
        conversation_id: conv.id,
        message: body.message,
        stream: true,
      })

      e.response.header().set('Content-Type', 'text/event-stream')
      e.response.header().set('Cache-Control', 'no-cache')
      e.response.header().set('X-Conversation-Id', conv.id)
      $response.stream(e, iter)
    } catch (err) {
      if (err instanceof SkipAiConfigError)
        return e.json(503, { error: 'IA temporariamente indisponível' })
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, { error: status >= 500 ? 'Falha no agente' : err.message })
      }
      return e.json(500, { error: String(err?.message || err) })
    }
  },
  $apis.requireAuth(),
)

// 4. List user conversations with the agent
routerAdd(
  'GET',
  '/backend/v1/ai/conversations',
  (e) => {
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    const limit = parseInt(e.requestInfo().query?.limit || '20', 10) || 20
    return e.json(200, $ai.agent('hub-chamados-ia').listConversations({ user_id: userId, limit }))
  },
  $apis.requireAuth(),
)

// 5. List messages of a specific agent conversation
routerAdd(
  'GET',
  '/backend/v1/ai/conversations/{conversationId}/messages',
  (e) => {
    try {
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('Autenticação necessária')
      return e.json(
        200,
        $ai.agent('hub-chamados-ia').listMessages({
          conversation_id: e.request.pathValue('conversationId'),
          user_id: userId,
        }),
      )
    } catch (err) {
      if (err instanceof SkipAiAgentsError) {
        const status = err.status || 500
        return e.json(status, { error: status >= 500 ? 'Conversa não encontrada' : err.message })
      }
      return e.json(500, { error: String(err?.message || err) })
    }
  },
  $apis.requireAuth(),
)
