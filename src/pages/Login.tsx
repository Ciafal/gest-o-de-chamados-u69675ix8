import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Loader2, Lock, Mail, Eye, EyeOff, ShieldCheck, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

import { useAuth } from '@/context/AuthContext'

const loginSchema = z.object({
  email: z.string().email('Informe um e-mail válido no formato nome@ciafal.com.br'),
  password: z.string().min(6, 'A senha deve conter pelo menos 6 caracteres'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function Login() {
  const navigate = useNavigate()
  const { login, requestPasswordReset } = useAuth()

  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResetOpen, setIsResetOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [isResetting, setIsResetting] = useState(false)

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      email: 'ciafal@ciafal.com.br',
      password: 'Skip@Pass',
    },
  })

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true)
    try {
      await login(values.email, values.password)
      toast.success('Login efetuado com sucesso no HUB Ciafal!')
      navigate('/')
    } catch (err: any) {
      console.error(err)
      toast.error('E-mail ou senha incorretos. Verifique suas credenciais.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resetEmail.trim()) {
      toast.error('Informe o e-mail cadastrado.')
      return
    }
    setIsResetting(true)
    try {
      await requestPasswordReset(resetEmail)
      toast.success('Instruções de redefinição de senha enviadas para o seu e-mail!')
      setIsResetOpen(false)
    } catch {
      toast.error('Não foi possível solicitar a redefinição. Verifique o e-mail informado.')
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-600 text-white font-bold text-xl shadow-md">
            C
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            HUB Ciafal
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Módulo Gestão de Chamados & Helpdesk Operacional
          </p>
        </div>

        <Card className="shadow-lg border-slate-200 dark:border-slate-800">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-lg">Entrar no Sistema</CardTitle>
            <CardDescription className="text-xs">
              Acesso corporativo seguro para colaboradores e equipes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-mail Corporativo</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="username"
                          placeholder="usuario@ciafal.com.br"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between">
                        <FormLabel>Senha</FormLabel>
                        <button
                          type="button"
                          onClick={() => {
                            setResetEmail(form.getValues('email') || '')
                            setIsResetOpen(true)
                          }}
                          className="text-xs text-indigo-600 hover:text-indigo-700 hover:underline"
                        >
                          Esqueceu a senha?
                        </button>
                      </div>
                      <div className="relative">
                        <FormControl>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            placeholder="Sua senha de acesso"
                            className="pr-10"
                            {...field}
                          />
                        </FormControl>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-0 top-0 h-full px-3 text-slate-400 hover:text-slate-600"
                          aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  aria-disabled={isSubmitting}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    'Entrar no HUB'
                  )}
                </Button>
              </form>
            </Form>

            <div className="mt-4 p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <div className="font-semibold text-indigo-900 dark:text-indigo-200">
                Credenciais de Demonstração Ciafal:
              </div>
              <div>
                Admin: <code>ciafal@ciafal.com.br</code> / <code>Skip@Pass</code>
              </div>
              <div>
                Técnico: <code>carlos.silva@ciafal.com.br</code> / <code>Skip@Pass</code>
              </div>
              <div>
                Solicitante: <code>mariana.costa@ciafal.com.br</code> / <code>Skip@Pass</code>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Password Reset Modal */}
      <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleResetPassword}>
            <DialogHeader>
              <DialogTitle>Recuperação de Senha</DialogTitle>
              <DialogDescription>
                Informe seu e-mail cadastrado no HUB Ciafal para receber o link de redefinição
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-2">
              <label className="text-xs font-semibold">E-mail Corporativo</label>
              <Input
                type="email"
                placeholder="nome@ciafal.com.br"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsResetOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isResetting} className="bg-indigo-600 text-white">
                {isResetting ? 'Enviando...' : 'Enviar Link de Redefinição'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
