#!/usr/bin/env node
/**
 * 批量生成核销码
 *
 * 用法：node scripts/gen-codes.mjs [数量]
 * 产出：
 *   1. 可直接粘进 D1 Console 的 INSERT 语句  -> out/codes-insert.sql
 *   2. 可分商品上传到爱发电卡密池的纯文本      -> out/codes-<档位>.txt
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

const COUNT = Number(process.argv[2] ?? 100)

// 与 functions/_shared.ts 的 PLANS 保持一致
const PLANS = [
  { planType: 1, prefix: 'T', label: '单学期卡', file: 'codes-term.txt' },
  { planType: 2, prefix: 'Y', label: '双学期卡', file: 'codes-year.txt' },
  { planType: 3, prefix: 'S', label: '单次导出', file: 'codes-single.txt' },
]

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 去掉 0 O 1 I 等易混字符

function code(prefix) {
  const buf = randomBytes(9)
  let s = prefix
  for (const b of buf) s += ALPHABET[b % ALPHABET.length]
  return `${s.slice(0, 5)}-${s.slice(5)}` // 形如 T7M2K-9XQPB
}

const now = Date.now()
const batchOf = (planType) => `${new Date(now).toISOString().slice(0, 10).replace(/-/g, '')}-P${planType}`

mkdirSync('out', { recursive: true })

const rows = []
for (const plan of PLANS) {
  const list = new Set()
  while (list.size < COUNT) list.add(code(plan.prefix))
  const arr = [...list]
  const batch = batchOf(plan.planType)
  writeFileSync(`out/${plan.file}`, arr.join('\n') + '\n')

  for (const c of arr) {
    rows.push(
      `INSERT INTO redeem_codes (id, code, batch, plan_type, status, created_at) VALUES ('${crypto.randomUUID()}', '${c}', '${batch}', ${plan.planType}, 0, ${now});`,
    )
  }
  console.log(`${plan.label}\t${arr.length} 个\t已写入 out/${plan.file}`)
}

writeFileSync('out/codes-insert.sql', `-- 生成于 ${new Date(now).toISOString()}\n` + rows.join('\n') + '\n')
console.log(`\n共 ${rows.length} 条 INSERT -> out/codes-insert.sql`)
