import { getLocale, handleConfig } from './config.js'
import { findPidByPort } from './process-info.js'
import { runCeremony } from './ceremony.js'

const HELP = `
  @avelor/dth — RFC 9401 compliant process termination

  Usage:
    dth <pid>                   Terminate process by PID
    dth --port <port>           Terminate process by port
    dth config set <key> <val>  Persist a configuration value
    dth config get <key>        Read a configuration value
    dth config                  List all configuration

  Examples:
    dth 3847
    dth --port 3000
    dth config set locale es
    dth config get locale

  Supported locales: en, es
  RFC: https://datatracker.ietf.org/doc/html/rfc9401
`

export async function run(args) {
  if (!args.length || args[0] === '--help' || args[0] === '-h') {
    console.log(HELP)
    return
  }

  if (args[0] === 'config') {
    handleConfig(args.slice(1))
    return
  }

  let pid

  if (args[0] === '--port' || args[0] === '-p') {
    const port = args[1]
    if (!port) {
      console.error('  Usage: dth --port <port>')
      process.exit(1)
    }
    const portNum = parseInt(port, 10)
    if (isNaN(portNum) || portNum < 1 || portNum > 65535 || String(portNum) !== port.trim()) {
      console.error(`\n  Invalid port: ${port}. Must be a number between 1 and 65535.\n`)
      process.exit(1)
    }
    pid = findPidByPort(portNum)
    if (!pid) {
      const localeName = getLocale()
      const locale = await loadLocale(localeName)
      console.error(`\n  ${locale.ui.portEmpty(port)}\n`)
      process.exit(1)
    }
  } else if (/^\d+$/.test(args[0])) {
    pid = parseInt(args[0])
  } else {
    console.error(`\n  Unknown argument: ${args[0]}\n`)
    console.log(HELP)
    process.exit(1)
  }

  const localeName = getLocale()
  const locale = await loadLocale(localeName)
  await runCeremony(pid, locale)
}

async function loadLocale(name) {
  try {
    const mod = await import(`../locales/${name}.js`)
    return mod.default
  } catch {
    const mod = await import('../locales/en.js')
    return mod.default
  }
}
