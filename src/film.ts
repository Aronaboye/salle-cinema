import * as THREE from 'three';

/** Petit film en boucle, entièrement dessiné en code : « Le retour des pirogues ». */
export const TITRE = 'Le retour des pirogues';
const DUREE = 32, COUPES = [0, 11, 21, 32];

function toile(l: number, h: number, f: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = l; cv.height = h;
  f(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t;
}

const pirogue = () => toile(1536, 576, (c) => {
  const fl = 470; // ligne de flottaison
  // Coque effilée, proue relevée
  const coque = () => {
    c.beginPath(); c.moveTo(60, 330); c.bezierCurveTo(260, 420, 1040, 430, 1490, 250); c.bezierCurveTo(1420, 400, 1280, fl + 40, 1120, fl + 50);
    c.lineTo(330, fl + 50); c.bezierCurveTo(200, fl + 40, 120, 420, 60, 330); c.closePath();
  };
  coque(); c.fillStyle = '#2a1712'; c.fill();
  c.save(); coque(); c.clip();
  const bande = (dy: number, ep: number, col: string) => { c.strokeStyle = col; c.lineWidth = ep; c.beginPath(); c.moveTo(60, 330 + dy); c.bezierCurveTo(260, 420 + dy, 1040, 430 + dy, 1490, 250 + dy); c.stroke(); };
  bande(18, 22, '#b88a2a'); bande(44, 20, '#8f2a22'); bande(68, 18, '#2c6a48');
  c.restore();
  // Pêcheurs à contre-jour
  const homme = (x: number, y: number, h: number, bras: number) => {
    c.fillStyle = '#170d0c'; c.strokeStyle = '#170d0c'; c.lineCap = 'round';
    c.beginPath(); c.ellipse(x, y - h + h * 0.09, h * 0.065, h * 0.085, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x - h * 0.12, y - h * 0.79); c.quadraticCurveTo(x, y - h * 0.87, x + h * 0.12, y - h * 0.79);
    c.lineTo(x + h * 0.09, y - h * 0.4); c.lineTo(x + h * 0.1, y); c.lineTo(x + h * 0.015, y); c.lineTo(x, y - h * 0.36); c.lineTo(x - h * 0.02, y); c.lineTo(x - h * 0.1, y); c.lineTo(x - h * 0.09, y - h * 0.4);
    c.closePath(); c.fill();
    c.lineWidth = h * 0.05;
    c.beginPath(); c.moveTo(x + h * 0.1, y - h * 0.76); c.lineTo(x + h * 0.2, y - h * (0.6 + bras * 0.2)); c.lineTo(x + h * 0.27, y - h * (0.5 + bras * 0.45)); c.stroke();
    c.beginPath(); c.moveTo(x - h * 0.1, y - h * 0.76); c.lineTo(x - h * 0.16, y - h * 0.56); c.lineTo(x - h * 0.06, y - h * 0.46); c.stroke();
  };
  homme(250, 410, 250, 0.1); homme(520, 425, 200, 0); homme(690, 428, 235, 1); homme(900, 420, 215, 0.2); homme(1130, 400, 240, 0.6);
  // Perche et drapeau
  c.strokeStyle = '#170d0c'; c.lineWidth = 9; c.beginPath(); c.moveTo(1360, 330); c.lineTo(1372, 60); c.stroke();
  ['#1d7a45', '#d9a92a', '#a82c2c'].forEach((k, i) => {
    c.fillStyle = k; c.beginPath(); c.moveTo(1368 - i * 42, 66 + i * 4); c.lineTo(1325 - i * 42, 70 + i * 4); c.lineTo(1327 - i * 42, 146 + i * 3); c.lineTo(1369 - i * 42, 142 + i * 3); c.closePath(); c.fill();
  });
});

const texte = (fond: string | null, encre: string, lignes: [string, number, number, number][]) => toile(1912, 800, (c) => {
  if (fond) { c.fillStyle = fond; c.fillRect(0, 0, 1912, 800); }
  c.fillStyle = encre; c.textAlign = 'center';
  for (const [t, y, taille, graisse] of lignes) { c.font = `${graisse} ${taille}px 'Hanken Grotesk Variable', Arial, sans-serif`; c.fillText(t, 956, y); }
});

const fragment = `
uniform float uT, uPlan, uNoir, uFilm, uTitre, uLampe; uniform sampler2D carte, titre, bateau; varying vec2 v;
float disque = 1.;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 5; i++){ s += a * bruit(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec2 astre(){ return uPlan < .5 ? vec2(.34, .06 - uT * .006) : uPlan < 1.5 ? vec2(-.12 + uT * .006, .02) : vec2(-.5, .27); }
vec3 ciel(vec2 p, float hor){
  float y = clamp((p.y - hor) / .6, 0., 1.); vec2 s = astre(); float d = length(p - s); vec3 c;
  float nu = fbm(vec2(p.x * 1.6 + uT * .012, p.y * 8.));
  if (uPlan < 1.5) {
    c = mix(vec3(1., .62, .27), vec3(.93, .36, .24), smoothstep(0., .35, y));
    c = mix(c, vec3(.36, .2, .38), smoothstep(.25, .85, y)); c = mix(c, vec3(.13, .12, .3), smoothstep(.75, 1.1, y));
    c = mix(c, vec3(.98, .55, .36), smoothstep(.5, .75, nu) * (1. - y) * .7); c = mix(c, c * .62, smoothstep(.48, .3, nu) * .6);
    c += vec3(1., .5, .18) * exp(-d * 3.6) * .5;
    float r = uPlan < .5 ? .085 : .2;
    c = mix(c, vec3(1., .93, .68), smoothstep(r, r - .006, d));
  } else {
    c = mix(vec3(.1, .2, .36), vec3(.02, .04, .11), smoothstep(0., .8, y));
    vec2 g = p * 46.; float e = h1(floor(g));
    c += step(.965, e) * smoothstep(.32, .0, length(fract(g) - .5)) * (.5 + .5 * sin(uT * 2. + e * 90.)) * y * 1.4;
    c = mix(c, vec3(.13, .2, .33), smoothstep(.5, .8, nu) * .5); c += vec3(.3, .42, .6) * exp(-d * 6.) * .5;
    c = mix(c, vec3(.95, .96, .88), smoothstep(.055, .05, d) * disque);
  }
  return c;
}
vec4 barque(vec2 p, vec2 o, float l, float a){
  p -= o; p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
  vec2 q = p / vec2(l, abs(l) * .375) + vec2(.5, .17);
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  return texture2D(bateau, q);
}
vec3 image(vec2 p){
  float hor = uPlan < .5 ? -.1 : uPlan < 1.5 ? -.17 : -.06, l = uPlan < .5 ? .62 : uPlan < 1.5 ? 1.75 : .5;
  vec2 o = uPlan < .5 ? vec2(-.75 + uT * .065, -.165) : uPlan < 1.5 ? vec2(-.35 + uT * .05, -.3) : vec2(-.2 + uT * .04, -.15);
  o.y += sin(uT * 1.3) * .006 * l * 1.6; float pen = sin(uT * 1.05) * .018; vec3 c;
  if (p.y > hor) c = ciel(p, hor);
  else {
    float pr = hor - p.y, z = .07 / (pr + .012);
    float w = fbm(vec2(p.x * (2. + z * 5.), z * 13. + uT * .9)), w2 = fbm(vec2(p.x * (6. + z * 16.) + 3., z * 34. + uT * 1.7));
    float on = (w - .5) * .7 + (w2 - .5) * .5;
    disque = 0.;
    c = ciel(vec2(p.x + on * .16, hor + pr * 1.1 + on * .22 + .03), hor) * (uPlan < 1.5 ? vec3(.72, .62, .66) : vec3(.7));
    float col = exp(-pow(abs(p.x - astre().x + on * .1) / (.06 + pr * .5), 2.)) * smoothstep(.02, .3, on + .12);
    c += (uPlan < 1.5 ? vec3(1., .62, .3) : vec3(.55, .62, .66)) * col * .95;
    vec4 r = barque(vec2(p.x + on * .05, 2. * o.y - p.y - on * .03 - .012), o, l, pen);
    c = mix(c, r.rgb * .5, r.a * .72 * smoothstep(.42, .0, o.y - p.y));
  }
  // La nuit, une deuxième pirogue au loin et une lampe à bord de la première
  if (uPlan > 1.5) { vec4 b2 = barque(p, vec2(.62 - uT * .02, -.085), -.24, -pen); c = mix(c, b2.rgb * .25, b2.a); }
  vec4 b = barque(p, o, l, pen);
  c = mix(c, b.rgb * (uPlan < .5 ? .55 : uPlan < 1.5 ? .8 : .3), b.a * step(o.y - .035 * l, p.y));
  if (uPlan > 1.5) { vec2 a = p - o - vec2(.06, .075); c += vec3(1., .62, .25) * (exp(-length(a) * 26.) * 1.5 + exp(-length(a) * 7.) * .28); }
  return c;
}
void main(){
  vec2 p = (v - .5) * vec2(2.39, 1.);
  vec3 c = uFilm > .001 ? image(p) * uNoir : vec3(0.);
  c = mix(c, vec3(1.), texture2D(titre, v).a * uTitre);
  gl_FragColor = vec4(mix(texture2D(carte, v).rgb * mix(.5, .93, uLampe), c, uFilm), 1.);
}`;

const lisse = THREE.MathUtils.smoothstep;

export class Film {
  temps = 0;
  mat = new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uT: { value: 0 }, uPlan: { value: 0 }, uNoir: { value: 1 }, uFilm: { value: 0 }, uTitre: { value: 0 }, uLampe: { value: 1 },
      carte: { value: texte('#f4f4f4', '#171a20', [['Bonne séance', 400, 130, 500], ['Pense à couper ton téléphone', 510, 52, 400]]) },
      titre: { value: texte(null, '#ffffff', [[TITRE, 420, 118, 500]]) },
      bateau: { value: pirogue() },
    },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: fragment,
  });

  avancer(dt: number) { this.temps = (this.temps + dt) % DUREE; }

  /** Met à jour l'image ; donne la couleur et la force de la lumière que l'écran renvoie dans la salle. */
  image(part: number, lampe: number, c: THREE.Color): number {
    const u = this.mat.uniforms, t = this.temps;
    let n = 0; while (t >= COUPES[n + 1]) n++;
    const a = t - COUPES[n], b = COUPES[n + 1] - t, fondu = lisse(a, 0, n ? 0.5 : 1.6) * lisse(b, 0, n === 2 ? 1.4 : 0.4);
    u.uT.value = a; u.uPlan.value = n; u.uNoir.value = fondu; u.uFilm.value = part; u.uLampe.value = lampe;
    u.uTitre.value = n === 0 ? lisse(a, 1.4, 2.6) * (1 - lisse(a, 5, 6)) : 0;
    c.set(['#ffb48a', '#ffa678', '#86a6dc'][n]).lerp(new THREE.Color('#ffffff'), 1 - part);
    const frisson = 1 + Math.sin(t * 5.1) * 0.03 + Math.sin(t * 11.7) * 0.02;
    return THREE.MathUtils.lerp(0.5, [1, 1.15, 0.42][n] * fondu * frisson, part);
  }
}
