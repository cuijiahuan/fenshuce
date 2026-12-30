import { json, sha256Hex, randomToken, randomCode, readCookie, tokenCookie, PLANS } from '../_shared'
import type { Env } from '../_shared'

interface CodeRow {
  plan_type: number
}
interface TokenRow {
  id: string
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let code = ''
  let from = ''
  try {
    const body = (await request.json()) as { code?: string; from?: string }
    code = (body.code ?? '').trim().toUpperCase()
    from = (body.from ?? '').trim().toLowerCase()
  } catch {
    return json({ error: 'bad_request' }, 400)
  }
  if (!code) return json({ error: 'invalid_code' }, 400)
  // 渠道只收简单标识，防止被塞进任意字符串
  if (!/^[a-z0-9_-]{1,24}$/.test(from)) from = 'unknown'

  const plan = await env.DB.prepare(`SELECT plan_type FROM redeem_codes WHERE code = ? AND status = 0`)
    .bind(code)
    .first<CodeRow>()
  if (!plan) return json({ error: 'invalid_code' }, 400)

  const planInfo = PLANS[plan.plan_type]
  if (!planInfo) return json({ error: 'invalid_code' }, 400)

  // 本机已有令牌就沿用它，否则新建设备并回写 Cookie
  const existing = readCookie(request, 'fs_token')
  const existingRow = existing
    ? await env.DB.prepare(`SELECT id FROM tokens WHERE token_hash = ? AND status = 1`)
        .bind(await sha256Hex(existing))
        .first<TokenRow>()
    : null

  const token = existingRow ? existing : randomToken()
  const tokenId = existingRow ? existingRow.id : crypto.randomUUID()
  const now = Date.now()
  const recoveryCode = randomCode()

  const statements = [
    env.DB.prepare(`UPDATE redeem_codes SET status = 1, token_id = ?, redeemed_at = ? WHERE code = ? AND status = 0`)
      .bind(tokenId, now, code),
    env.DB.prepare(
      `INSERT INTO entitlements (id, token_id, plan_type, class_quota, starts_at, expires_at, status)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
    ).bind(crypto.randomUUID(), tokenId, plan.plan_type, planInfo.quota, now, now + planInfo.days * 86400000),
  ]

  if (!existingRow) {
    statements.unshift(
      env.DB.prepare(
        `INSERT INTO tokens (id, token_hash, recovery_hash, status, created_at)
         VALUES (?, ?, ?, 1, ?)`,
      ).bind(tokenId, await sha256Hex(token), await sha256Hex(recoveryCode), now),
    )
  }

  // 核销即一次转化，记来源渠道（不写任何学生信息）
  statements.push(
    env.DB.prepare(
      `INSERT INTO events (token_id, name, path, props, created_at) VALUES (?, 'redeem', '/workspace', ?, ?)`,
    ).bind(tokenId, JSON.stringify({ plan: planInfo.label, from }), now),
  )

  const results = await env.DB.batch(statements)
  const codeResult = existingRow ? results[0] : results[1]

  // 抢码失败：码已被使用或不存在，对外统一提示
  if (codeResult.meta.changes === 0) return json({ error: 'invalid_code' }, 400)

  const expiresAt = now + planInfo.days * 86400000
  const response = json({
    ok: true,
    planType: plan.plan_type,
    planLabel: planInfo.label,
    classQuota: planInfo.quota,
    expiresAt,
    recoveryCode: existingRow ? null : recoveryCode,
  })
  if (!existingRow) response.headers.append('set-cookie', tokenCookie(token))
  return response
}
