export interface D1Result {
  meta: { changes: number }
}

export interface D1Stmt {
  bind(...values: unknown[]): D1Stmt
  first<T>(): Promise<T | null>
  run(): Promise<D1Result>
  all<T>(): Promise<{ results: T[] }>
}

export interface D1Database {
  prepare(query: string): D1Stmt
  batch(statements: D1Stmt[]): Promise<D1Result[]>
}

export interface Env {
  DB: D1Database
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function randomToken(bytes = 32): string {
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  return btoa(String.fromCharCode(...buf)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function randomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const buf = new Uint8Array(12)
  crypto.getRandomValues(buf)
  return [...buf].map((b) => alphabet[b % alphabet.length]).join('')
}

export function readCookie(request: Request, name: string): string | null {
  const raw = request.headers.get('cookie') ?? ''
  const hit = raw.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name}=`))
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null
}

export function tokenCookie(value: string): string {
  return `fs_token=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`
}

export const PLANS: Record<number, { quota: number; days: number; label: string }> = {
  1: { quota: 5, days: 120, label: '单学期卡' },
  2: { quota: 12, days: 240, label: '双学期卡' },
  3: { quota: 5, days: 60, label: '单次导出' },
}
