// Puts the dragon missions together: dragons/src/* and dragons/site/* -> dist/site/dragons/, a page of its own on the website
// with its own Home Screen icon and offline helper. The main build.mjs runs this; on its own: node dragons/build.mjs
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const dir = path.dirname(new URL(import.meta.url).pathname);
const ALL = ['core.js', 'bay.js', 'land.js', 'dragon.js', 'breath.js', 'things.js', 'sound.js', 'net.js', 'sky.js', 'deep.js', 'army.js', 'rocks.js', 'cave.js', 'life.js', 'music.js', 'fly.js', 'together.js', 'voices.js', 'scene.js', 'story.js', 'acts.js', 'help.js', 'gear.js', 'a12.js', 'm3.js', 'a3.js', 'm4.js', 'a4.js', 'm5.js', 'a5.js', 'm6.js', 'a6.js', 'moon.js', 'edge.js', 'rings.js', 'finds.js', 'photo.js', 'snow.js', 'seek.js', 'village.js', 'stars.js', 'book.js', 'start.js'];
export const PARTS = ALL.filter(f => f === 'net.js' || fs.existsSync(path.join(dir, 'src', f)));   // (parts that are still being made are simply left out)
const ICONS = ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
/* the connection between two iPads is the game's own (src/js/12n-net.js), word for word; only a few names come out of it */
const net = () => `/* ===== The connection between two iPads: Declan-craft's own src/js/12n-net.js ===== */
(function () {
  'use strict'; const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
${fs.readFileSync(path.join(dir, '..', 'src', 'js', '12n-net.js'), 'utf8').trim()}
  window.SPK.net = { Signal, Link, randomId, netCheck, cfg: NET_CFG };
})();
`;
const src = f => (f === 'net.js' ? net() : fs.readFileSync(path.join(dir, 'src', f), 'utf8'));
const once = (text, a, b) => { if (text.split(a).length !== 2) throw new Error('dragons: not exactly once: ' + a); return text.replace(a, () => b); };

export function buildDragons(out = path.join(dir, '..', 'dist', 'site', 'dragons')) {
  const code = PARTS.map(f => src(f).trim()).join('\n\n');
  for (const f of PARTS) new Function(src(f));   // (a typing mistake shows here, with the name of the file)
  if (/<\/script/i.test(code)) throw new Error('dragons: script close tag inside JS');
  const man = JSON.parse(fs.readFileSync(path.join(dir, 'site', 'manifest.webmanifest'), 'utf8'));
  const head = [
    `<meta name="description" content="${man.description}">`,
    '<meta name="robots" content="noindex">',
    '<link rel="manifest" href="manifest.webmanifest">',
    '<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">',
    '<link rel="apple-touch-icon" href="apple-touch-icon.png">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    `<meta name="apple-mobile-web-app-title" content="${man.short_name}">`,
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  ].join('\n') + '\n';
  const tail = `<script>
/* the offline copy; the music follows a little later, one file after the other, when the game itself is ready. And a page that was left open notices when a newer one is online: it opens itself again as soon as only the book is there (start.js, renew) */
if ('serviceWorker' in navigator) window.addEventListener('load', function () {
  var S = navigator.serviceWorker, mine = 'dragon-missions-__MINE__', ask = function () { S.getRegistration().then(function (r) { return r && r.update(); }).catch(function () {}); };
  function look() { caches.keys().then(function (k) { k = k.filter(function (x) { return x.indexOf('dragon-missions-') === 0; }); if (k.length && k.indexOf(mine) < 0 && window.FLYTEST && FLYTEST.renew) FLYTEST.renew(true); }).catch(function () {}); }
  S.addEventListener('controllerchange', function () { setTimeout(look, 2500); setTimeout(look, 9000); });   /* (a moment later: the older copy is just being cleared away) */
  S.register('sw.js').then(function () { return S.ready; }).then(function (r) { setTimeout(function () { if (r.active) r.active.postMessage('keep the music'); }, 20000); }).catch(function () {});
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ask(); }); window.addEventListener('online', ask);
});
</script>
`;
  let html = once(src('page.html'), '/*@CODE@*/', code);
  html = once(html, '<style>\n', head + '<style>\n');
  html = once(html, '</body>\n</html>', tail + '</body>\n</html>');
  const bad = [...html].findIndex(ch => ch.charCodeAt(0) > 126 || (ch.charCodeAt(0) < 32 && ch !== '\n' && ch !== '\t'));
  if (bad >= 0) throw new Error('dragons: non-ASCII at ' + bad + ' ' + JSON.stringify(html.slice(bad - 40, bad + 40)));
  const hash = crypto.createHash('sha256').update(html);
  for (const i of ICONS) hash.update(fs.readFileSync(path.join(dir, 'site', i)));
  const sounds = path.join(dir, 'audio'), audio = fs.existsSync(sounds) ? fs.readdirSync(sounds).filter(f => /\.(mp3|m4a)$/.test(f)).sort() : [], heard = crypto.createHash('sha256');
  for (const f of audio) heard.update(f).update(fs.readFileSync(path.join(sounds, f)));
  const mine = hash.digest('hex').slice(0, 12); html = once(html, '__MINE__', mine);   // (the number of this version: worked out before it is written into the page itself)
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), html);
  fs.writeFileSync(path.join(out, 'sw.js'), fs.readFileSync(path.join(dir, 'site', 'sw.js'), 'utf8').replace('__VERSION__', mine).replace('__SOUNDS__', heard.digest('hex').slice(0, 12)).replace('__AUDIO__', JSON.stringify(audio.map(f => 'audio/' + f))));
  if (audio.length) { fs.mkdirSync(path.join(out, 'audio')); for (const f of audio) fs.copyFileSync(path.join(sounds, f), path.join(out, 'audio', f)); }
  fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify(man, null, 2) + '\n');
  for (const i of ICONS) fs.copyFileSync(path.join(dir, 'site', i), path.join(out, i));
  console.log('site/dragons/', (html.length / 1024).toFixed(1) + ' KB', audio.length + ' sound files', (audio.reduce((n, f) => n + fs.statSync(path.join(sounds, f)).size, 0) / 1048576).toFixed(1) + ' MB');
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(dir, 'build.mjs')) buildDragons();
