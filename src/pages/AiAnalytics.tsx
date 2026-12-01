import React, { useState, useEffect, useRef } from 'react'
import {
  Sparkles,
  Send,
  Bot,
  User,
  AlertTriangle,
  Clock,
  Users,
  CheckCircle2,
  TrendingDown,
  RefreshCw,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'

import pb from '@/lib/pocketbase/client'
import { streamAgentChat, type DisplayMessage } from '@/lib/skipAi'
import { useAuth } from '@/context/AuthContext'

export default function AiAnalytics() {
  const { user } = useAuth()

  const [messages, setMessages] = useState<DisplayMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Olá, ${user?.name || 'Gestor'}! Sou o **Agente de Inteligência do HUB Ciafal**, treinado nas coleções reais de chamados, equipes, apontamento de horas e SLAs.

Você pode me perguntar livremente em linguagem natural:
- *"Quais chamados estão atrasados ou com risco de estourar o SLA hoje?"*
- *"Quais colaboradores estão com maior sobrecarga de chamados em aberto?"*
- *"Onde estão os principais gargalos do nosso fluxo de atendimento?"*
- *"Qual o resumo dos atendimentos da equipe de TI vs Manutenção?"*

Como posso apoiar a sua gestão agora?`,
      created: new Date().toISOString(),
    },
  ])

  const [inputMessage, setInputMessage] = useState('')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [activeAssistantStream, setActiveAssistantStream] = useState('')

  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, activeAssistantStream])

  const quickPrompts = [
    'Quais chamados estão atrasados no momento?',
    'Quem são os colaboradores mais sobrecarregados?',
    'Quais chamados críticos exigem atenção imediata?',
    'Qual o tempo médio de atendimento e satisfação dos usuários?',
  ]

  const handleSend = async (messageToSend?: string) => {
    const text = (messageToSend || inputMessage).trim()
    if (!text || isStreaming) return

    const userMsg: DisplayMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: text,
      created: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMsg])
    setInputMessage('')
    setIsStreaming(true)
    setActiveAssistantStream('')

    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      const response = await fetch(`${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/ask-stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: pb.authStore.token,
        },
        body: JSON.stringify({
          message: text,
          conversation_id: conversationId,
        }),
        signal: controller.signal,
      })

      const result = await streamAgentChat(response, {
        onChunk: (_delta, accumulated) => {
          setActiveAssistantStream(accumulated)
        },
        signal: controller.signal,
      })

      const newConvId = response.headers.get('X-Conversation-Id') ?? result.conversation_id
      if (newConvId) setConversationId(newConvId)

      setMessages((prev) => [
        ...prev,
        {
          id: result.message_id || `asst-${Date.now()}`,
          role: 'assistant',
          content: result.content,
          citations: result.citations,
          created: new Date().toISOString(),
        },
      ])
      setActiveAssistantStream('')
    } catch (err: any) {
      if (err?.name === 'AbortError') return
      console.error('Falha no chat do Agente IA:', err)

      // Fallback: if streaming fails or gateway isn't connected, call sync ask
      try {
        const syncRes = await fetch(`${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/ask`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: pb.authStore.token,
          },
          body: JSON.stringify({
            message: text,
            conversation_id: conversationId,
          }),
        })
        const syncData = await syncRes.json()
        if (syncRes.ok && syncData.content) {
          setMessages((prev) => [
            ...prev,
            {
              id: syncData.message_id || `asst-${Date.now()}`,
              role: 'assistant',
              content: syncData.content,
              citations: syncData.citations,
              created: new Date().toISOString(),
            },
          ])
          if (syncData.conversation_id) setConversationId(syncData.conversation_id)
        } else {
          toast.error(syncData.error || 'Falha na resposta do Agente IA')
        }
      } catch (syncErr) {
        toast.error('Erro de conexão com o agente IA')
      }
    } finally {
      setIsStreaming(false)
      setActiveAssistantStream('')
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-purple-600" />
              Análise Inteligente – Agente IA Ciafal
            </h1>
            <Badge
              variant="outline"
              className="border-purple-300 text-purple-700 bg-purple-50 dark:bg-purple-950/40"
            >
              Skip Cloud Native Agent
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Consultas em linguagem natural com ferramentas nativas sobre chamados, atrasos, gargalos
            e sobrecarga
          </p>
        </div>

        {conversationId && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setConversationId(null)
              setMessages((prev) => [prev[0]])
              toast.info('Nova conversa iniciada')
            }}
            className="text-xs flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Nova Análise
          </Button>
        )}
      </div>

      {/* Suggested Quick Prompts (Acceptance 5: chamados atrasados e colaboradores sobrecarregados) */}
      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((q, idx) => (
          <Button
            key={idx}
            variant="outline"
            size="sm"
            onClick={() => handleSend(q)}
            disabled={isStreaming}
            className="text-xs h-8 bg-card hover:bg-purple-50 hover:border-purple-300 dark:hover:bg-purple-950/30 transition text-slate-700 dark:text-slate-300"
          >
            <Sparkles className="h-3.5 w-3.5 text-purple-600 mr-1.5" />
            {q}
          </Button>
        ))}
      </div>

      {/* Chat Conversation Card */}
      <Card className="flex flex-col h-[650px] shadow-sm border-slate-200 dark:border-slate-800">
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => {
            const isUser = m.role === 'user'

            return (
              <div
                key={m.id}
                className={`flex gap-3 text-sm leading-relaxed ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`p-4 rounded-xl max-w-[85%] whitespace-pre-wrap ${
                    isUser
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-slate-100 dark:bg-slate-900 border text-slate-900 dark:text-slate-100 rounded-tl-none font-normal'
                  }`}
                >
                  {m.content}
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-slate-300 dark:bg-slate-700 flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                    <User className="h-4 w-4 text-slate-700 dark:text-slate-200" />
                  </div>
                )}
              </div>
            )
          })}

          {/* Active streaming message */}
          {isStreaming && (
            <div className="flex gap-3 text-sm leading-relaxed justify-start">
              <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                <Bot className="h-4 w-4" />
              </div>
              <div className="p-4 rounded-xl max-w-[85%] bg-slate-100 dark:bg-slate-900 border text-slate-900 dark:text-slate-100 rounded-tl-none">
                {activeAssistantStream ? (
                  <div className="whitespace-pre-wrap">{activeAssistantStream}</div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                    <span>O Agente IA está consultando o banco de dados da Ciafal...</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </CardContent>

        {/* Chat Input Bar */}
        <div className="p-3 border-t bg-slate-50/70 dark:bg-slate-900/40">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSend()
            }}
            className="flex gap-2"
          >
            <Textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              placeholder="Digite sua dúvida ou comando (Ex: Analise os chamados com status em atendimento há mais de 48h)..."
              disabled={isStreaming}
              rows={2}
              className="text-xs resize-none"
            />
            <Button
              type="submit"
              disabled={isStreaming || !inputMessage.trim()}
              className="bg-purple-600 hover:bg-purple-700 text-white px-5 self-end h-10"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <div className="text-[10px] text-muted-foreground mt-1.5 flex items-center justify-between">
            <span>Pressione Enter para enviar, Shift+Enter para nova linha</span>
            <span>Agente com acesso auditado às tabelas de chamados e apontamentos</span>
          </div>
        </div>
      </Card>
    </div>
  )
}
