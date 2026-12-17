import * as THREE from 'three';
import { materials } from './materials.js';
import { glowTexture, rng } from './textures.js';

const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(...p); m.rotation.set(...r); return m;
};

// ---------- road bike ----------
export function bike() {
  const M = materials();
  const g = new THREE.Group();
  const frameMat = M.steel.clone(); frameMat.color.set(0x1a1a1a);

  // frame tubes
  // top tube
  g.add(box(0.022, 0.45, 0.022, frameMat, [0, 0.62, 0], [0, 0, 0.15]));
  // down tube
  g.add(box(0.025, 0.55, 0.025, frameMat, [0.12, 0.38, 0], [0, 0, -0.35]));
  // seat tube
  g.add(box(0.022, 0.35, 0.022, frameMat, [0, 0.45, 0], [0, 0, 0.2]));
  // chainstays
  g.add(box(0.018, 0.38, 0.018, frameMat, [0.08, 0.18, 0.08], [0, 0, -0.1]));
  g.add(box(0.018, 0.38, 0.018, frameMat, [0.08, 0.18, -0.08], [0, 0, -0.1]));
  // seatstays
  g.add(box(0.016, 0.3, 0.016, frameMat, [0.02, 0.58, 0.08], [0, 0, -0.35]));
  g.add(box(0.016, 0.3, 0.016, frameMat, [0.02, 0.58, -0.08], [0, 0, -0.35]));

  // fork
  const fork = new THREE.Group();
  fork.add(box(0.018, 0.38, 0.018, frameMat, [0, -0.12, 0.12], [0, 0, -0.05]));
  fork.add(box(0.018, 0.38, 0.018, frameMat, [0, -0.12, -0.12], [0, 0, -0.05]));
  fork.position.set(0.45, 0.52, 0);
  g.add(fork);

  // wheels
  const wheelMat = M.steelDark;
  const tireMat = M.leather.clone(); tireMat.color.set(0x1a1a1a);
  for (const side of [1, -1]) {
    const x = side === 1 ? 0.45 : -0.42;
    const wheel = new THREE.Group();
    // rim
    const rimGeo = new THREE.TorusGeometry(0.33, 0.012, 8, 48);
    wheel.add(new THREE.Mesh(rimGeo, wheelMat));
    // tire
    const tireGeo = new THREE.TorusGeometry(0.34, 0.016, 8, 48);
    wheel.add(new THREE.Mesh(tireGeo, tireMat));
    // spokes
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.3, 4), wheelMat);
      spoke.position.set(0, 0, 0);
      spoke.rotation.z = a;
      spoke.position.x = Math.cos(a) * 0.165;
      spoke.position.y = Math.sin(a) * 0.165;
      wheel.add(spoke);
    }
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.0, side * 0.06);
    g.add(wheel);
  }

  // saddle
  const saddle = new THREE.Group();
  saddle.add(box(0.14, 0.02, 0.08, M.leather, [0, 0, 0]));
  saddle.add(box(0.03, 0.04, 0.06, M.steelDark, [0.05, -0.02, 0]));
  saddle.position.set(-0.02, 0.72, 0);
  g.add(saddle);

  // handlebars
  const bars = new THREE.Group();
  bars.add(box(0.38, 0.018, 0.018, frameMat, [0, 0, 0]));
  bars.add(box(0.018, 0.08, 0.018, frameMat, [-0.17, -0.04, 0]));
  bars.add(box(0.018, 0.08, 0.018, frameMat, [0.17, -0.04, 0]));
  bars.position.set(0.32, 0.88, 0);
  bars.rotation.x = -0.15;
  g.add(bars);

  // cranks + pedals
  const crank = new THREE.Group();
  const crankArm = box(0.16, 0.014, 0.014, frameMat, [0, 0, 0]);
  crank.add(crankArm);
  const pedal = box(0.08, 0.012, 0.04, M.steelDark, [0.12, 0, 0]);
  crank.add(pedal);
  crank.position.set(0, 0.28, 0.08);
  g.add(crank);
  g.crank = crank;

  // chainring
  const ringGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.008, 48);
  const ring = new THREE.Mesh(ringGeo, M.steelDark);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.28, 0.1);
  g.add(ring);

  // cassette
  const cassetteGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.02, 24);
  const cassette = new THREE.Mesh(cassetteGeo, M.steelDark);
  cassette.rotation.x = Math.PI / 2;
  cassette.position.set(-0.42, 0.0, 0.08);
  g.add(cassette);

  g.rootPos = new THREE.Vector3(0, 0, 0);
  return shadow(g);
}

// ---------- glycogen molecule (simple glucose-ish) ----------
export function glycogen() {
  const M = materials();
  const g = new THREE.Group();
  // central core
  g.add(sph(0.04, M.copper, [0, 0, 0]));
  // branches
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const branch = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      branch.add(sph(0.025, M.copper, [Math.cos(a) * (0.05 + j * 0.035), Math.sin(a) * (0.05 + j * 0.035), 0]));
    }
    g.add(branch);
  }
  return shadow(g);
}

// ---------- muscle fiber (striated) ----------
export function muscleFiber() {
  const M = materials();
  const g = new THREE.Group();
  const fiberMat = M.skin.clone(); fiberMat.color.set(0xc04040);
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const seg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.018, 0.06, 8, 8),
      fiberMat
    );
    seg.position.y = -0.36 + i * 0.065;
    // sarcomere bands
    if (i % 2 === 0) {
      seg.material = fiberMat.clone();
      seg.material.color.set(0x802020);
    }
    g.add(seg);
  }
  // z-lines
  for (let i = 0; i <= segs; i++) {
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.004, 12),
      M.mouth
    );
    line.position.y = -0.36 + i * 0.065;
    g.add(line);
  }
  return shadow(g);
}

// ---------- damaged muscle fiber ----------
export function damagedMuscle() {
  const M = materials();
  const g = new THREE.Group();
  const base = muscleFiber();
  base.traverse(c => { if (c.isMesh) g.add(c.clone()); });
  // tears / gaps
  for (let i = 0; i < 5; i++) {
    const tear = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.008, 0.04),
      M.mouth
    );
    tear.position.set((rng(i+1)()-0.5)*0.04, -0.2 + rng(i+1)()*0.4, (rng(i+1)()-0.5)*0.04);
    tear.rotation.set(rng(i+1)()*1, rng(i+1)()*1, rng(i+1)()*1);
    g.add(tear);
  }
  // inflammation glow
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 16, 12),
    M.copper.clone()
  );
  glow.material.transparent = true;
  glow.material.opacity = 0.3;
  glow.material.emissive = new THREE.Color(0xff4020);
  glow.material.emissiveIntensity = 0.5;
  g.add(glow);
  return shadow(g);
}

// ---------- heart ----------
export function heart() {
  const M = materials();
  const g = new THREE.Group();
  const heartMat = M.skin.clone(); heartMat.color.set(0xb02020);
  // main chambers
  g.add(sph(0.07, heartMat, [-0.05, 0, 0], [1.2, 1, 1]));
  g.add(sph(0.07, heartMat, [0.05, 0, 0], [1.2, 1, 1]));
  // aorta
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 12), heartMat).position.set(0, 0.07, 0));
  // vena cava
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.05, 12), heartMat).position.set(0, -0.07, -0.04));
  return shadow(g);
}

// ---------- blood cells ----------
export function bloodCells(count = 30) {
  const M = materials();
  const g = new THREE.Group();
  const r = rng(77);
  for (let i = 0; i < count; i++) {
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.002, 12),
      M.skin.clone()
    );
    cell.material.color.set(0xc02020);
    cell.position.set((r()-0.5)*0.3, (r()-0.5)*0.3, (r()-0.5)*0.3);
    cell.rotation.set(r()*Math.PI, r()*Math.PI, r()*Math.PI);
    g.add(cell);
  }
  return shadow(g);
}

// ---------- kidney ----------
export function kidney() {
  const M = materials();
  const g = new THREE.Group();
  const kMat = M.skin.clone(); kMat.color.set(0x804040);
  const bean = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.08, 12, 16), kMat);
  bean.rotation.z = 0.4;
  g.add(bean);
  // ureter
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 8), kMat).position.set(0.03, -0.07, 0));
  return shadow(g);
}

// ---------- thermometer ----------
export function thermometer() {
  const M = materials();
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xc0d0ff, metalness: 0, roughness: 0.05, transmission: 0.95, thickness: 0.01, clearcoat: 1 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), glass);
  g.add(bulb);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 16), glass);
  tube.position.y = 0.09;
  g.add(tube);
  // mercury
  const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.02, 12), M.steelBright);
  hg.position.y = 0.02;
  g.add(hg);
  g.mercury = hg;
  // markings
  for (let i = 0; i <= 10; i++) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.002, 0.004), M.mouth);
    mark.position.set(0, -0.07 + i * 0.018, 0.012);
    g.add(mark);
  }
  return shadow(g);
}

// ---------- hospital bed ----------
export function hospitalBed() {
  const M = materials();
  const g = new THREE.Group();
  const frameMat = M.steelDark;
  const sheetMat = M.cloth.clone(); sheetMat.color.set(0xe8e8f0);
  // base
  g.add(box(0.9, 0.06, 0.5, frameMat, [0, 0.03, 0]));
  // mattress
  g.add(box(0.85, 0.08, 0.45, sheetMat, [0, 0.1, 0]));
  // headboard
  g.add(box(0.06, 0.4, 0.5, frameMat, [0, 0.3, -0.25]));
  // rails
  for (const x of [-0.4, 0.4]) {
    g.add(box(0.02, 0.25, 0.4, frameMat, [x, 0.25, 0]));
  }
  // IV pole
  const pole = new THREE.Group();
  pole.add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 12), frameMat));
  pole.add(new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 8), M.steel).position.set(0, 0.35, 0));
  pole.position.set(-0.5, 0.4, 0.2);
  g.add(pole);
  return shadow(g);
}

// ---------- cyclist on bike pose helper ----------
export function cyclistOnBike(human, bikeGroup, phase = 0) {
  // phase 0-1 for pedal rotation
  const crankAngle = phase * Math.PI * 2;
  bikeGroup.crank.rotation.z = crankAngle;

  // rider pose
  human.setPose({
    pelvis: [0.15, 0, 0], drop: -0.05,
    spine: [-0.3, 0, 0], chest: [-0.4, 0, 0],
    neck: [0.3, 0, 0], head: [0.15, 0, 0],
    lSh: [-0.5, 0, 0.3], lEl: [-1.2, 0, 0], lWr: [0, 0, 0],
    rSh: [-0.5, 0, -0.3], rEl: [-1.2, 0, 0], rWr: [0, 0, 0],
    lHip: [-0.8 + Math.sin(crankAngle) * 0.6, 0, 0], lKn: [1.5 - Math.sin(crankAngle) * 0.8, 0, 0], lAn: [-0.7, 0, 0],
    rHip: [-0.8 - Math.sin(crankAngle) * 0.6, 0, 0], rKn: [1.5 + Math.sin(crankAngle) * 0.8, 0, 0], rAn: [-0.7, 0, 0],
  });
  // position human on bike
  human.root.position.set(0, 0, 0);
  human.root.rotation.y = Math.PI;
}

// ---------- effects ----------
let _glow;
export function glowSprite(color = 0xffffff, size = 1) {
  _glow = _glow || glowTexture();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}

export function sparks(count = 60, { speed = 2.5, spread = 1, gravity = -6, life = 0.6, color = [1, 0.75, 0.3], size = 0.02, seed = 9, dir = new THREE.Vector3(0, 0, 1) } = {}) {
  const r = rng(seed);
  _glow = _glow || glowTexture();
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, map: _glow, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  const V = [], Lf = [];
  const d = dir.clone().normalize();
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(spread).add(d).normalize().multiplyScalar(speed * (0.3 + r() * 0.9));
    V.push(v); Lf.push(life * (0.4 + r() * 0.8));
  }
  pts.update = (t) => {
    for (let i = 0; i < count; i++) {
      const tt = Math.max(0, t), v = V[i];
      pos[i * 3] = v.x * tt; pos[i * 3 + 1] = v.y * tt + 0.5 * gravity * tt * tt; pos[i * 3 + 2] = v.z * tt;
      const a = t < 0 ? 0 : Math.max(0, 1 - tt / Lf[i]);
      col[i * 3] = color[0] * a * 3; col[i * 3 + 1] = color[1] * a * 3; col[i * 3 + 2] = color[2] * a * 3;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  pts.update(-1);
  return pts;
}

export function streak(color = 0xfff2dd) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const tmp = new THREE.Vector3();
  m.set = (a, b, r = 0.003, op = 0.7) => {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    tmp.subVectors(b, a); const L = tmp.length();
    m.scale.set(r, Math.max(L, 1e-4), r);
    if (L > 1e-5) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
    m.material.opacity = op; m.visible = op > 0.001 && L > 1e-4;
  };
  return m;
}

// ---------- red impact ripple overlay ----------
const NOISE = `
float h3(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export function rippleOverlay(target) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCenter: { value: new THREE.Vector3() }, uRadius: { value: 0 }, uAmp: { value: 0 },
      uTime: { value: 0 }, uRings: { value: 160 }, uSpot: { value: 0.04 }, uBlot: { value: 0 }, uSpotAmp: { value: 1 },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: NOISE + `
      uniform vec3 uCenter; uniform float uRadius,uAmp,uTime,uRings,uSpot,uBlot,uSpotAmp; varying vec3 vPos;
      void main(){
        float d = distance(vPos,uCenter);
        float front = 1.0 - smoothstep(uRadius*0.75, uRadius, d);
        float wob = n3(vPos*30.0)*0.012;
        float rings = pow(0.5+0.5*sin((d+wob*0.4)*uRings - uTime*9.0), 7.0);
        float fall = mix(1.0, 0.45, clamp(d/max(uRadius,1e-3),0.,1.));
        float bl = smoothstep(0.55, 0.8, n3(vPos*22.0 + vec3(0.,uTime*0.3,0.))*0.7 + n3(vPos*60.0)*0.3);
        float core = exp(-d*d/(uSpot*uSpot));
        float a = (rings*0.85*fall)*front*uAmp + bl*uBlot*front + core*uSpotAmp*uAmp;
        a = clamp(a,0.,1.);
        vec3 c = mix(vec3(0.9,0.05,0.06), vec3(1.0,0.45,0.42), core*0.6 + rings*0.25);
        gl_FragColor = vec4(c*(1.0+core*0.8), a*0.88);
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.FrontSide,
  });
  const m = new THREE.Mesh(target.geometry, mat);
  m.renderOrder = 5;
  target.add(m);
  return m;
}

function sph(r, mat, pos = [0, 0, 0], scl = [1, 1, 1], seg = 32) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  m.position.set(...pos); m.scale.set(...scl);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}