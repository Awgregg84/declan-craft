// Two real pages find each other with a picture and a number, through a local copy of the meeting service, and play a mission together
// over a real direct connection, in real time (about two minutes). Needs the dev copy of the service: cd tools && npm install
// Run node build.mjs first, then: node dragons/test/pages.mjs [1|2] [dragon of the first] [dragon of the second]
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url), dir = path.dirname(new URL(import.meta.url).pathname), root = path.join(dir, '..', '..');
const { chromium } = require('/opt/node22/lib/node_modules/playwright'), { PeerServer } = require(path.join(root, 'tools', 'node_modules', 'peer'));
const mission = +(process.argv[2] || 2), first = process.argv[3] || 'sky', second = process.argv[4] || 'rain';
const html = fs.readFileSync(path.join(root, 'dist', 'site', 'dragons', 'index.html'), 'utf8').replace("navigator.serviceWorker.register('sw.js')", 'Promise.resolve()');
const server = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(html); }).listen(0), port = 9100 + Math.floor(Math.random() * 800); PeerServer({ port, host: '127.0.0.1', path: '/' });
let fails = 0; const errs = [], check = (name, ok, info) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || info === undefined ? '' : '  ' + JSON.stringify(info))); };
/* a pretend child: flies where the arrow points and holds the button that pulses, a little late */
const child = () => {
  const S = SPK.fly.s, I = SPK.fly.input, ui = SPK.ui, see = { arrow: null }, past = [], clamp = v => Math.max(-1, Math.min(1, v)); let t = 0, hold = 0;
  const arrow = ui.arrow, pulse = ui.pulse, step = SPK.fly.step; ui.arrow = p => { see.arrow = p; arrow(p); }; ui.pulse = (id, on) => { see[id] = on; pulse(id, on); };
  SPK.fly.step = dt => {
    if (FLYTEST.state === 'fly') {
      t += dt; past.push([t, see.arrow && see.arrow.slice(), see.power, see.slow]); while (past.length > 1 && past[1][0] <= t - 0.4) past.shift(); const [, to, power, slow] = past[0]; I.x = I.y = 0; I.flap = false;
      if (to) { const dx = to[0] - S.x, dz = to[2] - S.z, d = Math.hypot(dx, dz); let a = (Math.atan2(-dx, -dz) - S.yaw) % (Math.PI * 2); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; I.x = clamp(-a * 1.6); I.y = clamp((to[1] + 3 - S.y) / Math.max(d, 20) * 1.6); I.flap = d > 70 && Math.abs(a) < 0.5; }
      hold = power ? 1.6 : hold - dt; I.power = hold > 0 && !slow; I.slow = !!slow;
    } step(dt);
  };
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection'] });
  const open = async name => {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true }); await ctx.addInitScript(p => { window.DC_NET = { host: '127.0.0.1', port: p, secure: false, path: '/', key: 'peerjs', iceServers: [], mqtt: [] }; }, port);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); await p.goto('http://localhost:' + server.address().port + '/'); await p.waitForFunction(() => window.FLYTEST && FLYTEST.state === 'title', null, { timeout: 90000 }); await p.evaluate(() => { FLYTEST.scale = 0.1; FLYTEST.view = 0.15; }); await p.evaluate(child); return p;
  };
  const until = (p, f, ms = 20000, arg) => p.waitForFunction(f, arg, { timeout: ms, polling: 100 }).then(() => true, () => false), tell = p => p.evaluate(() => [FLYTEST.state, SPK.two.state, SPK.story.phase, SPK.story.count, SPK.herd.length, FLYTEST.error || '']);
  const [A, B] = await Promise.all([open('first'), open('second')]);
  await A.locator(`[data-tribe=${first}]`).tap(); await A.locator('#both').tap(); await A.locator('[data-do=r-open]').tap(); check('a room opens and shows a picture and a number', await until(A, () => SPK.two.state === 'open'), await tell(A));
  const [picture, number] = await A.evaluate(() => SPK.two.code); await B.locator('#both').tap(); await B.locator('[data-do=r-find]').tap(); await B.locator(`[data-do=r-pic][data-n="${picture}"]`).tap(); await B.locator(`[data-do=r-num][data-n="${number}"]`).tap();
  check('the other one finds it and asks to be let in', await until(B, () => SPK.two.state === 'asking') && await until(A, () => SPK.two.state === 'asked'), [await tell(A), await tell(B)]);
  await A.locator('[data-do=r-yes]').tap(); check('together', await until(A, () => SPK.two.on && FLYTEST.state === 'title') && await until(B, () => SPK.two.on && FLYTEST.state === 'title'));
  await B.locator(`[data-tribe=${second}]`).tap(); check('each sees the other one\'s dragon', await until(A, k => SPK.herd.length === 2 && SPK.herd[1].tribe === k && SPK.herd[1].shown, 20000, second) && await until(B, k => SPK.herd.length === 2 && SPK.herd[1].tribe === k && SPK.herd[1].shown, 20000, first), [await tell(A), await tell(B)]);
  await A.locator('#m' + mission).tap(); check('one taps a mission, both start', await until(B, n => FLYTEST.state === 'fly' && SPK.story.which === n, 20000, mission), await tell(B));
  const done = await Promise.all([A, B].map(p => until(p, () => FLYTEST.state === 'card', 180000))); check('both finish it', done[0] && done[1], [await tell(A), await tell(B)]);
  await B.context().close(); check('when the other one goes, the page goes on alone', await until(A, () => !SPK.two.on, 40000), await tell(A)); check('no script errors', !errs.length, errs.slice(0, 3));
  await browser.close(); server.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(1); });
