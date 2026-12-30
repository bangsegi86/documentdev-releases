// Windows, CI only: install the built app, publish a "newer" version on a
// local server, and update through the window like a user would.
import { _electron as electron } from 'playwright-core'
import { execFileSync, execSync } from 'node:child_process'
import { createReadStream, existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'

if (process.platform !== 'win32' || !process.env.CI) {
  console.log('skipped: installs the app, so it runs only on the Windows build machine')
  process.exit(0)
}
const NEXT = '99.0.0'
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const work = mkdtempSync(join(tmpdir(), 'docdev-update-'))
const target = join(work, 'app')
const exe = join(target, 'DocumentDev.exe')
const installed = () => {
  try {
    return execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Item '${exe}').VersionInfo.ProductVersion`]).toString().trim()
  } catch {
    return '(none)'
  }
}
const until = async (what, fn, ms) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 500))) if (await fn()) return ok(what)
  throw new Error(`timed out: ${what}`)
}
const ok = (what) => console.log(`  ✔ ${what}`)
const must = (what, cond, detail = '') => {
  if (!cond) throw new Error(`${what} ${detail}`)
  ok(what)
}

// The next version: the same app under a higher number.
execSync(`npx electron-builder --win nsis --publish never -c.extraMetadata.version=${NEXT} -c.directories.output=release-next`, { stdio: ['ignore', 'ignore', 'inherit'] })
must('latest.yml carries the release notes', /releaseNotes:/.test(readFileSync('release-next/latest.yml', 'utf8')))

const setup = readdirSync('release').find((f) => f.endsWith('-setup.exe'))
execFileSync(join('release', setup), ['/S', `/D=${target}`])
await until(`installed ${version}`, () => existsSync(exe) && installed().startsWith(version), 60_000)
const feedFile = join(target, 'resources', 'app-update.yml')
must('the app knows where its releases are', /documentdev-releases/.test(readFileSync(feedFile, 'utf8')))

const server = createServer((req, res) => {
  const file = join('release-next', basename(decodeURIComponent(new URL(req.url, 'http://x').pathname)))
  if (!existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { 'content-length': statSync(file).size })
  createReadStream(file).pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
writeFileSync(feedFile, `provider: generic\nurl: http://127.0.0.1:${server.address().port}/\nupdaterCacheDirName: documentdev-updater-test\n`)

const app = await electron.launch({ executablePath: exe, args: ['--no-sandbox', '--lang=ko', `--user-data-dir=${join(work, 'ud')}`] })
const win = await app.firstWindow()
await win.waitForSelector('.ProseMirror')
await win.waitForSelector(`.update-bar:has-text("${NEXT}")`, { timeout: 30_000 })
ok('asks about the new version by itself')
await win.click('.ProseMirror')
await win.keyboard.type('저장하지 않은 글')
await win.click('.update-actions button:text-is("업데이트")')
await win.waitForSelector('.update-actions button:text-is("다시 시작")', { timeout: 120_000 })
ok('downloaded, and asks before restarting')

// Unsaved work: cancelling the question must cancel the restart too.
await app.evaluate(({ dialog }) => {
  globalThis.answer = 2
  dialog.showMessageBoxSync = () => globalThis.answer
})
await win.click('.update-actions button:text-is("다시 시작")')
await win.waitForTimeout(4000)
must('Cancel keeps the app and the text', (await win.textContent('.ProseMirror')).includes('저장하지 않은 글') && installed().startsWith(version))

const pid = app.process().pid
await app.evaluate(() => (globalThis.answer = 1))
const gone = app.waitForEvent('close', { timeout: 30_000 })
await win.click('.update-actions button:text-is("다시 시작")').catch(() => {})
await gone
await until(`updated to ${NEXT}`, () => installed().startsWith(NEXT), 120_000)
const running = () => execSync('tasklist /FI "IMAGENAME eq DocumentDev.exe" /FO CSV /NH').toString()
await until('the new version started by itself', () => running().includes('DocumentDev.exe') && !running().includes(`"${pid}"`), 60_000)
execSync('taskkill /F /IM DocumentDev.exe')
console.log('\nUPDATE TEST PASSED')
process.exit(0)
