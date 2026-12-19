import assert from 'node:assert/strict';
import test from 'node:test';
import { creerSieges, sol } from '../src/plan.ts';
import { groupeAutour, juger, meilleurGroupe, partCachee } from '../src/vue.ts';

const sieges = creerSieges(), a = (rang: number, place: number) => sieges.find((s) => s.rang === rang && s.place === place)!;
const cache = (rang: number, qui: 'personne' | 'moyen' | 'grand' | 'foulard') => partCachee(a(rang, 9), sol(rang - 2), qui);

test('la salle compte 14 rangs de 18 places', () => assert.equal(sieges.length, 252));
test('le premier rang est trop près', () => { assert.match(juger(a(1, 9)).texte, /Trop près/); assert.equal(juger(a(1, 9)).bonne, false); });
test('le centre vaut mieux que le bord', () => assert.ok(juger(a(10, 9)).note > juger(a(10, 1)).note));
test('la gauche et la droite se valent', () => assert.ok(Math.abs(juger(a(6, 3)).note - juger(a(6, 16)).note) < 1e-9));
test('personne devant ne cache rien', () => assert.equal(cache(10, 'personne'), 0));
test('plus la personne est grande, plus elle cache', () => { assert.ok(cache(10, 'moyen') < cache(10, 'grand')); assert.ok(cache(10, 'grand') < cache(10, 'foulard')); });
test('un groupe est libre, côte à côte, du même côté de l\'allée', () => {
  for (let n = 1; n <= 6; n++) {
    const g = meilleurGroupe(sieges, n)!;
    assert.equal(g.length, n);
    g.forEach((s, i) => { assert.ok(s.libre); assert.equal(s.bloc, g[0].bloc); assert.equal(s.place, g[0].place + i); });
  }
});
test('pas de groupe là où une place est prise', () => assert.equal(groupeAutour(sieges, sieges.find((s) => !s.libre)!, 1), null));
