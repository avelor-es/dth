import { execSync } from 'child_process'
import { basename } from 'path'

export function getProcessInfo(pid) {
  try {
    const out = execSync(
      `ps -p ${pid} -o rss=,ppid=,etime=,command= 2>/dev/null`,
      { encoding: 'utf8' }
    ).trim()

    if (!out) return null

    const parts = out.trim().split(/\s+/)
    const rssKb = parseInt(parts[0]) || 0
    const ppid = parseInt(parts[1]) || 0
    const etime = parts[2] || '0:00'
    const name = basename(parts[3] || '') || String(pid)

    const ageSeconds = parseEtime(etime)
    const memoryMb = Math.round(rssKb / 1024)
    const born = new Date(Date.now() - ageSeconds * 1000)

    let parentName = ''
    try {
      parentName = execSync(
        `ps -p ${ppid} -o comm= 2>/dev/null`,
        { encoding: 'utf8' }
      ).trim()
    } catch { /* ignore */ }

    return {
      pid,
      name,
      memoryMb,
      ppid,
      parentName,
      ageSeconds,
      ageFormatted: formatAge(ageSeconds),
      born: born.toISOString().replace('T', ' ').slice(0, 19),
    }
  } catch {
    return null
  }
}

export function findPidByPort(port) {
  try {
    const out = execSync(
      `lsof -ti tcp:${port} 2>/dev/null`,
      { encoding: 'utf8' }
    ).trim()
    const first = out.split('\n')[0]
    const pid = parseInt(first)
    return isNaN(pid) ? null : pid
  } catch {
    return null
  }
}

export function parseEtime(etime) {
  const parts = etime.split(':')
  if (parts.length === 3) {
    const [dhPart, min, sec] = parts
    const [day, hour] = dhPart.includes('-')
      ? dhPart.split('-').map(Number)
      : [0, Number(dhPart)]
    return day * 86400 + hour * 3600 + Number(min) * 60 + Number(sec)
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1])
  }
  return 0
}

export function formatAge(seconds) {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const parts = []
  if (d > 0) parts.push(`${d}d`)
  if (h > 0) parts.push(`${h}h`)
  if (m > 0) parts.push(`${m}m`)
  parts.push(`${s}s`)
  return parts.join(' ')
}
