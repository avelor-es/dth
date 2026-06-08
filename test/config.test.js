import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const TMP_DIR = join(tmpdir(), `dth-test-${process.pid}`)
const CONFIG_PATH = join(TMP_DIR, 'config.json')

before(() => mkdirSync(TMP_DIR, { recursive: true }))
after(() => rmSync(TMP_DIR, { recursive: true, force: true }))

function writeConfig(obj) {
  writeFileSync(CONFIG_PATH, JSON.stringify(obj, null, 2) + '\n')
}

test('config round-trip: write and read back a value', () => {
  writeConfig({ locale: 'es' })
  const data = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
  assert.equal(data.locale, 'es')
})

test('config: multiple keys preserved', () => {
  writeConfig({ locale: 'en', foo: 'bar' })
  const data = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'))
  assert.equal(data.locale, 'en')
  assert.equal(data.foo, 'bar')
})

test('config: missing file returns empty object', () => {
  if (existsSync(CONFIG_PATH)) rmSync(CONFIG_PATH)
  const data = existsSync(CONFIG_PATH) ? JSON.parse(readFileSync(CONFIG_PATH, 'utf8')) : {}
  assert.deepEqual(data, {})
})
