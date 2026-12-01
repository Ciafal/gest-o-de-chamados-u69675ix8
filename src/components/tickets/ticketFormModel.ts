import { z } from 'zod'

// Limite por arquivo anexado ao chamado (espelha o maxSize da coleção ticket_attachments)
export const MAX_ATTACHMENT_BYTES = 209715200 // 200MB

export const newTicketSchema = z.object({
  title: z
    .string()
    .min(5, 'O título do chamado deve conter pelo menos 5 caracteres')
    .max(150, 'Título muito longo'),
  description: z.string().min(10, 'Descreva com detalhes o problema ou solicitação'),
  company: z.string().min(1, 'Selecione a empresa'),
  unit: z.string().min(1, 'Informe a unidade ou galpão'),
  department: z.string().min(1, 'Informe o setor'),
  team_id: z.string().min(1, 'Selecione a equipe responsável'),
  category_id: z.string().min(1, 'Selecione a categoria'),
  subcategory: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent', 'critical']),
  impact: z.enum(['low', 'medium', 'high']),
  urgency: z.enum(['low', 'medium', 'high']),
  scheduled_date: z.string().optional(),
  estimated_hours: z.number().min(0).optional(),
  assigned_to: z.string().optional(),
  phone: z.string().optional(),
  customer: z.string().optional(),
  product: z.string().optional(),
  tags: z.string().optional(),
  additional_info: z.string().optional(),
  expected_start_date: z.string().optional(),
  expected_end_date: z.string().optional(),
  observers: z.array(z.string()).optional(),
  additional_assignees: z.array(z.string()).optional(),
})

export type NewTicketFormValues = z.infer<typeof newTicketSchema>

// Campos que a parametrização (categoria ou equipe) pode marcar como obrigatórios
export const REQUIRABLE_FIELD_LABELS: Record<string, string> = {
  title: 'Título',
  description: 'Descrição',
  company: 'Empresa',
  unit: 'Unidade / Galpão',
  department: 'Setor',
  subcategory: 'Subcategoria',
  scheduled_date: 'Data programada',
  estimated_hours: 'Tempo estimado',
  assigned_to: 'Atribuído a',
  phone: 'Telefone',
  customer: 'Cliente',
  product: 'Produto',
  tags: 'Marcadores',
  additional_info: 'Informações adicionais',
  expected_start_date: 'Data prevista de início',
  expected_end_date: 'Prazo previsto de conclusão',
  observers: 'Observadores',
  additional_assignees: 'Responsáveis adicionais',
}

// Lê a lista de campos obrigatórios (JSON array, guardado como texto ou lista)
export function parseRequiredFields(value: string[] | string | undefined): string[] {
  if (!value) return []
  if (Array.isArray(value)) return value.filter((v) => typeof v === 'string')
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

export function isEmptyFieldValue(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}

// "a, b , c" -> ["a", "b", "c"]
export function parseTags(value: string | undefined): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
}

export interface AttachmentItem {
  id: string
  file: File
  previewUrl?: string
}

export function createAttachmentItem(file: File): AttachmentItem {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
  return { id, file, previewUrl }
}

export function revokeAttachmentItem(item: AttachmentItem) {
  if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
}
