import { useState, type FormEvent } from 'react'
import { Button } from '@renderer/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@renderer/components/ui/card'
import { Input } from '@renderer/components/ui/input'
import { useCreateNote, useNotes } from './use-notes'

export function NotesPage() {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const notes = useNotes()
  const createNote = useCreateNote()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      return
    }
    createNote.mutate(
      { title: trimmedTitle, body },
      {
        onSuccess: () => {
          setTitle('')
          setBody('')
        }
      }
    )
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>

      <Card>
        <CardHeader>
          <CardTitle>New note</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
            <Input
              aria-label="Note title"
              placeholder="Title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            <Input
              aria-label="Note body"
              placeholder="Body (optional)"
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
            <Button type="submit" disabled={createNote.isPending}>
              Add note
            </Button>
            {createNote.isError && (
              <p className="text-sm text-destructive">Could not save the note.</p>
            )}
          </form>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        {notes.isPending && <p className="text-sm text-muted-foreground">Loading…</p>}
        {notes.isError && <p className="text-sm text-destructive">Could not load notes.</p>}
        {notes.data?.map((note) => (
          <Card key={note.id}>
            <CardHeader>
              <CardTitle>{note.title}</CardTitle>
            </CardHeader>
            {note.body && (
              <CardContent>
                <p className="text-sm whitespace-pre-wrap text-muted-foreground">{note.body}</p>
              </CardContent>
            )}
          </Card>
        ))}
        {notes.data?.length === 0 && <p className="text-sm text-muted-foreground">No notes yet.</p>}
      </section>
    </main>
  )
}
