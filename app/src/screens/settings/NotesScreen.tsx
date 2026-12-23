import { useState } from 'react'
import { Screen } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Confirm, Field, Hint, Segmented, Select } from '../../components/ui/fields'
import { fmtDated } from '../../core/dates'
import type { Note } from '../../core/types'
import { newId } from '../../store/actions'
import { useLive, useToday } from '../../store/hooks'
import { all, put, remove } from '../../store/records'

const KINDS: { id: Note['kind']; name: string }[] = [{ id: 'learning', name: 'Learning' }, { id: 'rule', name: 'Rule' }, { id: 'decision', name: 'Decision' }]

export default function NotesScreen() {
  const today = useToday()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<Note['kind'] | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<Note | null>(null)
  const notes = useLive(() => all('note'), []) ?? []
  const word = q.trim().toLowerCase()
  const found = notes.filter((n) => (kind === 'all' || n.kind === kind) && `${n.title} ${n.body} ${n.tags.join(' ')}`.toLowerCase().includes(word)).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
  return (
    <Screen title="Notebook" subtitle="What you learned and decided" backTo="/settings" backLabel="Settings" right={<Button size="min" variant="ghost" onClick={() => setEditing({ id: newId(), kind: 'learning', title: '', body: '', tags: [], date: today })}>New</Button>}>
      <Field label="Search" type="search" value={q} onChange={setQ} />
      <Segmented label="Kind" value={kind} onChange={setKind} options={[{ id: 'all', name: 'All' }, ...KINDS]} />
      {found.map((n) => (
        <Card key={n.id} padded={false}>
          <button type="button" aria-expanded={open === n.id} className="w-full px-4 py-3 text-left" onClick={() => setOpen(open === n.id ? null : n.id)}>
            <span className="block text-headline font-semibold">{n.title}</span>
            <span className="mt-0.5 block text-caption text-text-3">{[KINDS.find((k) => k.id === n.kind)?.name, fmtDated(n.date), ...n.tags].join(' · ')}</span>
          </button>
          {open === n.id ? (
            <div className="px-4 pb-4">
              <p className="whitespace-pre-wrap text-body text-text-2">{n.body}</p>
              <Button size="min" variant="ghost" className="mt-3" onClick={() => setEditing(n)}>Edit</Button>
            </div>
          ) : null}
        </Card>
      ))}
      {!found.length ? <Hint>No notes found.</Hint> : null}
      <Sheet open={editing != null} title={editing?.title ? 'Edit note' : 'New note'} onClose={() => setEditing(null)}>{editing ? <Form key={editing.id} start={editing} onDone={() => setEditing(null)} /> : null}</Sheet>
    </Screen>
  )
}

function Form({ start, onDone }: { start: Note; onDone: () => void }) {
  const [n, setN] = useState(start)
  const [tags, setTags] = useState(start.tags.join(', '))
  const [deleting, setDeleting] = useState(false)
  return (
    <div className="flex flex-col gap-4">
      <Field label="Title" value={n.title} onChange={(title) => setN({ ...n, title })} />
      <Field label="Text" multiline value={n.body} onChange={(body) => setN({ ...n, body })} />
      <Select label="Kind" value={n.kind} onChange={(kind) => setN({ ...n, kind })} options={KINDS} />
      <Field label="Tags, separated by commas" value={tags} onChange={setTags} />
      <Button disabled={!n.title.trim()} onClick={async () => { await put('note', { ...n, title: n.title.trim(), tags: tags.split(',').map((t) => t.trim()).filter(Boolean) }); onDone() }}>Save note</Button>
      {start.title ? <Button variant="danger" onClick={() => setDeleting(true)}>Delete note</Button> : null}
      <Confirm open={deleting} title="Delete this note?" body="This cannot be undone." action="Delete" onClose={() => setDeleting(false)} onConfirm={() => { void remove('note', n.id); onDone() }} />
    </div>
  )
}
