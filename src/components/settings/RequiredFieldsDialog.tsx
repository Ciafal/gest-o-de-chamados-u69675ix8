import { useState } from 'react'
import { Loader2, AlertCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { REQUIRABLE_FIELD_LABELS } from '@/components/tickets/ticketFormModel'

interface RequiredFieldsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Tipo de parametrização configurada: "categoria" | "equipe" */
  entityKind: 'categoria' | 'equipe'
  entityName: string
  initial: string[]
  isSaving: boolean
  onSave: (keys: string[]) => Promise<void>
}

export const FIELD_KEYS = Object.keys(REQUIRABLE_FIELD_LABELS)

/** Dialog genérico de campos obrigatórios, usado por categoria e por equipe */
export function RequiredFieldsDialog({
  open,
  onOpenChange,
  entityKind,
  entityName,
  initial,
  isSaving,
  onSave,
}: RequiredFieldsDialogProps) {
  const [selected, setSelected] = useState<string[]>(initial)
  const [error, setError] = useState('')

  const allSelected = selected.length === FIELD_KEYS.length

  const toggle = (key: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, key] : prev.filter((k) => k !== key)))
    setError('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Campos Obrigatórios</DialogTitle>
          <DialogDescription>
            Marque quais campos do formulário de abertura são obrigatórios para a {entityKind}{' '}
            <strong>{entityName || '—'}</strong>. Os campos marcados serão exigidos (com aviso) ao
            abrir um chamado desta {entityKind}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="text-xs">
              {selected.length} de {FIELD_KEYS.length} obrigatórios
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelected(allSelected ? [] : [...FIELD_KEYS])
                setError('')
              }}
            >
              {allSelected ? 'Limpar todos' : 'Marcar todos'}
            </Button>
          </div>

          <fieldset className="rounded-lg border p-3 max-h-[320px] overflow-y-auto space-y-2.5">
            <legend className="px-1 text-xs font-medium text-muted-foreground">
              Campos do formulário de abertura
            </legend>
            {FIELD_KEYS.map((key) => {
              const inputId = `req-field-${key}`
              return (
                <div key={key} className="flex items-center gap-2">
                  <Checkbox
                    id={inputId}
                    checked={selected.includes(key)}
                    onCheckedChange={(checked) => toggle(key, checked === true)}
                  />
                  <Label htmlFor={inputId} className="text-xs font-normal cursor-pointer">
                    {REQUIRABLE_FIELD_LABELS[key]}
                    <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                      ({key})
                    </span>
                  </Label>
                </div>
              )
            })}
          </fieldset>

          {error && (
            <p className="flex items-center gap-1.5 text-xs text-destructive" role="alert">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            className="bg-indigo-600 text-white hover:bg-indigo-700"
            onClick={async () => {
              setError('')
              try {
                await onSave(selected)
                onOpenChange(false)
              } catch {
                setError('Não foi possível salvar os campos obrigatórios. Tente novamente.')
              }
            }}
            disabled={isSaving}
            aria-disabled={isSaving}
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isSaving ? 'Salvando…' : 'Salvar campos obrigatórios'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
