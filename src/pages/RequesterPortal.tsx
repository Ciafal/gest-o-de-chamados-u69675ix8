import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  Clock,
  CheckCircle,
  RotateCcw,
  Star,
  MessageSquare,
  AlertCircle,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

import { ticketsService } from '@/services/ticketsService'
import { useAuth } from '@/context/AuthContext'
import type { TicketRecord } from '@/types/tickets'
import { STATUS_LABELS, PRIORITY_LABELS, SLA_STATUS_LABELS } from '@/types/tickets'

export default function RequesterPortal() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [myTickets, setMyTickets] = useState<TicketRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  // Feedback evaluation dialog state
  const [evaluatingTicket, setEvaluatingTicket] = useState<TicketRecord | null>(null)
  const [ratingScore, setRatingScore] = useState<number>(5)
  const [ratingComment, setRatingComment] = useState('')

  // Reopen ticket dialog state
  const [reopeningTicket, setReopeningTicket] = useState<TicketRecord | null>(null)
  const [reopenReason, setReopenReason] = useState('')

  const loadMyTickets = useCallback(async () => {
    setIsLoading(true)
    try {
      // If user is authenticated, query their tickets; fallback to list of tickets
      const filter = user?.id ? `requester_id = "${user.id}"` : ''
      const data = await ticketsService.list(filter, '-created')
      setMyTickets(data)
    } catch (err) {
      console.error(err)
      setHasError(true)
      setMyTickets([])
    } finally {
      setIsLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadMyTickets()
  }, [loadMyTickets])

  // Requester validates resolution and gives rating
  const handleValidateAndRate = async () => {
    if (!evaluatingTicket) return
    try {
      await ticketsService.update(evaluatingTicket.id, {
        status: 'encerrado',
        rating_score: ratingScore,
        rating_comment: ratingComment,
      })
      toast.success('Obrigado! Sua avaliação foi registrada e o chamado foi encerrado.')
      setEvaluatingTicket(null)
      setRatingComment('')
      loadMyTickets()
    } catch {
      toast.error('Erro ao enviar avaliação.')
    }
  }

  // Requester reopens ticket
  const handleReopen = async () => {
    if (!reopeningTicket || !reopenReason.trim()) {
      toast.error('Por favor informe o motivo da reabertura.')
      return
    }

    try {
      await ticketsService.updateStatus(
        reopeningTicket.id,
        'em_atendimento',
        `Chamado reaberto pelo solicitante: ${reopenReason}`,
        {
          reopened_count: (reopeningTicket.reopened_count || 0) + 1,
        },
      )
      toast.success('Chamado reaberto! A equipe técnica foi notificada.')
      setReopeningTicket(null)
      setReopenReason('')
      loadMyTickets()
    } catch {
      toast.error('Erro ao reabrir chamado.')
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Portal do Solicitante
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Acompanhe o andamento dos seus chamados, valide resoluções, reabra se necessário e
            avalie nosso atendimento
          </p>
        </div>
        <Button
          onClick={() => navigate('/abrir-chamado')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>Novo Chamado</span>
        </Button>
      </div>

      {/* Quick Summary Cards for Requester */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs uppercase font-semibold text-muted-foreground">
              Em Atendimento
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold">
              {
                myTickets.filter((t) =>
                  ['aberto', 'triagem', 'programado', 'em_atendimento'].includes(t.status),
                ).length
              }
            </div>
            <p className="text-xs text-muted-foreground mt-1">Sendo tratados pelas equipes</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500 bg-purple-50/20 dark:bg-purple-950/10">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs uppercase font-semibold text-purple-700 dark:text-purple-300">
              Aguardando Sua Validação
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
              {
                myTickets.filter((t) => t.status === 'em_validacao' || t.status === 'concluido')
                  .length
              }
            </div>
            <p className="text-xs text-muted-foreground mt-1">Ação necessária para encerramento</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardHeader className="p-4 pb-1">
            <CardTitle className="text-xs uppercase font-semibold text-emerald-700 dark:text-emerald-300">
              Finalizados & Avaliados
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {myTickets.filter((t) => t.status === 'encerrado').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Histórico completo de soluções</p>
          </CardContent>
        </Card>
      </div>

      {/* List of My Tickets */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
          Minhas Solicitações Recentes
        </h2>

        {hasError ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3" role="alert">
              <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
              <div className="text-base font-medium">Não foi possível carregar seus chamados</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Ocorreu um erro de comunicação com o servidor. Tente novamente.
              </p>
              <Button onClick={loadMyTickets} className="bg-indigo-600 text-white">
                <RotateCcw className="mr-2 h-4 w-4" />
                Tentar novamente
              </Button>
            </CardContent>
          </Card>
        ) : myTickets.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3">
              <FileText className="h-10 w-10 text-muted-foreground mx-auto" />
              <div className="text-base font-medium">Nenhum chamado aberto ainda</div>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Precisa de suporte com sistemas, manutenção predial, equipamentos ou RH? Abra um
                chamado agora.
              </p>
              <Button
                onClick={() => navigate('/abrir-chamado')}
                className="bg-indigo-600 text-white"
              >
                Abrir Primeiro Chamado
              </Button>
            </CardContent>
          </Card>
        ) : (
          myTickets.map((ticket) => {
            const prio = PRIORITY_LABELS[ticket.priority]
            const sla = SLA_STATUS_LABELS[ticket.sla_status || 'normal']
            const needsValidation =
              ticket.status === 'em_validacao' || ticket.status === 'concluido'

            return (
              <Card
                key={ticket.id}
                className={`transition hover:shadow-md ${
                  needsValidation ? 'border-purple-300 dark:border-purple-800 bg-purple-50/20' : ''
                }`}
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                        {ticket.code}
                      </span>
                      <Badge variant="outline" className={`text-xs ${sla.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${sla.dot}`} />
                        {sla.label}
                      </Badge>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${prio.color}`}>
                        {prio.label}
                      </span>
                    </div>
                    <Badge variant="secondary" className="w-fit text-xs">
                      {STATUS_LABELS[ticket.status]}
                    </Badge>
                  </div>

                  <div>
                    <h3
                      onClick={() => navigate(`/chamados/${ticket.id}`)}
                      className="text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 cursor-pointer"
                    >
                      {ticket.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                      {ticket.description}
                    </p>
                  </div>

                  {ticket.resolution_notes && (
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-xs">
                      <strong className="text-emerald-800 dark:text-emerald-300">
                        Solução Apresentada:{' '}
                      </strong>
                      <span className="text-emerald-900 dark:text-emerald-200">
                        {ticket.resolution_notes}
                      </span>
                    </div>
                  )}

                  {/* Rating display if already closed */}
                  {ticket.rating_score ? (
                    <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 p-2 rounded border border-amber-200">
                      <span>Sua avaliação:</span>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < (ticket.rating_score || 0)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                      {ticket.rating_comment && (
                        <span className="italic">"{ticket.rating_comment}"</span>
                      )}
                    </div>
                  ) : null}

                  {/* Actions for Requester */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t">
                    <span className="text-xs text-muted-foreground">
                      Aberto em {new Date(ticket.created).toLocaleDateString('pt-BR')}
                    </span>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/chamados/${ticket.id}`)}
                        className="text-xs"
                      >
                        <MessageSquare className="h-3.5 w-3.5 mr-1" />
                        Ver Conversa
                      </Button>

                      {needsValidation && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => setEvaluatingTicket(ticket)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex items-center gap-1"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                            Validar & Avaliar
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setReopeningTicket(ticket)}
                            className="text-xs flex items-center gap-1"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reabrir Chamado
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Validation & Rating Dialog */}
      <Dialog open={!!evaluatingTicket} onOpenChange={() => setEvaluatingTicket(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Validar e Avaliar Atendimento</DialogTitle>
            <DialogDescription>
              Confirme que o problema foi resolvido e dê uma nota de 1 a 5 estrelas para a equipe
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="text-center space-y-2">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Nota de Satisfação
              </span>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingScore(star)}
                    aria-label={`Avaliar ${star} de 5 estrelas`}
                    className="p-1 hover:scale-110 transition"
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= ratingScore ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="text-xs font-medium text-amber-600">
                {ratingScore === 5 && 'Excelente! Muito satisfeito.'}
                {ratingScore === 4 && 'Bom atendimento.'}
                {ratingScore === 3 && 'Regular / Aceitável.'}
                {ratingScore <= 2 && 'Insatisfatório.'}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Deixe seu comentário (opcional)</label>
              <Textarea
                placeholder="Ex: Técnico atendeu prontamente e explicou como evitar nova falha."
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEvaluatingTicket(null)}>
              Cancelar
            </Button>
            <Button
              onClick={handleValidateAndRate}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Confirmar & Encerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reopen Dialog */}
      <Dialog open={!!reopeningTicket} onOpenChange={() => setReopeningTicket(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reabrir Chamado</DialogTitle>
            <DialogDescription>
              Informe o que ainda precisa ser corrigido ou por que a solução não funcionou
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <label className="text-xs font-medium">Motivo da Reabertura</label>
            <Textarea
              placeholder="Ex: Testei novamente na expedição e o erro persistiu no caminhão 15..."
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              rows={4}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setReopeningTicket(null)}>
              Voltar
            </Button>
            <Button onClick={handleReopen} variant="destructive">
              Confirmar Reabertura
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
