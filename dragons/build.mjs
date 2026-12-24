// Puts the dragon missions together: dragons/src/* and dragons/site/* -> dist/site/dragons/, a page of its own on the website
// with its own Home Screen icon and offline helper. The main build.mjs runs this; on its own: node dragons/build.mjs
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const dir = path.dirname(new URL(import.meta.url).pathname);
export const PARTS = ['core.js', 'bay.js', 'land.js', 'dragon.js', 'breath.js', 'things.js', 'sound.js', 'net.js', 'fly.js', 'together.js', 'story.js', 'start.js'];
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
if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
</script>
`;
  let html = once(src('page.html'), '/*@CODE@*/', code);
  html = once(html, '<style>\n', head + '<style>\n');
  html = once(html, '</body>\n</html>', tail + '</body>\n</html>');
  const bad = [...html].findIndex(ch => ch.charCodeAt(0) > 126 || (ch.charCodeAt(0) < 32 && ch !== '\n' && ch !== '\t'));
  if (bad >= 0) throw new Error('dragons: non-ASCII at ' + bad + ' ' + JSON.stringify(html.slice(bad - 40, bad + 40)));
  const hash = crypto.createHash('sha256').update(html);
  for (const i of ICONS) hash.update(fs.readFileSync(path.join(dir, 'site', i)));
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), html);
  fs.writeFileSync(path.join(out, 'sw.js'), fs.readFileSync(path.join(dir, 'site', 'sw.js'), 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)));
  fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify(man, null, 2) + '\n');
  for (const i of ICONS) fs.copyFileSync(path.join(dir, 'site', i), path.join(out, i));
  console.log('site/dragons/', (html.length / 1024).toFixed(1) + ' KB');
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(dir, 'build.mjs')) buildDragons();
