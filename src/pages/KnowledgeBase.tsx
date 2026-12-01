import React, { useState, useEffect } from 'react'
import {
  BookOpen,
  Search,
  Tag,
  Eye,
  ThumbsUp,
  FileText,
  Plus,
  ArrowRight,
  Sparkles,
  ChevronRight,
  BookMarked,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

import { ticketsService } from '@/services/ticketsService'
import type { KnowledgeArticleRecord } from '@/types/tickets'
import pb from '@/lib/pocketbase/client'

export default function KnowledgeBase() {
  const [articles, setArticles] = useState<KnowledgeArticleRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [activeArticle, setActiveArticle] = useState<KnowledgeArticleRecord | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // New Article Dialog
  const [isNewDialogOpen, setIsNewDialogOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newCategory, setNewCategory] = useState('Sistemas Corporativos & ERP')
  const [newSummary, setNewSummary] = useState('')
  const [newContent, setNewContent] = useState('')

  const loadArticles = async () => {
    setIsLoading(true)
    try {
      const data = await ticketsService.getKnowledgeArticles(searchQuery)
      setArticles(data)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadArticles()
  }, [searchQuery])

  const filteredArticles = articles.filter((a) => {
    if (selectedCategory !== 'all' && a.category !== selectedCategory) return false
    return true
  })

  const categories = Array.from(new Set(articles.map((a) => a.category).filter(Boolean)))

  const handleHelpful = async (art: KnowledgeArticleRecord) => {
    try {
      await pb.collection('knowledge_articles').update(art.id, {
        helpful_count: (art.helpful_count || 0) + 1,
      })
      toast.success('Obrigado pelo seu feedback!')
      loadArticles()
      if (activeArticle?.id === art.id) {
        setActiveArticle((prev) =>
          prev ? { ...prev, helpful_count: (prev.helpful_count || 0) + 1 } : null,
        )
      }
    } catch {
      toast.error('Erro ao registrar feedback')
    }
  }

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newContent.trim()) {
      toast.error('Título e conteúdo são obrigatórios.')
      return
    }

    try {
      await pb.collection('knowledge_articles').create({
        title: newTitle,
        category: newCategory,
        summary: newSummary,
        content: newContent,
        views: 0,
        helpful_count: 0,
        is_public: true,
      })
      toast.success('Artigo adicionado com sucesso à Base de Conhecimento!')
      setIsNewDialogOpen(false)
      setNewTitle('')
      setNewSummary('')
      setNewContent('')
      loadArticles()
    } catch {
      toast.error('Erro ao salvar artigo.')
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-indigo-600" />
            Base de Conhecimento & Procedimentos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Artigos técnicos, procedimentos de manutenção e soluções de chamados recorrentes da
            Ciafal
          </p>
        </div>
        <Button
          onClick={() => setIsNewDialogOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" />
          <span>Novo Procedimento</span>
        </Button>
      </div>

      {/* Search and Category Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar procedimentos, códigos de erro (ex: 539, Zebra), manuais..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <Button
            size="sm"
            variant={selectedCategory === 'all' ? 'default' : 'outline'}
            onClick={() => setSelectedCategory('all')}
            className={`text-xs h-9 ${selectedCategory === 'all' ? 'bg-indigo-600 text-white' : ''}`}
          >
            Todas ({articles.length})
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              size="sm"
              variant={selectedCategory === cat ? 'default' : 'outline'}
              onClick={() => setSelectedCategory(cat as string)}
              className={`text-xs h-9 whitespace-nowrap ${
                selectedCategory === cat ? 'bg-indigo-600 text-white' : ''
              }`}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredArticles.map((art) => (
          <Card
            key={art.id}
            onClick={() => {
              setActiveArticle(art)
              // Increment view
              pb.collection('knowledge_articles').update(art.id, {
                views: (art.views || 0) + 1,
              })
            }}
            className="flex flex-col justify-between hover:border-indigo-400 hover:shadow-md transition cursor-pointer group"
          >
            <CardHeader className="p-4 pb-2">
              <Badge
                variant="outline"
                className="w-fit text-[11px] mb-2 font-normal text-indigo-700 bg-indigo-50 border-indigo-200"
              >
                {art.category || 'Geral'}
              </Badge>
              <CardTitle className="text-base font-semibold group-hover:text-indigo-600 transition leading-snug">
                {art.title}
              </CardTitle>
              <CardDescription className="text-xs line-clamp-2 mt-1">{art.summary}</CardDescription>
            </CardHeader>

            <CardContent className="p-4 pt-0">
              <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t mt-2">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {art.views || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp className="h-3.5 w-3.5 text-emerald-600" />
                    {art.helpful_count || 0}
                  </span>
                </div>
                <span className="font-semibold text-indigo-600 flex items-center text-[11px]">
                  Ler artigo <ArrowRight className="h-3 w-3 ml-1" />
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* View Article Modal */}
      <Dialog open={!!activeArticle} onOpenChange={() => setActiveArticle(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          {activeArticle && (
            <>
              <DialogHeader>
                <Badge
                  variant="outline"
                  className="w-fit text-xs text-indigo-700 bg-indigo-50 border-indigo-200 mb-1"
                >
                  {activeArticle.category}
                </Badge>
                <DialogTitle className="text-xl font-bold">{activeArticle.title}</DialogTitle>
                <DialogDescription className="text-xs">{activeArticle.summary}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-3">
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border text-sm leading-relaxed whitespace-pre-wrap font-sans">
                  {activeArticle.content}
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-slate-100/70 dark:bg-slate-800/50 text-xs">
                  <span className="text-muted-foreground">
                    Este artigo ajudou você a resolver o problema?
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleHelpful(activeArticle)}
                    className="h-8 text-xs flex items-center gap-1.5"
                  >
                    <ThumbsUp className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Sim, foi útil ({activeArticle.helpful_count || 0})</span>
                  </Button>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setActiveArticle(null)}>
                  Fechar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* New Article Modal */}
      <Dialog open={isNewDialogOpen} onOpenChange={setIsNewDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <form onSubmit={handleCreateArticle}>
            <DialogHeader>
              <DialogTitle>Novo Procedimento / Artigo</DialogTitle>
              <DialogDescription>
                Documente soluções técnicas de suporte para compartilhar com a empresa
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Título do Artigo / Procedimento</label>
                <Input
                  placeholder="Ex: Como reiniciar o serviço de mensageria da NF-e"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Categoria</label>
                <Input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Ex: Sistemas Corporativos & ERP"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Resumo Rápido</label>
                <Input
                  placeholder="Breve resumo da finalidade deste procedimento..."
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Conteúdo e Passo a Passo</label>
                <Textarea
                  placeholder="Escreva as instruções detalhadas, comandos ou checklists..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  rows={6}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsNewDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-indigo-600 text-white">
                Publicar Artigo
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
