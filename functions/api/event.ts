import { json, sha256Hex, readCookie } from '../_shared'
import type { Env } from '../_shared'

// 只接受白名单事件名，别把 events 表写成垃圾桶
const ALLOWED_EVENTS = new Set(['visit', 'export', 'redeem'])

interface EventBody {
  name?: string
  path?: string
  from?: string
  props?: Record<string, unknown>
}

/** 只保留短小的键值，防止误把姓名、分数写进 props */
function sanitize(raw: Record<string, unknown> | undefined): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {}
  if (!raw) return out
  for (const [key, value] of Object.entries(raw)) {
    if (!/^[a-z][a-z0-9_]{0,15}$/.test(key)) continue
    if (typeof value === 'string') out[key] = value.slice(0, 32)
    else if (typeof value === 'number' && Number.isFinite(value)) out[key] = Math.round(value * 100) / 100
    else if (typeof value === 'boolean') out[key] = value
  }
  return out
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  // 同源校验：挡掉跨站脚本刷事件
  const origin = request.headers.get('origin')
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) return json({ error: 'forbidden' }, 403)
    } catch {
      return json({ error: 'forbidden' }, 403)
    }
  }

  let body: EventBody
  try {
    body = (await request.json()) as EventBody
  } catch {
    return json({ error: 'bad_request' }, 400)
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!ALLOWED_EVENTS.has(name)) return json({ error: 'bad_event' }, 400)

  const props = sanitize(body.props)
  if (typeof body.from === 'string' && body.from.trim()) props.from = body.from.trim().slice(0, 24)
  const path = typeof body.path === 'string' ? body.path.slice(0, 64) : null
  const now = Date.now()

  // 未核销的访客没有令牌，token_id 留空，只能统计总量
  const token = readCookie(request, 'fs_token')
  let tokenId: string | null = null
  if (token) {
    const row = await env.DB.prepare(`SELECT id FROM tokens WHERE token_hash = ?`)
      .bind(await sha256Hex(token))
      .first<{ id: string }>()
    tokenId = row?.id ?? null
  }

  const statements = [
    env.DB.prepare(`INSERT INTO events (token_id, name, path, props, created_at) VALUES (?, ?, ?, ?, ?)`).bind(
      tokenId,
      name,
      path,
      JSON.stringify(props),
      now,
    ),
  ]
  if (tokenId) {
    statements.push(env.DB.prepare(`UPDATE tokens SET last_seen_at = ? WHERE id = ?`).bind(now, tokenId))
  }

  await env.DB.batch(statements)
  return json({ ok: true })
}
