import { useRef, useState } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { Screen } from '../../components/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Block, Confirm, Field, Hint, List, Row, Stepper, Toggle } from '../../components/ui/fields'
import { parseBackup, type Backup } from '../../core/backup'
import { localDate, relativeDay } from '../../core/dates'
import type { Limits, Site } from '../../core/types'
import { showToast } from '../../lib/toast'
import { newId } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { exportBackup, importBackup, put } from '../../store/records'
import { syncNow } from '../../store/sync'
import { usePending, useSyncStatus } from '../../store/syncHooks'
import { PasswordForm } from '../auth/PasswordForm'

type NumberKey = Exclude<keyof Limits, 'id'>
const RULES: { key: NumberKey; label: string; unit?: string; min: number; max: number }[] = [
  { key: 'greenMax', label: 'Green up to', unit: '/ 10', min: 0, max: 4 },
  { key: 'redFrom', label: 'Red from', unit: '/ 10', min: 3, max: 10 },
  { key: 'impactGapDays', label: 'Between impact sessions', unit: 'days', min: 1, max: 14 },
  { key: 'hamstringGapDays', label: 'Between hamstring sessions', unit: 'days', min: 1, max: 14 },
  { key: 'hardPerWeek', label: 'Hard sessions a week', min: 1, max: 7 },
  { key: 'changeGapDays', label: 'Between plan increases', unit: 'days', min: 1, max: 30 },
  { key: 'recordedPct', label: 'Mornings a gate needs', unit: '%', min: 50, max: 100 },
]

export default function SettingsScreen() {
  const w = useWorld()
  return (
    <Screen title="Settings" backTo="/today" backLabel="Today">
      <Block title="Library">
        <List>
          <Row to="/exercises" title="Exercises" detail="Cues, progress, and what each one loads" value={w.exercises.size} />
          <Row to="/notes" title="Notebook" detail="Learnings, rules and decisions" />
        </List>
      </Block>
      <Sites sites={w.sites} />
      <Block title="Rules">
        <Card padded={false} className="divide-y divide-hairline px-4">
          {RULES.map((r) => (
            <Stepper key={r.key} label={r.label} unit={r.unit} min={r.min} max={r.max} value={w.limits[r.key]} onChange={(v) => { if (v !== w.limits[r.key]) void put('setting', { ...w.limits, [r.key]: v }) }} />
          ))}
        </Card>
        <Hint>These numbers decide Go, Change and Hold. Change them to suit your own training.</Hint>
      </Block>
      <Data />
      <Account />
    </Screen>
  )
}

function Sites({ sites }: { sites: Site[] }) {
  const [open, setOpen] = useState<string | null>(null)
  const [name, setName] = useState('')
  return (
    <Block title="Body sites">
      <Card padded={false} className="divide-y divide-hairline">
        {sites.map((s) => (
          <div key={s.id} className="px-4">
            <button type="button" aria-expanded={open === s.id} className="flex min-h-hit-row w-full items-center justify-between text-left" onClick={() => setOpen(open === s.id ? null : s.id)}>
              <span className={s.active ? 'text-text' : 'text-text-3'}>{s.name}</span>
              <span className="num text-callout text-text-3">{s.active ? `As planned up to ${s.okUpTo}/10` : 'Not scored'}</span>
            </button>
            {open === s.id ? (
              <div className="flex flex-col gap-3 pb-4">
                <Field label="Name" value={s.name} onChange={(v) => void put('site', { ...s, name: v })} />
                <Stepper label="Train as planned up to" unit="/ 10" max={4} value={s.okUpTo} onChange={(okUpTo) => { if (okUpTo !== s.okUpTo) void put('site', { ...s, okUpTo }) }} />
                <div><Toggle label="Score every morning" value={s.active} onChange={(active) => void put('site', { ...s, active })} /></div>
              </div>
            ) : null}
          </div>
        ))}
        <form
          className="flex items-end gap-2 p-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            void put('site', { id: newId(), name: name.trim(), active: true, order: (sites.at(-1)?.order ?? 0) + 1, okUpTo: 2 })
            setName('')
          }}
        >
          <div className="flex-1"><Field label="Add a site" value={name} onChange={setName} placeholder="Lower back" /></div>
          <Button type="submit" variant="ghost" disabled={!name.trim()}>Add</Button>
        </form>
      </Card>
    </Block>
  )
}

function Data() {
  const file = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Backup | null>(null)
  const [error, setError] = useState<string | null>(null)
  const download = async () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await exportBackup())], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `apex-backup-${localDate()}.json` })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
  return (
    <Block title="Backup">
      <Card className="flex flex-col gap-2">
        <Button variant="ghost" onClick={() => void download()}>Download everything</Button>
        <Button variant="ghost" onClick={() => file.current?.click()}>Restore from a file</Button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Backup file"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            setError(null)
            try {
              setBackup(parseBackup(await f.text()))
            } catch (x) {
              setError(x instanceof Error ? x.message : String(x))
            }
          }}
        />
        {error ? <p role="alert" className="text-callout text-danger">{error}</p> : null}
      </Card>
      <Confirm
        open={backup != null}
        title="Restore this backup?"
        body={backup ? `${backup.rows.length} records from ${relativeDay(localDate(new Date(backup.exportedAt)), localDate())}. They replace the same records here; anything newer that is not in the file stays.` : ''}
        action="Restore"
        onClose={() => setBackup(null)}
        onConfirm={() => { if (backup) void importBackup(backup).then((n) => showToast(`${n} records restored`), (x) => setError(String(x))) }}
      />
    </Block>
  )
}

function Account() {
  const { user, configured, signOut } = useAuth()
  const { running, error, lastOk } = useSyncStatus()
  const pending = usePending()
  const today = useToday()
  const [password, setPassword] = useState(false)
  if (!configured) return <Block title="Account"><Hint>This copy has no account. Everything is saved on this device only.</Hint></Block>
  const at = lastOk ? new Date(lastOk) : null
  return (
    <Block title="Account">
      <Card className="flex flex-col gap-3">
        <div>
          <p className="text-body">{user?.email}</p>
          <p className="num text-callout text-text-3" role="status">
            {running ? 'Syncing…' : pending ? `${pending} ${pending === 1 ? 'change' : 'changes'} waiting to sync` : 'Everything is synced'}
            {at ? ` · last ${relativeDay(localDate(at), today)} at ${at.toLocaleTimeString('en-CA', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
          {error ? <p role="alert" className="mt-1 text-callout text-danger">Sync failed: {error}. Your data is safe on this device.</p> : null}
        </div>
        <Button variant="ghost" loading={running} onClick={() => void syncNow()}>Sync now</Button>
        <Button variant="ghost" aria-expanded={password} onClick={() => setPassword(!password)}>Change password</Button>
        {password ? <PasswordForm submitLabel="Update password" /> : null}
        <Button variant="ghost" onClick={() => void signOut()}>Sign out</Button>
      </Card>
    </Block>
  )
}
