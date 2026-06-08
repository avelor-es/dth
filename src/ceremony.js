import { getProcessInfo } from './process-info.js'

const sleep = ms => new Promise(r => setTimeout(r, ms))

const c = {
  bold:  s => `\x1b[1m${s}\x1b[0m`,
  dim:   s => `\x1b[2m${s}\x1b[0m`,
  red:   s => `\x1b[31m${s}\x1b[0m`,
  gray:  s => `\x1b[90m${s}\x1b[0m`,
  reset: '\x1b[0m',
}

const W = 46
const line  = c.dim('  ' + '─'.repeat(W))
const dline = c.dim('  ' + '═'.repeat(W))

function pad(label, value, labelWidth = 10) {
  return `  ${c.dim(label.padEnd(labelWidth))}  ${value}`
}

export function selectLastWords(processName, locale) {
  const { generic, byProcess } = locale.lastWords
  const key = Object.keys(byProcess).find(k =>
    processName.toLowerCase().includes(k)
  )
  const pool = key
    ? [...(byProcess[key]), ...generic]
    : generic
  return pool[Math.floor(Math.random() * pool.length)]
}

function renderTombstone(info, t) {
  const name   = info.name.slice(0, 13)
  const pidStr = String(info.pid)
  const age    = info.ageFormatted

  const nameRow  = name.padStart(Math.floor((13 + name.length) / 2)).padEnd(13)
  const pidRow   = pidStr.padStart(Math.floor((13 + pidStr.length) / 2)).padEnd(13)
  const ageRow   = age.padStart(Math.floor((13 + age.length) / 2)).padEnd(13)
  const ripRow   = t.ui.rip.padStart(Math.floor((13 + t.ui.rip.length) / 2)).padEnd(13)

  const ws = t.ui.wellServed
  const wsRow = ws.padStart(Math.ceil((13 + ws.length) / 2)).padEnd(13)

  return [
    '',
    `        ┌───────────────┐`,
    `        │               │`,
    `        │ ${ripRow} │`,
    `        │               │`,
    `        │ ${nameRow} │`,
    `        │ ${pidRow} │`,
    `        │               │`,
    `        │ ${ageRow} │`,
    `        │ ${c.dim(wsRow)} │`,
    `        └───────┬───────┘`,
    `                │`,
    '',
  ].join('\n')
}

async function animateBar(label, durationMs, pid) {
  const W = 22
  const pollMs = 120
  const ticks = durationMs / pollMs
  let dead = false

  for (let i = 0; i <= ticks; i++) {
    try { process.kill(pid, 0) } catch { dead = true }

    const filled = dead ? W : Math.round((i / ticks) * W)
    const bar = '█'.repeat(Math.min(filled, W)) + c.dim('░'.repeat(Math.max(W - filled, 0)))
    if (process.stdout.clearLine) {
      process.stdout.clearLine(0)
      process.stdout.cursorTo(0)
    } else {
      process.stdout.write('\r')
    }
    process.stdout.write(`  [${bar}]  ${label}`)

    if (dead || i === ticks) break
    await sleep(pollMs)
  }
  process.stdout.write('\n')
  return dead
}

async function isDead(pid) {
  try { process.kill(pid, 0); return false } catch { return true }
}

export async function runCeremony(pid, locale) {
  const info = getProcessInfo(pid)

  if (!info) {
    console.error(`\n  ${locale.ui.notFound(pid)}\n`)
    process.exit(1)
  }

  const words = selectLastWords(info.name, locale)

  // ── Header ────────────────────────────────────────────
  console.log('')
  console.log(dline)
  console.log(`  ${c.bold(locale.ui.title)}`)
  console.log(dline)
  await sleep(700)

  // ── Condemned info ────────────────────────────────────
  console.log('')
  console.log(`  ${c.dim(locale.ui.condemned + ':')}`)
  console.log('')
  console.log(pad(locale.ui.name,   c.bold(info.name)))
  console.log(pad(locale.ui.pid,    String(info.pid)))
  console.log(pad(locale.ui.born,   info.born))
  console.log(pad(locale.ui.age,    c.bold(info.ageFormatted)))
  console.log(pad(locale.ui.memory, `${info.memoryMb} ${locale.ui.mb}`))
  if (info.parentName) {
    console.log(pad(locale.ui.parent, `${info.parentName} (${info.ppid})`))
  }
  console.log('')
  await sleep(1400)

  // ── Last words ────────────────────────────────────────
  console.log(line)
  console.log('')
  console.log(`  ${c.dim(locale.ui.lastWords + ':')}`)
  console.log('')
  console.log(`    ${c.bold('"' + words + '"')}`)
  console.log('')
  await sleep(2200)

  // ── Countdown ─────────────────────────────────────────
  console.log(line)
  console.log('')
  process.stdout.write(`  ${locale.ui.sendingIn}  `)
  for (const n of ['3', '2', '1']) {
    process.stdout.write(c.bold(locale.ui.countdown(n)) + '  ')
    await sleep(950)
  }
  process.stdout.write('\n')
  console.log('')
  await sleep(300)

  // ── SIGTERM ───────────────────────────────────────────
  try {
    process.kill(pid, 'SIGTERM')
  } catch (err) {
    if (err.code === 'EPERM') {
      console.error(`\n  ${locale.ui.noPerms(pid)}\n`)
      process.exit(1)
    }
    if (err.code === 'ESRCH') {
      console.error(`\n  ${locale.ui.notFound(pid)}\n`)
      process.exit(1)
    }
  }

  const departedPeacefully = await animateBar(locale.ui.departed, 5000, pid)
  await sleep(800)

  // ── SIGKILL (if needed) ───────────────────────────────
  if (!departedPeacefully) {
    console.log('')
    console.log(`  ${c.dim(locale.ui.resisting)}`)
    await sleep(900)
    console.log(`  ${c.red(locale.ui.escalating)}`)
    await sleep(700)
    console.log('')

    try { process.kill(pid, 'SIGKILL') } catch { /* already dead */ }

    await animateBar(locale.ui.executed, 2000, pid)
    await sleep(800)
  }

  // ── Tombstone ─────────────────────────────────────────
  console.log(line)
  console.log(renderTombstone(info, locale))
  await sleep(900)

  // ── Silence ───────────────────────────────────────────
  console.log(line)
  console.log('')
  process.stdout.write(`  ${c.dim(locale.ui.silence)}`)
  await sleep(400)
  for (let i = 0; i < 3; i++) {
    await sleep(700)
    process.stdout.write(c.dim('  .'))
  }
  await sleep(1200)
  console.log('\n')
}
