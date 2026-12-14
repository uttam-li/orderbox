import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateNoteInput } from '@shared/notes'

const notesKey = ['notes'] as const

export function useNotes() {
  return useQuery({
    queryKey: notesKey,
    queryFn: () => window.api.notes.list()
  })
}

export function useCreateNote() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateNoteInput) => window.api.notes.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesKey })
  })
}
