// Filme la démo image par image : node outils/film.mjs vertical | horizontal
// Le serveur doit tourner (npm run dev). Résultat dans videos/.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const format = process.argv[2] ?? 'vertical', vertical = format === 'vertical';
const IPS = 30, taille = vertical ? { width: 540, height: 960 } : { width: 1280, height: 720 }, echelle = vertical ? 2 : 1.5;
mkdirSync('videos', { recursive: true });

const nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: taille, deviceScaleFactor: echelle });
p.on('pageerror', (e) => console.log('ERREUR', e.message));
await p.goto('http://localhost:4340/?film');
await p.waitForFunction(() => window.film);
await p.addStyleTag({ content: `
  #hero { visibility: hidden; }
  #legende { position: fixed; z-index: 2147483647; left: 50%; top: ${vertical ? 96 : 84}px; transform: translateX(-50%); background: #fff; color: #171a20; font-weight: 500; font-size: ${vertical ? 25 : 26}px; line-height: 1.2; padding: 12px 20px; border-radius: 4px; text-align: center; width: max-content; white-space: nowrap; border: 0; margin: 0; inset-block-end: auto; inset-inline-end: auto; }
  #doigt { position: fixed; z-index: 2147483647; width: 30px; height: 30px; margin: -15px; border-radius: 50%; background: rgb(255 255 255 / .6); border: 2px solid #171a20; padding: 0; inset: 0 auto auto 0; }
  #legende, #fin, #doigt { pointer-events: none; }
  #fin { position: fixed; inset: 0; z-index: 2147483646; background: #fff; color: #5c5e62; display: grid; place-content: center; justify-items: center; gap: 12px; text-align: center; opacity: 0; width: 100%; height: 100%; max-width: none; max-height: none; border: 0; font-size: 22px; line-height: 30px; }
  #fin b { font-size: 40px; line-height: 48px; font-weight: 500; color: #171a20; }
` });
await p.evaluate(() => {
  for (const id of ['fin', 'legende', 'doigt']) { const d = document.createElement('div'); d.id = id; d.popover = 'manual'; document.body.append(d); d.showPopover(); }
  document.getElementById('fin').innerHTML = '<b>Arona Boye</b><span>Salle de cinéma en 3D</span><span>Démo, salle et film fictifs</span>';
  window.souris = [innerWidth * 0.5, innerHeight * 0.62];
});

const sortie = `videos/salle-cinema-${format}.mp4`;
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(IPS), '-c:v', 'mjpeg', '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest',
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-movflags', '+faststart', sortie], { stdio: ['pipe', 'inherit', 'inherit'] });

let n = 0, souris = await p.evaluate(() => window.souris);
async function image() {
  await p.evaluate(([dt, x, y]) => {
    document.getElementById('doigt').style.transform = `translate(${x}px, ${y}px) scale(${window.appui ? 0.75 : 1})`;
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = Number(a.currentTime ?? 0) + dt * 1000; }
    film.image(dt);
  }, [1 / IPS, ...souris]);
  const j = await p.screenshot({ type: 'jpeg', quality: 95 });
  if (!ff.stdin.write(j)) await new Promise((r) => ff.stdin.once('drain', r));
  n++;
}
const doux = (t) => t * t * (3 - 2 * t);
async function attendre(s, parImage) { const N = Math.round(s * IPS); for (let i = 1; i <= N; i++) { if (parImage) await parImage(doux(i / N)); await image(); } }
async function aller(x, y, s = 0.7) {
  const [x0, y0] = souris;
  await attendre(s, async (t) => { souris = [x0 + (x - x0) * t, y0 + (y - y0) * t]; await p.mouse.move(...souris); });
}
async function appuyer() {
  await p.evaluate(() => (window.appui = true)); await attendre(0.1);
  await p.mouse.click(...souris);
  await p.evaluate(() => (window.appui = false)); await attendre(0.1);
}
async function bouton(sel, s = 0.6) { const b = await p.locator(sel).boundingBox(); await aller(b.x + b.width / 2, b.y + b.height / 2, s); await appuyer(); }
const dire = (t) => p.evaluate((t) => { const l = document.getElementById('legende'); l.textContent = t; l.style.visibility = t ? 'visible' : 'hidden'; }, t);
const siege = (rang, place) => p.evaluate(([r, n]) => film.ecran(film.sieges.find((s) => s.rang === r && s.place === n)), [rang, place]);
async function regarder(dx, dy, s) {
  await p.mouse.move(...souris); await p.mouse.down(); const [x0, y0] = souris;
  await attendre(s, async (t) => { souris = [x0 + dx * t, y0 + dy * t]; await p.mouse.move(...souris); });
  await p.mouse.up();
}
const L = taille.width, H = taille.height;

// 1. La salle
if (vertical) await p.evaluate(() => (film.scene.zoom = 1.14));
await dire('Vois ta place avant la séance');
await attendre(1.6);
await aller(...(await siege(3, 4)), 0.6); await attendre(0.6);
await aller(...(await siege(8, 13)), 0.6); await attendre(0.5);
// 2. Les bonnes places, à quatre
await dire('Où est-ce qu\'on voit le mieux ?');
await bouton('#bonnes', 0.6); await attendre(1.3);
await dire('On vient à quatre');
await bouton('#plus', 0.6); await appuyer(); await attendre(0.4);
await bouton('#trouver', 0.6);
await attendre(3.2);
// 3. La personne de devant
await dire('Et si quelqu\'un s\'assoit devant toi ?');
await bouton('[data-devant=moyen]', 0.6); await attendre(0.9);
await bouton('[data-devant=grand]', 0.4); await attendre(1.1);
await bouton('[data-devant=foulard]', 0.4); await dire('Aïe, un foulard de fête'); await attendre(1.8);
// 4. Le film
await dire('Lance le film');
await bouton('#seance', 0.6); await attendre(5.2);
await p.evaluate(() => (film.scene.film.temps = 11)); await attendre(2.2);
await bouton('[data-devant=personne]', 0.6); await dire('Ouf, personne devant'); await attendre(2.4);
// 5. Regarder autour
await dire('Regarde autour de toi');
await aller(L * 0.35, H * 0.4, 0.4);
await regarder(L * 0.5, 0, 1.2); await attendre(0.9); await regarder(-L * 0.5, 0, 1.1);
await p.evaluate(() => (film.scene.film.temps = 23)); await dire(''); await attendre(2.6);
// 6. Le billet
await dire('Le QR du billet rouvre ta vue');
await bouton('#prendre', 0.6);
await p.evaluate(() => { for (const id of ['legende', 'doigt']) { const d = document.getElementById(id); d.hidePopover(); d.showPopover(); } });
await attendre(2.6);
await p.evaluate(() => document.getElementById('billet').close());
// 7. Fin
await dire('');
await p.evaluate(() => (document.getElementById('doigt').style.display = 'none'));
await attendre(0.35, (t) => p.evaluate((t) => (document.getElementById('fin').style.opacity = t), t));
await attendre(2.2);

ff.stdin.end(); await new Promise((r) => ff.on('close', r));
await nav.close();
console.log(sortie, (n / IPS).toFixed(1), 's');
