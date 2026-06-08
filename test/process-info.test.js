import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseEtime, formatAge } from '../src/process-info.js'

test('parseEtime — MM:SS', () => {
  assert.equal(parseEtime('01:30'), 90)
  assert.equal(parseEtime('00:05'), 5)
  assert.equal(parseEtime('59:59'), 3599)
})

test('parseEtime — HH:MM:SS', () => {
  assert.equal(parseEtime('01:00:00'), 3600)
  assert.equal(parseEtime('02:30:15'), 9015)
})

test('parseEtime — DD-HH:MM:SS', () => {
  assert.equal(parseEtime('1-00:00:00'), 86400)
  assert.equal(parseEtime('2-03:04:05'), 2 * 86400 + 3 * 3600 + 4 * 60 + 5)
})

test('formatAge — seconds only', () => {
  assert.equal(formatAge(45), '45s')
})

test('formatAge — minutes and seconds', () => {
  assert.equal(formatAge(90), '1m 30s')
})

test('formatAge — hours minutes seconds', () => {
  assert.equal(formatAge(3661), '1h 1m 1s')
})

test('formatAge — days', () => {
  assert.equal(formatAge(86400 + 3661), '1d 1h 1m 1s')
})

test('formatAge — always includes seconds', () => {
  assert.match(formatAge(3600), /0s$/)
})
