/**
 * El horno de Il Forno y la Margherita Especial, en tiempo real.
 * Todo el movimiento de la intro es una función pura del tiempo (`pose`), así que
 * se puede reproducir, omitir o congelar en cualquier cuadro.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import borde from '../data/pizza-borde.json';
import { DURACION } from './tiempo';

export { DURACION };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rampa = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const suave = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const salida = (x: number) => 1 - Math.pow(1 - x, 4);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Perfil del arco real: un poco apuntado, más ancho que alto. */
function arco(u: number, fuera: number): [number, number] {
  const a = Math.PI * (1 - u);
  const px = Math.cos(a), py = Math.pow(Math.sin(a), 0.86);
  const largo = Math.hypot(Math.cos(a), Math.sin(a) * 1.05) || 1;
  return [px * 0.98 + (Math.cos(a) / largo) * fuera, py * 1.12 + (Math.sin(a) / largo) * fuera * 1.05];
}

/** Ruido barato y repetible para que ninguna piedra sea perfecta. */
const azar = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function proyectarUV(g: THREE.BufferGeometry, escala: number, semilla: number) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv as THREE.BufferAttribute, dx = azar(semilla) * 7, dy = azar(semilla + 9) * 7;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = az >= ax && az >= ay ? [p.getX(i), p.getY(i)] : ax > ay ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getZ(i)];
    uv.setXY(i, u * escala + dx, v * escala + dy);
  }
}
function dovela(u0: number, u1: number, r0: number, r1: number, z0: number, z1: number, semilla: number) {
  const g = new RoundedBoxGeometry(1, 1, 1, 3, 0.07);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 0.5, y = p.getY(i) + 0.5, z = p.getZ(i) + 0.5;
    const tosco = 0.03 * (azar(semilla + Math.round(x * 4) * 3.1 + Math.round(y * 4) * 7.7 + Math.round(z * 3) * 5.3) - 0.5);
    const [ax, ay] = arco(mix(u0, u1, x), mix(r0, r1, y) + tosco);
    p.setXYZ(i, ax, ay, mix(z0, z1, z) + tosco * 1.4 + 0.03 * (azar(semilla) - 0.5));
  }
  g.computeVertexNormals(); proyectarUV(g, 0.9, semilla);
  return g;
}

function sillar(x: number, y: number, w: number, h: number, z: number, semilla: number) {
  const g = new RoundedBoxGeometry(w - 0.006, h - 0.006, 0.3, 2, 0.022);
  g.translate(x, y, z + 0.035 * (azar(semilla) - 0.5));
  proyectarUV(g, 0.7, semilla);
  return g;
}

/** Friso de triángulos grabados, como el del horno del restaurante. */
function friso(piedra: CanvasImageSource) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const x = c.getContext('2d')!;
  x.drawImage(piedra, 0, 0, 512, 128, 0, 0, 512, 128); x.drawImage(piedra, 0, 200, 512, 128, 512, 0, 512, 128);
  x.strokeStyle = '#170f07'; x.lineWidth = 5; x.lineJoin = 'miter'; x.beginPath();
  const n = 13; for (let i = 0; i <= n * 2; i++) x[i ? 'lineTo' : 'moveTo'](40 + (i / (n * 2)) * 944, i % 2 ? 20 : 108);
  x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function banda(r0: number, r1: number, z: number, seg = 72) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    for (const [r, v] of [[r0, 0], [r1, 1]]) { const [x, y] = arco(u, r); pos.push(x, y, z); uv.push(u, v); }
    if (i < seg) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Paredes interiores de la boca, de adelante hacia el fondo. */
function boveda(r: number, zs: number[], cierre: number[], seg = 48) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], w = seg + 1;
  zs.forEach((z, k) => { for (let i = 0; i <= seg; i++) { const [x, y] = arco(i / seg, r); pos.push(x * cierre[k], y * cierre[k], z); uv.push(cierre[k] < 0.95 ? x * cierre[k] * 0.6 : (i / seg) * 2.4, cierre[k] < 0.95 ? y * cierre[k] * 0.6 : z * 0.7); } });
  for (let k = 0; k < zs.length - 1; k++) for (let i = 0; i < seg; i++) { const a = k * w + i; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

function pizzaGeo(altura: ImageData) {
  const seg = 220, radios: number[] = [];
  for (let i = 0; i <= 26; i++) radios.push((i / 26) * 0.8);
  for (let i = 1; i <= 22; i++) radios.push(0.8 + (i / 22) * 0.2);
  const N = borde.length, S = altura.width;
  const borde_ = (a: number) => { const f = ((a + Math.PI) / (2 * Math.PI)) * N, i = Math.floor(f), k = f - i; return mix(borde[i % N], borde[(i + 1) % N], k); };
  const alt = (x: number, z: number) => { const i = clamp(Math.round((x * 0.5 + 0.5) * (S - 1)), 0, S - 1), j = clamp(Math.round((z * 0.5 + 0.5) * (S - 1)), 0, S - 1); return (altura.data[(j * S + i) * 4] / 255) * 0.13; };
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const canto: [number, number][] = [[1.006, 0.004], [1.006, -0.012], [0.992, -0.028], [0.95, -0.036]];
  const filas = radios.length + canto.length, w = seg + 1;
  for (let f = 0; f < filas; f++) for (let i = 0; i <= seg; i++) {
    const a = -Math.PI + (i / seg) * 2 * Math.PI, R = borde_(a), lado = f >= radios.length;
    const q = lado ? canto[f - radios.length][0] : radios[f], qt = Math.min(q, 0.985);
    const x = Math.cos(a) * R * q, z = Math.sin(a) * R * q;
    pos.push(x, lado ? canto[f - radios.length][1] : alt(Math.cos(a) * R * qt, Math.sin(a) * R * qt), z);
    uv.push(Math.cos(a) * R * qt * 0.5 + 0.5, 1 - (Math.sin(a) * R * qt * 0.5 + 0.5));
    if (f < filas - 1 && i < seg) { const p = f * w + i; idx.push(p, p + 1, p + w, p + 1, p + w + 1, p + w); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  // cose la costura donde el círculo se cierra
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let f = 0; f < filas; f++) { const a = f * w, b = a + seg; const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

const RUIDO = /* glsl */ `
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const VERT = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

async function imagen(url: string) {
  const i = new Image(); i.decoding = 'async'; i.src = url; await i.decode(); return i;
}

/** `turno` se consulta con las texturas ya bajadas y antes de tocar la GPU: compilar en plena entrada la trabaría. */
export async function crearEscena(canvas: HTMLCanvasElement, base: string, turno?: () => Promise<unknown> | void) {
  const movil = matchMedia('(max-width: 760px)').matches;
  const ruta = (f: string) => `${base}3d/${f}`;
  const cargador = new THREE.TextureLoader();
  const tex = async (f: string, color = false, repetir = false) => {
    const t = await cargador.loadAsync(ruta(f)); if (color) t.colorSpace = THREE.SRGBColorSpace;
    if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  };
  const [mapa, normal, rugosidad, piedra, piedraN, alturaImg] = await Promise.all([
    tex(movil ? 'pizza-m.webp' : 'pizza.webp', true), tex('pizza-normal.webp'), tex('pizza-rugosidad.webp'),
    tex('piedra.webp', true, true), tex('piedra-normal.webp', false, true), imagen(ruta('pizza-altura.png')),
  ]);
  await turno?.();
  const ac = document.createElement('canvas'); ac.width = ac.height = 256;
  const actx = ac.getContext('2d', { willReadFrequently: true })!; actx.drawImage(alturaImg, 0, 0, 256, 256);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.setClearColor(0x0d0702);
  const escena = new THREE.Scene(); const niebla = new THREE.Fog(0x0d0702, 5, 11); escena.fog = niebla;
  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 30);

  // Reflejos: un cuarto oscuro con una ventana cálida arriba y el fuego atrás
  const cuarto = new THREE.Scene(); cuarto.background = new THREE.Color(0x120a04);
  const caja = (c: number, k: number, x: number, y: number, z: number, w: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); cuarto.add(m); };
  caja(0xfff0dc, 9, -2.5, 4, 1.5, 3, 2); caja(0xff7a28, 7, 0, 1, -4, 3, 2); caja(0xffe2c0, 2.4, 4, 2.5, 2, 2, 3);
  const pmrem = new THREE.PMREMGenerator(renderer); const entorno = pmrem.fromScene(cuarto, 0.05).texture; pmrem.dispose();
  escena.environment = entorno;

  // --- Horno
  const horno = new THREE.Group(); escena.add(horno);
  const matPiedra = new THREE.MeshStandardMaterial({ map: piedra, color: 0xffdcc0, normalMap: piedraN, normalScale: new THREE.Vector2(1.3, 1.3), roughness: 0.95, envMapIntensity: 0.25 });
  const N = 15, dovelas: THREE.BufferGeometry[] = [];
  for (let i = 0; i < N; i++) { const j = 0.0014; dovelas.push(dovela(i / N + j, (i + 1) / N - j, 0.34, 0.68 + 0.05 * azar(i + 2), -0.2, 0.3, i + 1)); }
  const anillo = new THREE.Mesh(mergeGeometries(dovelas), matPiedra); anillo.castShadow = anillo.receiveShadow = true; horno.add(anillo);
  const muro: THREE.BufferGeometry[] = []; let s = 0;
  for (let f = 0; f < 11; f++) { let x = -3.6 - azar(f) * 0.4; const h = 0.3, y = f * h + 0.15;
    while (x < 3.6) { const w = 0.42 + azar(s + 40) * 0.26, cx = x + w / 2; s++;
      const e = Math.hypot(cx / 1.62, y / 1.82); if (e > 0.98) muro.push(sillar(cx, y, w, h, -0.12, s)); x += w; } }
  const pared = new THREE.Mesh(mergeGeometries(muro), matPiedra); pared.receiveShadow = pared.castShadow = true; horno.add(pared);
  const mortero = new THREE.Mesh(banda(0.3, 1.25, -0.05), new THREE.MeshStandardMaterial({ map: piedra, color: 0x6e5a42, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.2 })); mortero.receiveShadow = true; horno.add(mortero);
  const matFriso = new THREE.MeshStandardMaterial({ map: friso(piedra.image as CanvasImageSource), color: 0xffdcc0, roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.25 });
  horno.add(new THREE.Mesh(banda(0.06, 0.4, 0.06), matFriso));
  const matBoca = new THREE.MeshStandardMaterial({ map: piedra, normalMap: piedraN, roughness: 1, side: THREE.DoubleSide, color: 0xb58a55, envMapIntensity: 0.08 });
  horno.add(new THREE.Mesh(boveda(0.06, [0.1, -0.1, -0.35, -0.8, -1.5, -2.0, -2.02, -2.03], [1, 0.97, 0.97, 1.08, 1.12, 0.94, 0.5, 0.01]), matBoca));

  const matBarra = new THREE.MeshStandardMaterial({ map: piedra, color: 0x2a1c12, roughness: 0.58, normalMap: piedraN, normalScale: new THREE.Vector2(0.18, 0.18), envMapIntensity: 0.32 });
  const pg = new THREE.PlaneGeometry(14, 9); const puv = pg.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) * 9, puv.getY(i) * 6);
  const barra = new THREE.Mesh(pg, matBarra); barra.rotation.x = -Math.PI / 2; barra.position.set(0, 0, 1.6); barra.receiveShadow = true; escena.add(barra);

  // --- Fuego
  const tiempo = { value: 0 }, fuerza = { value: 0 };
  const matFuego = new THREE.ShaderMaterial({ uniforms: { t: tiempo, k: fuerza }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VERT,
    fragmentShader: `uniform float t,k;varying vec2 vUv;${RUIDO}
    void main(){vec2 u=vUv;float s=fbm(vec2(u.x*3.2,u.y*2.1-t*1.9));float x=(u.x-.5)+(s-.5)*.42*u.y;
    float w=mix(.34,.03,pow(u.y,.8));float f=smoothstep(w,w*.15,abs(x))*smoothstep(1.,.35,u.y+(s-.5)*.55)*smoothstep(0.,.06,u.y);
    vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.72,.28),f);c=mix(c,vec3(1.,.95,.8),smoothstep(.55,1.,f)*(1.-u.y));gl_FragColor=vec4(c*f*1.7*k,f*k);}` });
  for (const [x, z, w, h] of [[-0.68, -1.42, 0.95, 1.0], [-0.5, -1.58, 0.8, 0.78], [-0.86, -1.52, 0.7, 0.66]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matFuego); m.position.set(x, h / 2, z); m.renderOrder = 2; horno.add(m); }
  const matLena = new THREE.MeshStandardMaterial({ map: piedra, color: 0x1a0d06, roughness: 1, normalMap: piedraN, normalScale: new THREE.Vector2(2, 2), emissive: 0xff3c08, emissiveIntensity: 0.05, envMapIntensity: 0 });
  for (const [x, y, z, r, l, a] of [[-0.66, 0.06, -1.62, 0.07, 0.62, 0.3], [-0.72, 0.05, -1.46, 0.052, 0.5, -0.3], [-0.62, 0.15, -1.55, 0.05, 0.5, 0.8]] as const) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, l, 12), matLena); m.rotation.set(0.05, a, Math.PI / 2); m.position.set(x, y, z); horno.add(m); }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4), new THREE.ShaderMaterial({ uniforms: { k: fuerza }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: VERT,
    fragmentShader: `uniform float k;varying vec2 vUv;void main(){vec2 p=(vUv-vec2(.5,.38))*vec2(1.,1.15);float d=length(p);float g=exp(-d*d*17.)*.5+exp(-d*d*5.)*.12;gl_FragColor=vec4(vec3(1.,.42,.1)*g*k*.4,1.);}` }));
  halo.position.set(0, 0.9, 0.5); halo.renderOrder = 3; horno.add(halo);

  const lumbre = new THREE.PointLight(0xff7424, 0, 9, 2); lumbre.position.set(-0.42, 0.5, -1.15); lumbre.castShadow = true; lumbre.shadow.mapSize.setScalar(512); lumbre.shadow.radius = 4; lumbre.shadow.normalBias = 0.03; lumbre.shadow.camera.near = 0.08; lumbre.shadow.autoUpdate = false; lumbre.shadow.needsUpdate = true; escena.add(lumbre);
  const boca = new THREE.SpotLight(0xff8a3c, 0, 9, 0.95, 0.9, 1.6); boca.position.set(-0.15, 0.8, -0.7); boca.target.position.set(0, 0, 2.4); escena.add(boca, boca.target);
  const canto = new THREE.PointLight(0xff8b45, 0, 7, 2); canto.position.set(-0.9, 1.3, 1.5); escena.add(canto);
  const clave = new THREE.SpotLight(0xfff1de, 0, 14, 0.42, 0.85, 1.2); clave.position.set(-2.6, 4.6, 0.2); clave.target.position.set(0, 0, 2); clave.castShadow = true;
  clave.shadow.mapSize.setScalar(movil ? 1024 : 2048); clave.shadow.radius = 5; clave.shadow.normalBias = 0.02; clave.shadow.bias = -0.0002; clave.shadow.camera.near = 2; clave.shadow.camera.far = 9;
  escena.add(clave, clave.target);
  const relleno = new THREE.HemisphereLight(0xffe0bd, 0x2a1405, 0); escena.add(relleno);

  // --- Pizza: la foto manda, el volumen solo la acompaña
  const pizza = new THREE.Group(), giro = new THREE.Group(); pizza.add(giro); escena.add(pizza);
  const geo = pizzaGeo(actx.getImageData(0, 0, 256, 256));
  const matPizza = new THREE.MeshStandardMaterial({ map: mapa, normalMap: normal, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: rugosidad, roughness: 1, emissive: 0xffffff, emissiveMap: mapa, emissiveIntensity: 0, envMapIntensity: 0.55 });
  const cuerpo = new THREE.Mesh(geo, matPizza); cuerpo.castShadow = cuerpo.receiveShadow = true; cuerpo.scale.setScalar(0.66); giro.add(cuerpo);

  // --- Chispas y vapor
  const NC = movil ? 34 : 70, cp = new Float32Array(NC * 3), cs = new Float32Array(NC);
  for (let i = 0; i < NC; i++) { cp.set([(azar(i) - 0.5) * 1.7, azar(i + 50), azar(i + 90)], i * 3); cs[i] = azar(i + 20); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('s', new THREE.BufferAttribute(cs, 1));
  const matChispa = new THREE.ShaderMaterial({ uniforms: { t: tiempo, k: { value: 0 }, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float s;uniform float t,px;varying float a;void main(){float l=fract(s+t*(.16+.14*s));vec3 p=vec3(position.x*(.5+l*.9)+sin(t*1.7+s*40.)*.09,.12+l*2.3,-.6+position.z*1.6+l*1.3);a=smoothstep(0.,.12,l)*smoothstep(1.,.45,l);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(1.4+2.6*s)*(4./-m.z);}`,
    fragmentShader: `uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.48,.14)*2.*smoothstep(.5,.0,d)*a*k,1.);}` });
  const chispas = new THREE.Points(cg, matChispa); chispas.frustumCulled = false; chispas.renderOrder = 4; escena.add(chispas);
  const matVapor = new THREE.ShaderMaterial({ uniforms: { t: tiempo, k: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: VERT,
    fragmentShader: `uniform float t,k;varying vec2 vUv;${RUIDO}void main(){vec2 u=vUv;float f=fbm(vec2(u.x*3.+fbm(u*2.+t*.2)*1.2,u.y*1.8-t*.5));float m=smoothstep(.5,.12,abs(u.x-.5))*smoothstep(0.,.25,u.y)*smoothstep(1.,.35,u.y);gl_FragColor=vec4(vec3(1.,.9,.78),smoothstep(.42,.85,f)*m*.34*k);}` });
  const vapor = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), matVapor); vapor.position.y = 0.6; vapor.renderOrder = 5; pizza.add(vapor);

  // --- Encuadre: la pizza ocupa el mismo lugar en cualquier pantalla
  let ancho = 1, alto = 1, encuadre = { fov: 30, d: 4, y: -0.5, elev: 0.6 };
  function medir() {
    ancho = canvas.clientWidth || innerWidth; alto = canvas.clientHeight || innerHeight;
    const a = ancho / alto, v = clamp((a - 0.46) / (1.78 - 0.46));
    const parte = mix(1.42, 0.7, Math.pow(v, 0.62)); // ancho de la pizza respecto a la pantalla
    const fov = 30, tan = Math.tan((fov * Math.PI) / 360);
    encuadre = { fov, d: 1.34 / (2 * tan * a * parte) + 0.35, y: mix(-0.62, -0.66, v), elev: mix(0.8, 0.72, v) };
    camara.fov = fov; camara.aspect = a;
    renderer.setPixelRatio(Math.min(devicePixelRatio, movil ? 1.5 : 1.75) * recorte); renderer.setSize(ancho, alto, false);
    matChispa.uniforms.px.value = renderer.getPixelRatio() * (alto / 900);
  }

  const piedras = [matPiedra, matFriso, matBoca, matLena, mortero.material as THREE.MeshStandardMaterial].map((m) => ({ m, c: m.color.clone() }));
  let recorte = 1;
  const estado = { t: DURACION, scroll: 0, px: 0, py: 0, reloj: 0, vida: 0 };
  const mira = new THREE.Vector3();
  function pose() {
    const { t } = estado, e = encuadre;
    const prende = salida(rampa(t, 0.05, 1.0)), viaje = suave(rampa(t, 0.35, 2.3)), sube = suave(rampa(t, 0.7, 2.65)), cierra = suave(rampa(t, 2.3, DURACION));
    const parpadeo = 1 + 0.09 * Math.sin(estado.reloj * 11.3) * Math.sin(estado.reloj * 5.1) + 0.05 * Math.sin(estado.reloj * 23);
    const vivo = mix(1, parpadeo, Math.max(estado.vida, 1 - cierra));
    pizza.position.set(0, 0.026 + 0.1 * Math.sin(Math.PI * rampa(t, 0.5, 2.3)), mix(-1.05, 2.15, viaje));
    giro.rotation.y = mix(-1.5, 0, salida(rampa(t, 0.4, 2.9))) + estado.scroll * 1.5 + estado.px * 0.05;
    pizza.rotation.x = estado.py * 0.02; pizza.rotation.z = -estado.px * 0.018;
    // cámara
    const elev = mix(0.09, e.elev, sube) + estado.py * 0.02 - estado.scroll * 0.1, d = mix(Math.max(5.4, e.d * 0.98), e.d, sube) + (1 - salida(rampa(t, 0, 2.2))) * 0.9, az = mix(0.16, 0, sube) + estado.px * 0.035;
    mira.set(0, mix(0.72, 0, sube), mix(0, 2.15, sube));
    camara.position.set(mira.x + Math.sin(az) * Math.cos(elev) * d, mira.y + Math.sin(elev) * d, mira.z + Math.cos(az) * Math.cos(elev) * d);
    camara.lookAt(mira); camara.updateProjectionMatrix();
    camara.projectionMatrix.elements[9] -= mix(0.05, e.y, sube); // desplazamiento de lente: baja la pizza sin torcerla
    camara.projectionMatrixInverse.copy(camara.projectionMatrix).invert();
    // luces: el fuego entrega la escena a la luz de la mesa
    const apaga = suave(rampa(t, 1.6, 2.45));
    fuerza.value = prende * (1 - apaga) * vivo;
    lumbre.intensity = 9 * prende * mix(1, 0.12, cierra) * vivo; boca.intensity = 9 * prende * mix(1, 0.42, cierra) * vivo;
    canto.intensity = 1.5 * prende * mix(1, 0.1, cierra);
    const mesa = suave(rampa(t, 1.1, 2.6)); clave.intensity = 21 * mesa; relleno.intensity = 0.02 + 0.22 * mesa;
    escena.environmentIntensity = mix(0.04, 0.5, mesa); matPizza.emissiveIntensity = 0.26 * mesa;
    matChispa.uniforms.k.value = prende * mix(1, 0.5 * estado.vida, cierra);
    matVapor.uniforms.k.value = rampa(t, 1.3, 2.3) * Math.max(estado.vida, 1 - cierra);
    vapor.quaternion.copy(camara.quaternion);
    const noche = mix(1, 0.02, suave(rampa(t, 1.85, 2.7))); for (const p of piedras) p.m.color.copy(p.c).multiplyScalar(noche);
    niebla.near = mix(5, e.d + 0.15, cierra); niebla.far = mix(11, e.d + 1.75, cierra);
    tiempo.value = estado.reloj;
    renderer.render(escena, camara);
  }

  medir();
  await renderer.compileAsync(escena, camara);
  pose();
  return {
    estado, pose, medir,
    /** Baja la resolución si el equipo no sostiene el ritmo. */
    aligerar() { if (recorte < 0.6) return false; recorte *= 0.75; medir(); return true; },
    llamadas: () => renderer.info.render.calls,
    cerrar() { escena.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const x = m.material as THREE.Material | undefined; x?.dispose?.(); }); [mapa, normal, rugosidad, piedra, piedraN, entorno].forEach((t) => t.dispose()); renderer.dispose(); },
  };
}
export type Escena = Awaited<ReturnType<typeof crearEscena>>;
