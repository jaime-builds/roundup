// Doorman header login. Run: npm test (in backend/)
//
// The trusted-proxy check lives in frontend/nginx.conf (Remote-User is blanked
// unless the request came from Caddy). These tests cover the backend's half:
// the header must name exactly HEADER_AUTH_USER, and that user must exist.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roundup-test-'))
process.env.DB_PATH = path.join(dir, 'test.db')
process.env.HEADER_AUTH_USER = 'admin'
process.env.HEADER_AUTH_LOGOUT_URL = 'https://doorman.local.jaime.build/logout'

type App = Awaited<ReturnType<typeof import('../src/server').buildServer>>
let app: App

before(async () => {
  const repo = await import('../src/repo')
  repo.createUser('admin', 'admin-password', 'admin')
  repo.createUser('member1', 'member-password', 'member')
  const { buildServer } = await import('../src/server')
  app = await buildServer()
  await app.ready()
})

after(async () => {
  await app.close()
  ;(await import('../src/db')).db.close() // Windows won't delete an open file
  fs.rmSync(dir, { recursive: true, force: true })
})

const me = (headers: Record<string, string> = {}) => app.inject({ method: 'GET', url: '/auth/me', headers })

test('the configured user is signed in by header', async () => {
  const res = await me({ 'remote-user': 'admin' })
  assert.equal(res.statusCode, 200)
  const body = res.json()
  assert.equal(body.user.username, 'admin')
  assert.equal(body.via, 'header')
  assert.equal(body.logoutUrl, 'https://doorman.local.jaime.build/logout')
})

test('the header works on /api routes too', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/projects', headers: { 'remote-user': 'admin' } })
  assert.equal(res.statusCode, 200)
})

test('any other username is refused, even one that exists', async () => {
  for (const value of ['member1', 'Admin', 'admin ', '', 'nobody']) {
    assert.equal((await me({ 'remote-user': value })).statusCode, 401, JSON.stringify(value))
  }
})

test('no header and no cookie is 401', async () => {
  assert.equal((await me()).statusCode, 401)
})

test('password login still works and reports via password', async () => {
  const login = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { username: 'member1', password: 'member-password' },
  })
  assert.equal(login.statusCode, 200)
  const cookie = login.cookies.find((c) => c.name === 'roundup_token')
  assert.ok(cookie)
  const res = await me({ cookie: `roundup_token=${cookie.value}` })
  assert.equal(res.statusCode, 200)
  const body = res.json()
  assert.equal(body.user.username, 'member1')
  assert.equal(body.via, 'password')
  assert.equal(body.logoutUrl, null)
})

test('a bad cookie falls back to the header', async () => {
  const res = await me({ cookie: 'roundup_token=not-a-jwt', 'remote-user': 'admin' })
  assert.equal(res.statusCode, 200)
  assert.equal(res.json().via, 'header')
})
