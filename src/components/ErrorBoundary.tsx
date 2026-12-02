import React from 'react'
import { AlertOctagon, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ErrorBoundaryProps {
  children: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

/**
 * Barreira de erro genérica: captura falhas de renderização das rotas e
 * apresenta um estado amigável em português, com botão "Tentar novamente",
 * em vez de quebrar a aplicação inteira ou exibir tela em branco.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error ? error.message : 'Ocorreu um erro inesperado ao renderizar a tela.'
    return { hasError: true, message }
  }

  componentDidCatch(error: unknown) {
    console.error('Erro capturado pelo ErrorBoundary:', error)
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="flex min-h-[50vh] items-center justify-center px-4 py-10">
          <div className="w-full max-w-md space-y-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/20 p-6 text-center">
            <AlertOctagon className="mx-auto h-10 w-10 text-rose-500" aria-hidden="true" />
            <h2 className="text-lg font-bold text-rose-800 dark:text-rose-300">
              Algo deu errado nesta tela
            </h2>
            <p className="text-sm text-rose-700 dark:text-rose-400">
              Não foi possível exibir este conteúdo agora. Tente novamente; se o problema persistir,
              recarregue a página.
            </p>
            <p className="text-xs text-muted-foreground break-words">{this.state.message}</p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                onClick={this.handleRetry}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Tentar novamente
              </Button>
              <Button variant="outline" onClick={() => window.location.reload()}>
                Recarregar página
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
