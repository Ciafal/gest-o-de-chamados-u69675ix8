import React, { useState, useEffect, useRef } from 'react'
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  KanbanSquare,
  PlusCircle,
  UserCheck,
  BookOpen,
  Sparkles,
  Sliders,
  Bell,
  LogOut,
  Building2,
  ChevronDown,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet'

import { useAuth } from '@/context/AuthContext'
import { ticketsService } from '@/services/ticketsService'
import type { SystemNotificationRecord } from '@/types/tickets'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState<SystemNotificationRecord[]>([])
  const [isNotifOpen, setIsNotifOpen] = useState(false)

  // Focus management on route change
  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    window.scrollTo({ top: 0, behavior: 'instant' })
    mainRef.current?.focus({ preventScroll: true })
    setMobileMenuOpen(false)
  }, [pathname])

  // Load in-app notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const notifs = await ticketsService.getNotifications()
        setNotifications(notifs)
      } catch {
        // silently ignore if not signed in or collection empty
      }
    }
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 20000)
    return () => clearInterval(interval)
  }, [user])

  const navItems = [
    { to: '/', label: 'Visão Geral', icon: LayoutDashboard, exact: true },
    { to: '/chamados', label: 'Quadro & Chamados', icon: KanbanSquare },
    { to: '/abrir-chamado', label: 'Abrir Chamado', icon: PlusCircle, highlight: true },
    { to: '/meus-chamados', label: 'Portal Solicitante', icon: UserCheck },
    { to: '/base-conhecimento', label: 'Base de Conhecimento', icon: BookOpen },
    { to: '/ia-chat', label: 'Agente IA Ciafal', icon: Sparkles, badge: 'IA' },
    { to: '/parametrizacoes', label: 'Parametrizações', icon: Sliders },
  ]

  const handleLogout = () => {
    logout()
    toast.info('Sessão encerrada com sucesso.')
    navigate('/login')
  }

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : 'CF'

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      {/* Skip link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-indigo-600 focus:text-white focus:px-4 focus:py-2 focus:ring-2 focus:ring-indigo-300"
      >
        Pular para o conteúdo principal
      </a>

      {/* Top Application Header */}
      <header className="sticky top-0 z-40 w-full border-b bg-white/95 dark:bg-slate-900/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6 max-w-7xl mx-auto w-full">
          {/* Brand & Platform Identifier */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md p-1"
              aria-label="Página inicial do HUB Ciafal"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-700 to-indigo-500 flex items-center justify-center text-white font-extrabold shadow-sm text-lg">
                C
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-base tracking-tight text-slate-900 dark:text-slate-50 leading-none">
                  HUB Ciafal
                </span>
                <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 leading-none mt-1">
                  Gestão de Chamados
                </span>
              </div>
            </Link>

            <Badge
              variant="outline"
              className="hidden lg:inline-flex items-center gap-1 text-[11px] font-normal border-slate-200 dark:border-slate-800 text-slate-500"
            >
              <Building2 className="h-3 w-3" />
              <span>Matriz & Filiais Ciafal</span>
            </Badge>
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="Principal"
            className="hidden xl:flex items-center gap-1 bg-slate-100/70 dark:bg-slate-800/60 p-1 rounded-lg border border-slate-200/60 dark:border-slate-700/60"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
                      isActive
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-slate-800'
                    } ${item.highlight ? 'text-indigo-600 font-semibold' : ''}`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] px-1 py-0.2 bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 rounded font-semibold ml-0.5">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </nav>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2">
            {/* Notifications Drawer */}
            <Sheet open={isNotifOpen} onOpenChange={setIsNotifOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative text-slate-600 dark:text-slate-300"
                  aria-label={`Notificações: ${notifications.length} não lidas`}
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-md">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-indigo-600" />
                    Notificações do Sistema
                  </SheetTitle>
                  <SheetDescription>
                    Atualizações em tempo real sobre seus chamados e alertas de SLA
                  </SheetDescription>
                </SheetHeader>
                <div className="py-4 space-y-3 overflow-y-auto max-h-[calc(100vh-140px)]">
                  {notifications.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-xs space-y-2">
                      <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500" />
                      <p>Tudo em dia! Nenhuma notificação pendente no momento.</p>
                      <p className="text-[11px] text-slate-400">
                        O envio de e-mails transacionais pode ser configurado em Parametrizações.
                      </p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-lg border bg-card hover:bg-slate-50 dark:hover:bg-slate-900 transition text-xs space-y-1"
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                          <span>{n.title}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(n.created).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <p className="text-muted-foreground">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </SheetContent>
            </Sheet>

            {/* User Profile & Actions Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 p-1.5 h-auto text-xs focus-visible:ring-indigo-500"
                >
                  <Avatar className="h-8 w-8 border border-indigo-200">
                    <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold text-xs">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:flex flex-col text-left">
                    <span className="font-semibold text-xs leading-none">
                      {user?.name || 'Usuário Ciafal'}
                    </span>
                    <span className="text-[10px] text-muted-foreground leading-none mt-1 capitalize">
                      {user?.role || 'Colaborador'}
                    </span>
                  </div>
                  <ChevronDown className="h-3 w-3 text-muted-foreground hidden md:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 text-xs">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="font-semibold leading-none">{user?.name}</p>
                    <p className="text-[11px] text-muted-foreground leading-none">{user?.email}</p>
                    <p className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium pt-1">
                      {user?.department || 'Ciafal Brasil'}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/meus-chamados')}>
                  <UserCheck className="mr-2 h-3.5 w-3.5" />
                  <span>Portal do Solicitante</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/parametrizacoes')}>
                  <Sliders className="mr-2 h-3.5 w-3.5" />
                  <span>Parametrizações & Equipes</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/ia-chat')}>
                  <Sparkles className="mr-2 h-3.5 w-3.5 text-purple-600" />
                  <span>Agente IA Ciafal</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="mr-2 h-3.5 w-3.5" />
                  <span>Sair do HUB Ciafal</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Mobile Menu Toggle Button */}
            <Button
              variant="outline"
              size="icon"
              className="xl:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu de navegação'}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t bg-white dark:bg-slate-900 px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      isActive
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-indigo-500" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 rounded font-semibold">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 px-4 sm:px-6 py-6 max-w-7xl mx-auto w-full focus:outline-none"
      >
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t bg-white dark:bg-slate-900 py-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              HUB Ciafal • Gestão de Chamados
            </span>{' '}
            – Inspirado em Jira Service Management e Odoo Helpdesk
          </div>
          <div className="flex items-center gap-4">
            <span>SLA Operacional Ativo</span>
            <span>•</span>
            <span>Agente IA Integrado</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
