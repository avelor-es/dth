import { test } from 'node:test'
import assert from 'node:assert/strict'
import en from '../locales/en.js'
import es from '../locales/es.js'
import { selectLastWords } from '../src/ceremony.js'

const REQUIRED_UI_KEYS = [
  'title', 'condemned', 'name', 'pid', 'born', 'age', 'memory', 'parent',
  'lastWords', 'departed', 'resisting', 'escalating', 'executed', 'rip',
  'silence', 'sendingIn', 'wellServed', 'mb',
]
const REQUIRED_UI_FUNCTIONS = ['notFound', 'portEmpty', 'noPerms', 'countdown']

for (const [name, locale] of [['en', en], ['es', es]]) {
  test(`${name}: all required ui string keys present`, () => {
    for (const key of REQUIRED_UI_KEYS) {
      assert.ok(key in locale.ui, `missing key: ${key}`)
      assert.equal(typeof locale.ui[key], 'string', `${key} must be a string`)
    }
  })

  test(`${name}: all required ui functions present`, () => {
    for (const key of REQUIRED_UI_FUNCTIONS) {
      assert.ok(key in locale.ui, `missing key: ${key}`)
      assert.equal(typeof locale.ui[key], 'function', `${key} must be a function`)
    }
  })

  test(`${name}: ui functions return strings`, () => {
    assert.equal(typeof locale.ui.notFound(1234), 'string')
    assert.equal(typeof locale.ui.portEmpty(3000), 'string')
    assert.equal(typeof locale.ui.noPerms(1234), 'string')
    assert.equal(typeof locale.ui.countdown('3'), 'string')
  })

  test(`${name}: lastWords.generic is a non-empty array of strings`, () => {
    assert.ok(Array.isArray(locale.lastWords.generic))
    assert.ok(locale.lastWords.generic.length > 0)
    for (const w of locale.lastWords.generic) {
      assert.equal(typeof w, 'string')
    }
  })

  test(`${name}: byProcess entries are arrays of strings`, () => {
    for (const [proc, words] of Object.entries(locale.lastWords.byProcess)) {
      assert.ok(Array.isArray(words), `${proc} must be an array`)
      assert.ok(words.length > 0, `${proc} must not be empty`)
      for (const w of words) {
        assert.equal(typeof w, 'string', `${proc} entry must be a string`)
      }
    }
  })
}

test('selectLastWords — unknown process uses generic pool', () => {
  const words = selectLastWords('unknownxyz', en)
  assert.ok(en.lastWords.generic.includes(words))
})

test('selectLastWords — known process can return process-specific words', () => {
  const nodePool = [...en.lastWords.byProcess.node, ...en.lastWords.generic]
  const words = selectLastWords('node', en)
  assert.ok(nodePool.includes(words))
})

test('selectLastWords — match is case-insensitive', () => {
  const pool = [...en.lastWords.byProcess.node, ...en.lastWords.generic]
  const words = selectLastWords('Node', en)
  assert.ok(pool.includes(words))
})
