/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import Overview from './pages/Overview'
import NotFound from './pages/NotFound'
import Layout from './components/Layout'
import NewTicket from './pages/NewTicket'
import TicketsBoard from './pages/TicketsBoard'
import TicketDetail from './pages/TicketDetail'
import SettingsAndTeams from './pages/SettingsAndTeams'
import RequesterPortal from './pages/RequesterPortal'
import KnowledgeBase from './pages/KnowledgeBase'
import AiAnalytics from './pages/AiAnalytics'
import Login from './pages/Login'

// ONLY IMPORT AND RENDER WORKING PAGES, NEVER ADD PLACEHOLDER COMPONENTS OR PAGES IN THIS FILE
// AVOID REMOVING ANY CONTEXT PROVIDERS FROM THIS FILE (e.g. TooltipProvider, Toaster, Sonner)

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <ErrorBoundary>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<Layout />}>
              <Route path="/" element={<Overview />} />
              <Route path="/abrir-chamado" element={<NewTicket />} />
              <Route path="/chamados" element={<TicketsBoard />} />
              <Route path="/chamados/:id" element={<TicketDetail />} />
              <Route path="/meus-chamados" element={<RequesterPortal />} />
              <Route path="/base-conhecimento" element={<KnowledgeBase />} />
              <Route path="/ia-chat" element={<AiAnalytics />} />
              <Route path="/parametrizacoes" element={<SettingsAndTeams />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </TooltipProvider>
    </BrowserRouter>
  </AuthProvider>
)

export default App
