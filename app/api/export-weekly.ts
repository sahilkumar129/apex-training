/**
 * Vercel serverless weekly export: a full snapshot, not a 7-day window.
 * Env: SUPABASE_URL (or VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET.
 * Optional: EXPORT_BUCKET, the name of an existing private Storage bucket. When set,
 * the snapshot is also stored as apex-backup-YYYY-MM-DD.json so exports are retained.
 * Fails closed: without a matching CRON_SECRET the request is rejected.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const PAGE = 1000

export const EXPORT_TABLES = ['records'] as const

type Row = Record<string, unknown>

async function fetchAll(supabase: SupabaseClient, table: string): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order('seq')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < PAGE) break
  }
  return rows
}

export async function buildExport(supabase: SupabaseClient, now = new Date()) {
  const tables: Record<string, Row[]> = {}
  for (const table of EXPORT_TABLES) tables[table] = await fetchAll(supabase, table)
  const userIds = [...new Set(tables.records.map((r) => String(r.user_id)))]
  return { exportedAt: now.toISOString(), userIds, tables }
}

/** A named method: Vercel passes a web Request here, but a Node request to a default export. */
export async function GET(request: Request): Promise<Response> {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    return new Response('Missing Supabase env', { status: 500 })
  }

  const supabase = createClient(url, serviceKey)
  let payload: Awaited<ReturnType<typeof buildExport>>
  try {
    payload = await buildExport(supabase)
  } catch (err) {
    return new Response(err instanceof Error ? err.message : 'export failed', { status: 500 })
  }
  const body = JSON.stringify(payload, null, 2)
  const fileName = `apex-backup-${payload.exportedAt.slice(0, 10)}.json`

  const bucket = process.env.EXPORT_BUCKET
  if (bucket) {
    const { error } = await supabase.storage
      .from(bucket)
      .upload(fileName, body, { contentType: 'application/json', upsert: true })
    if (error) {
      return new Response(`Storage upload failed: ${error.message}`, { status: 500 })
    }
  }

  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'content-disposition': `attachment; filename="${fileName}"`,
    },
  })
}
