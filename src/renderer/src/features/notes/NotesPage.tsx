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
    <main className="mx-auto flex min-h-screen w-full max-w-[720px] flex-col gap-6 px-8 py-10">
      <h1 className="border-b border-border pb-3 text-2xl font-extrabold tracking-[-0.6px]">
        Notes
      </h1>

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
            <Button type="submit" className="self-start" disabled={createNote.isPending}>
              Add note
            </Button>
            {createNote.isError && (
              <p className="rounded-md bg-warning-soft px-4 py-3 text-sm text-foreground">
                Could not save the note.
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      <section aria-label="Saved notes" className="flex flex-col gap-3">
        {notes.isPending && <p className="text-sm text-muted-foreground">Loading…</p>}
        {notes.isError && (
          <p className="rounded-md bg-warning-soft px-4 py-3 text-sm text-foreground">
            Could not load notes.
          </p>
        )}
        {notes.data?.map((note) => (
          <Card key={note.id} className="note-enter">
            <CardHeader>
              <CardTitle>{note.title}</CardTitle>
            </CardHeader>
            {note.body && (
              <CardContent>
                <p className="text-[15px] leading-[1.7] whitespace-pre-wrap text-body">
                  {note.body}
                </p>
              </CardContent>
            )}
          </Card>
        ))}
        {notes.data?.length === 0 && <p className="text-sm text-muted-foreground">No notes yet.</p>}
      </section>
    </main>
  )
}
