// Captures de contrôle : node outils/vue.mjs <dossier>
import { chromium } from 'playwright-core';
const dossier = process.argv[2] ?? 'videos';
const nav = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 1440, height: 810 } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600)));
p.on('pageerror', (e) => console.log('ERREUR', e.message));
const avancer = (s) => p.evaluate((s) => { for (let i = 0; i < s * 10; i++) film.image(0.1); }, s);
const photo = async (n) => { await avancer(0.1); await p.waitForTimeout(450); await p.evaluate(() => film.image(0)); await p.screenshot({ path: `${dossier}/${n}.png` }); };
const ouvrir = async (hash = '') => { await p.goto(`http://localhost:4340/?film${hash}`); await p.reload(); await p.waitForFunction(() => window.film); await avancer(4); };
const viser = async (rang, place) => { const [x, y] = await p.evaluate(([r, n]) => film.ecran(film.sieges.find((s) => s.rang === r && s.place === n)), [rang, place]); await p.mouse.move(x, y); };

await ouvrir(); await photo('d-0');
await viser(8, 9); await photo('d-1');
await p.mouse.move(5, 400); await p.click('#bonnes'); await photo('d-2');
await p.click('#trouver'); await avancer(1.2); await photo('d-3'); await avancer(3); await photo('d-4');
await p.click('[data-devant=foulard]'); await photo('d-5');
await p.click('#seance'); await avancer(6); await photo('d-6');
await avancer(9); await photo('d-7');
await p.click('[data-devant=grand]'); await avancer(9); await photo('d-8');
await p.evaluate(() => { film.scene.lacet = 2.6; film.scene.tangage = -0.05; film.scene.film.temps = 14; }); await photo('d-9');
await p.click('#prendre'); await photo('d-10');
await ouvrir('#B/2/1'); await photo('d-11');
await p.setViewportSize({ width: 390, height: 844 });
await ouvrir(); await photo('m-0');
await p.click('#trouver'); await avancer(4); await photo('m-1');
await p.click('[data-devant=foulard]'); await p.click('#seance'); await avancer(15); await photo('m-2');
await p.click('#prendre'); await photo('m-3');
await nav.close();
