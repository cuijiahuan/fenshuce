import { json, sha256Hex, readCookie, PLANS } from '../_shared'
import type { Env } from '../_shared'

interface EntitlementRow {
  plan_type: number
  class_quota: number
  expires_at: number
  token_id: string
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const token = readCookie(request, 'fs_token')
  if (!token) return json({ active: false })

  const hash = await sha256Hex(token)
  const row = await env.DB.prepare(
    `SELECT e.plan_type, e.class_quota, e.expires_at, t.id AS token_id
       FROM entitlements e
       JOIN tokens t ON t.id = e.token_id
      WHERE t.token_hash = ? AND t.status = 1
        AND e.status = 1 AND e.expires_at > ?
      ORDER BY e.expires_at DESC
      LIMIT 1`,
  )
    .bind(hash, Date.now())
    .first<EntitlementRow>()

  if (!row) return json({ active: false })

  return json({
    active: true,
    planType: row.plan_type,
    planLabel: PLANS[row.plan_type]?.label ?? '已解锁',
    classQuota: row.class_quota,
    expiresAt: row.expires_at,
  })
}
