import type { UseFormReturn } from 'react-hook-form'
import { Users } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { UserRecord } from '@/types/tickets'
import type { NewTicketFormValues } from './ticketFormModel'

interface TicketExtraFieldsProps {
  form: UseFormReturn<NewTicketFormValues>
  users: UserRecord[]
  requiredKeys: string[]
}

const NO_ASSIGNEE = 'none'

// Lista de usuários marcáveis (observadores e responsáveis adicionais)
function UserCheckboxGroup({
  form,
  name,
  label,
  users,
  required,
}: {
  form: UseFormReturn<NewTicketFormValues>
  name: 'observers' | 'additional_assignees'
  label: string
  users: UserRecord[]
  required: boolean
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => {
        const selected = field.value ?? []
        return (
          <FormItem className="md:col-span-3">
            <FormLabel>
              {label}
              {required && ' (obrigatório)'}
            </FormLabel>
            {users.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhum usuário cadastrado.</p>
            ) : (
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                {users.map((u) => {
                  const inputId = `${name}-${u.id}`
                  return (
                    <div key={u.id} className="flex items-center gap-2">
                      <Checkbox
                        id={inputId}
                        checked={selected.includes(u.id)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked === true
                              ? [...selected, u.id]
                              : selected.filter((id) => id !== u.id),
                          )
                        }
                      />
                      <label htmlFor={inputId} className="text-xs cursor-pointer">
                        {u.name || u.email}
                      </label>
                    </div>
                  )
                })}
              </div>
            )}
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

export function TicketExtraFields({ form, users, requiredKeys }: TicketExtraFieldsProps) {
  const isRequired = (key: string) => requiredKeys.includes(key)
  const requiredMark = (key: string) => (isRequired(key) ? ' *' : '')

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">5. Dados Complementares & Gestão</CardTitle>
        <CardDescription className="text-xs">
          Campos adicionais de cliente, produto, prazos e responsáveis. Os campos marcados com * são
          obrigatórios para a categoria ou equipe escolhida.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField
          control={form.control}
          name="assigned_to"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Atribuído a{requiredMark('assigned_to')}</FormLabel>
              <Select
                onValueChange={(v) => field.onChange(v === NO_ASSIGNEE ? '' : v)}
                value={field.value || NO_ASSIGNEE}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Sem responsável definido" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={NO_ASSIGNEE}>Sem responsável definido</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name || u.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Telefone
                {requiredMark('phone')}
              </FormLabel>
              <FormControl>
                <Input type="tel" autoComplete="tel" inputMode="tel" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="customer"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Cliente
                {requiredMark('customer')}
              </FormLabel>
              <FormControl>
                <Input autoComplete="off" placeholder="Nome do cliente" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="product"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Produto
                {requiredMark('product')}
              </FormLabel>
              <FormControl>
                <Input
                  autoComplete="off"
                  placeholder="Ex: Bobina 1,2mm, Máquina CNC 3"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Marcadores
                {requiredMark('tags')}
              </FormLabel>
              <FormControl>
                <Input autoComplete="off" placeholder="Separe por vírgulas" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="expected_start_date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Data prevista de início
                {requiredMark('expected_start_date')}
              </FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="expected_end_date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Prazo previsto de conclusão
                {requiredMark('expected_end_date')}
              </FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="additional_info"
          render={({ field }) => (
            <FormItem className="md:col-span-3">
              <FormLabel>
                Informações adicionais
                {requiredMark('additional_info')}
              </FormLabel>
              <FormControl>
                <Textarea rows={3} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <UserCheckboxGroup
          form={form}
          name="observers"
          label="Observadores"
          users={users}
          required={isRequired('observers')}
        />

        <UserCheckboxGroup
          form={form}
          name="additional_assignees"
          label="Responsáveis adicionais"
          users={users}
          required={isRequired('additional_assignees')}
        />

        <p className="md:col-span-3 flex items-center gap-1 text-[11px] text-muted-foreground">
          <Users className="h-3 w-3" aria-hidden="true" />
          Observadores recebem as atualizações do chamado; responsáveis adicionais dividem o
          atendimento.
        </p>
      </CardContent>
    </Card>
  )
}
