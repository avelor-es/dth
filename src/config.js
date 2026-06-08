import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'

const CONFIG_DIR = join(homedir(), '.config', 'dth')
const CONFIG_PATH = join(CONFIG_DIR, 'config.json')

export function getConfig() {
  if (!existsSync(CONFIG_PATH)) return {}
  try {
    return JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
  } catch {
    return {}
  }
}

export function setConfig(key, value) {
  mkdirSync(CONFIG_DIR, { recursive: true })
  const current = getConfig()
  current[key] = value
  writeFileSync(CONFIG_PATH, JSON.stringify(current, null, 2) + '\n')
}

export function getLocale() {
  const config = getConfig()
  if (config.locale) return config.locale
  const lang = process.env.LANG || process.env.LC_ALL || ''
  if (lang.toLowerCase().startsWith('es')) return 'es'
  return 'en'
}

export function handleConfig(args) {
  const [sub, key, value] = args

  if (!sub || sub === 'list') {
    const config = getConfig()
    const locale = getLocale()
    console.log('')
    console.log('  ~/.config/dth/config.json')
    console.log('')
    if (Object.keys(config).length === 0) {
      console.log('  (empty — using defaults)')
    } else {
      for (const [k, v] of Object.entries(config)) {
        console.log(`  ${k.padEnd(12)} ${v}`)
      }
    }
    console.log('')
    console.log(`  effective locale: ${locale}`)
    console.log('')
    return
  }

  if (sub === 'set') {
    if (!key || !value) {
      console.error('  Usage: dth config set <key> <value>')
      process.exit(1)
    }
    setConfig(key, value)
    console.log(`  ${key} = ${value}`)
    return
  }

  if (sub === 'get') {
    if (!key) {
      console.error('  Usage: dth config get <key>')
      process.exit(1)
    }
    const config = getConfig()
    if (key in config) {
      console.log(`  ${config[key]}`)
    } else {
      console.log('  (not set)')
    }
    return
  }

  console.error(`  Unknown config subcommand: ${sub}`)
  process.exit(1)
}
