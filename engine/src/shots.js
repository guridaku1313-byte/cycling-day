import * as THREE from 'three';
import { makeHuman } from './human.js';
import { bike, glycogen, muscleFiber, damagedMuscle, heart, bloodCells, kidney, thermometer, hospitalBed, cyclistOnBike, glowSprite, sparks, streak, rippleOverlay } from './props.js';
import { materials } from './materials.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';

export const DURATION = 32.5;

// [start, text, end?]
export const CAPTIONS = [
  [0.0, 'If you cycled'], [0.7, 'non stop'], [1.3, 'for a whole day'],
  [2.2, 'some people think'], [3.0, 'you would just get'], [3.6, 'super fit'],
  [4.4, 'But your legs'], [5.0, 'would hit a wall'],
  [5.8, 'After two hours'], [6.5, 'your glycogen'], [7.0, 'runs dry'],
  [7.7, 'Your muscles'], [8.3, 'start eating'], [8.9, 'themselves for fuel'],
  [9.7, 'By hour six'], [10.3, 'the damage piles up'], [10.9, 'faster than you can repair'],
  [11.7, 'Your heart works'], [12.3, 'overtime pumping'], [12.9, 'thickened blood'],
  [13.6, 'Kidneys struggle'], [14.2, 'filtering all the'], [14.8, 'broken proteins'],
  [15.5, 'At twelve hours'], [16.1, 'you are running on'], [16.7, 'stress hormones alone'],
  [17.4, 'Your core temperature'], [18.0, 'climbs past'], [18.6, 'safe limits'],
  [19.4, 'And by hour'], [20.0, 'twenty four'],
  [20.7, 'you would not be fit'],
  [21.4, 'you would be'], [21.9, 'in the hospital', 23.0],
];
// [fadeInStart, fullStart, fullEnd, fadeOutEnd] to black
export const FADES = [[4.2, 4.4, 4.5, 4.7]];

const toWorld = (obj, v) => obj.localToWorld(v.clone());
function surfaceHit(scene, target, from, to) {
  scene.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 10);
  const hits = rc.intersectObject(target, false);
  if (!hits.length) return { point: to.clone(), normal: from.clone().sub(to).normalize() };
  const n = hits[0].face.normal.clone().transformDirection(target.matrixWorld);
  return { point: hits[0].point, normal: n };
}
function idle(t, k = 1) { return Math.sin(t * 1.6) * 0.012 * k; }

// relaxed standing pose
const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
function standPose(h, t, extra = {}) {
  const p = { ...STAND, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}

// ============ SHOT 1: Cyclist riding strong at dawn ============
function shot1({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [2, 8, 3], sun: 2.0 });
  const human = makeHuman('cyclist');
  const bikeGroup = bike();
  scene.add(human.root);
  scene.add(bikeGroup);

  // position cyclist on bike
  cyclistOnBike(human, bikeGroup, 0);

  // road surface
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.9 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = -0.001;
  road.receiveShadow = true;
  scene.add(road);

  // distant trees
  for (let i = -20; i <= 20; i += 4) {
    for (const side of [-1, 1]) {
      const tree = new THREE.Group();
      tree.add(new THREE.Mesh(
        new THREE.ConeGeometry(0.6, 1.8, 8),
        materials().cloth.clone()
      ).position.set(0, 0.9, 0));
      tree.add(new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 1.2, 8),
        materials().wood
      ).position.set(0, -0.3, 0));
      tree.position.set(i + Math.random() * 0.5, 0, side * 6 + Math.random() * 1);
      scene.add(tree);
    }
  }

  const c = cam(38);
  return {
    scene, camera: c,
    update(t) {
      const pedalPhase = (t * 1.5) % 1;
      cyclistOnBike(human, bikeGroup, pedalPhase);

      // camera follows from side, slight dolly
      const k = easeInOut(range(t, 0, 3.8));
      const cp = [lerp(-2.5, -3.2, k), lerp(1.2, 1.0, k), lerp(4.5, 3.8, k)];
      const look = [lerp(0, 0.2, k), 0.9, 0];
      const s = shake(t, 0.8);
      place(c, [cp[0] + s[0], cp[1] + s[1], cp[2]], look);
      return { dof: { focus: c.position.distanceTo(V(0, 0.9, 0)), aperture: 0.003, maxblur: 0.008 }, bloom: 0.3 };
    },
  };
}

// ============ SHOT 2: Glycogen depleting - molecular view ============
function shot2({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5, sunDir: [1, 5, 3] });
  const glyco = glycogen();
  glyco.position.set(0, 0.5, 0);
  scene.add(glyco);

  // glucose units floating away
  const glucoseUnits = [];
  for (let i = 0; i < 12; i++) {
    const gu = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      gu.add(new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 12, 8),
        materials().copper
      ).position.set(Math.cos(j * 1.5) * 0.03, Math.sin(j * 1.5) * 0.03, 0));
    }
    glucoseUnits.push({ group: gu, angle: Math.random() * Math.PI * 2, radius: 0.08, speed: 0.5 + Math.random() * 0.8, height: 0 });
    scene.add(gu);
  }

  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      // central glycogen shrinking
      const shrink = easeOut(range(t, 0, 3.5));
      glyco.scale.setScalar(1 - shrink * 0.7);
      glyco.rotation.y = t * 0.3;

      // glucose units spiraling out
      glucoseUnits.forEach((gu, i) => {
        gu.angle += gu.speed * 0.02;
        gu.radius += 0.015;
        gu.height -= 0.003;
        gu.group.position.set(
          Math.cos(gu.angle) * gu.radius,
          0.5 + gu.height,
          Math.sin(gu.angle) * gu.radius
        );
        gu.group.rotation.y = t * 2;
      });

      const k = easeInOut(range(t, 0, 3.8));
      place(c, [lerp(0.4, 0.2, k), lerp(0.6, 0.5, k), lerp(1.0, 0.8, k)], [0, 0.5, 0]);
      return { dof: { focus: 0.9, aperture: 0.02, maxblur: 0.03 }, bloom: 0.5 };
    },
  };
}

// ============ SHOT 3: Muscle fibers tearing ============
function shot3({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.2, sunDir: [1, 4, 2] });
  const fiber = damagedMuscle();
  fiber.position.set(0, 0, 0);
  scene.add(fiber);

  // inflammatory particles
  const inflam = sparks(80, { speed: 0.3, spread: 0.8, gravity: 0, life: 2, size: 0.015, seed: 42, color: [1, 0.3, 0.1] });
  inflam.position.set(0, 0, 0);
  scene.add(inflam);

  const c = cam(28);
  return {
    scene, camera: c,
    update(t) {
      fiber.rotation.y = t * 0.15;
      inflam.update(t);

      const k = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(-0.3, -0.2, k), lerp(0.2, 0.1, k), lerp(0.8, 0.6, k)], [0, 0, 0]);
      return { dof: { focus: 0.6, aperture: 0.03, maxblur: 0.04 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 4: Heart strain - pumping thickened blood ============
function shot4({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.5, sunDir: [1, 4, 2] });
  const h = heart();
  h.position.set(0, 0.2, 0);
  scene.add(h);

  const blood = bloodCells(50);
  blood.position.set(0, 0.2, 0);
  scene.add(blood);

  const vessels = new THREE.Group();
  // aorta arch
  const aortaCurve = new THREE.CatmullRomCurve3([
    V(0, 0.27, 0), V(0.05, 0.35, 0), V(0.1, 0.4, -0.05), V(0.12, 0.45, -0.12)
  ]);
  const aortaGeo = new THREE.TubeGeometry(aortaCurve, 20, 0.012, 8, false);
  vessels.add(new THREE.Mesh(aortaGeo, materials().skin.clone()));
  // vena cava
  const venaCurve = new THREE.CatmullRomCurve3([
    V(0, 0.13, -0.04), V(0, 0.05, -0.04), V(0, -0.05, -0.04)
  ]);
  const venaGeo = new THREE.TubeGeometry(venaCurve, 15, 0.01, 8, false);
  vessels.add(new THREE.Mesh(venaGeo, materials().skin.clone()));
  scene.add(vessels);

  const c = cam(30);
  const beatPeriod = 0.6; // faster heart rate
  return {
    scene, camera: c,
    update(t) {
      // heart beat animation
      const beat = (Math.sin(t / beatPeriod * Math.PI * 2) + 1) / 2;
      const squeeze = easeInOut(beat);
      h.scale.setScalar(1 - squeeze * 0.15);

      // blood cells pulsing through vessels
      blood.children.forEach((cell, i) => {
        const phase = (t * 1.5 + i * 0.13) % 1;
        const pos = aortaCurve.getPoint(phase);
        cell.position.copy(pos);
      });

      const k = easeInOut(range(t, 0, 3.5));
      place(c, [lerp(-0.25, -0.15, k), lerp(0.35, 0.3, k), lerp(0.9, 0.7, k)], [0, 0.25, 0]);
      return { dof: { focus: 0.75, aperture: 0.02, maxblur: 0.03 }, bloom: 0.35 };
    },
  };
}

// ============ SHOT 5: Kidney filtering broken proteins ============
function shot5({ makeStage }) {
  const scene = makeStage({ shadowSize: 1.2, sunDir: [1, 4, 2] });
  const k1 = kidney(); k1.position.set(-0.15, 0, 0); scene.add(k1);
  const k2 = kidney(); k2.position.set(0.15, 0, 0); scene.add(k2);

  // protein debris
  const debris = [];
  for (let i = 0; i < 30; i++) {
    const d = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.01, 0.01),
      materials().mouth
    );
    d.position.set((Math.random()-0.5)*0.4, Math.random()*0.3, (Math.random()-0.5)*0.2);
    debris.push({ mesh: d, speed: 0.02 + Math.random() * 0.03, drift: (Math.random()-0.5)*0.01 });
    scene.add(d);
  }

  const c = cam(30);
  return {
    scene, camera: c,
    update(t) {
      debris.forEach(d => {
        d.mesh.position.y -= d.speed;
        d.mesh.position.x += d.drift;
        d.mesh.rotation.x += 0.02;
        d.mesh.rotation.y += 0.03;
        if (d.mesh.position.y < -0.2) {
          d.mesh.position.y = 0.3;
          d.mesh.position.x = (Math.random()-0.5)*0.4;
        }
      });

      const k = easeInOut(range(t, 0, 3.2));
      place(c, [lerp(-0.2, -0.1, k), lerp(0.15, 0.1, k), lerp(0.7, 0.5, k)], [0, 0, 0]);
      return { dof: { focus: 0.55, aperture: 0.02, maxblur: 0.03 }, bloom: 0.25 };
    },
  };
}

// ============ SHOT 6: Core temperature rising - thermometer ============
function shot6({ makeStage }) {
  const scene = makeStage({ shadowSize: 1, sunDir: [1, 4, 2] });
  const thermo = thermometer();
  thermo.position.set(0, 0.2, 0);
  scene.add(thermo);

  // sweat drops
  const sweat = [];
  for (let i = 0; i < 15; i++) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.006, 8, 6),
      new THREE.MeshPhysicalMaterial({ color: 0x88ccff, metalness: 0, roughness: 0.1, transmission: 0.9, clearcoat: 1 })
    );
    drop.position.set((Math.random()-0.5)*0.2, 0.5 + Math.random()*0.3, (Math.random()-0.5)*0.2);
    sweat.push({ mesh: drop, speed: 0.05 + Math.random() * 0.1 });
    scene.add(drop);
  }

  // heat waves
  const heatGeo = new THREE.PlaneGeometry(0.3, 0.4);
  const heatMat = new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.15, side: THREE.DoubleSide });
  const heat = new THREE.Mesh(heatGeo, heatMat);
  heat.position.set(0, 0.5, 0.2);
  heat.rotation.x = -0.2;
  scene.add(heat);

  const c = cam(32);
  return {
    scene, camera: c,
    update(t) {
      // mercury rising
      const tempRise = easeOut(range(t, 0, 4.5));
      thermo.mercury.scale.y = 0.2 + tempRise * 2.5;
      thermo.mercury.position.y = 0.02 + tempRise * 0.15;
      thermo.mercury.material.emissiveIntensity = 0.3 + tempRise * 0.7;
      thermo.mercury.material.emissive = new THREE.Color().lerpColors(
        new THREE.Color(0x00ffff), new THREE.Color(0xff0000), tempRise
      );

      // sweat falling
      sweat.forEach(s => {
        s.mesh.position.y -= s.speed * 0.02;
        if (s.mesh.position.y < 0) {
          s.mesh.position.y = 0.8;
          s.mesh.position.x = (Math.random()-0.5)*0.2;
        }
      });

      // heat wave distortion
      heat.material.opacity = 0.1 + 0.15 * Math.sin(t * 5);
      heat.scale.y = 1 + 0.2 * Math.sin(t * 3);

      const k = easeInOut(range(t, 0, 4.5));
      place(c, [lerp(0.2, 0.1, k), lerp(0.4, 0.3, k), lerp(0.7, 0.5, k)], [0, 0.4, 0]);
      return { dof: { focus: 0.55, aperture: 0.015, maxblur: 0.02 }, bloom: 0.4 };
    },
  };
}

// ============ SHOT 7: Cyclist collapsing / hospital payoff ============
function shot7({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [1, 5, 3], sun: 1.5 });
  const bed = hospitalBed();
  scene.add(bed);

  const human = makeHuman('cyclist');
  human.root.position.set(0, 0.18, 0);
  human.root.rotation.y = Math.PI;
  scene.add(human.root);

  // IV bag
  const ivBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.12, 0.04),
    new THREE.MeshPhysicalMaterial({ color: 0x88ccff, metalness: 0, roughness: 0.2, transmission: 0.5, clearcoat: 1 })
  );
  ivBag.position.set(-0.5, 0.7, 0.2);
  scene.add(ivBag);

  // IV tube
  const tubeCurve = new THREE.CatmullRomCurve3([
    V(-0.5, 0.64, 0.2), V(-0.4, 0.5, 0.15), V(-0.2, 0.35, 0.1), V(-0.05, 0.25, 0.05)
  ]);
  const tubeGeo = new THREE.TubeGeometry(tubeCurve, 15, 0.003, 8, false);
  scene.add(new THREE.Mesh(tubeGeo, materials().leather));

  // heart monitor line
  const monitorGeo = new THREE.BufferGeometry();
  const monitorPts = [];
  for (let i = 0; i < 100; i++) monitorPts.push(new THREE.Vector3((i-50)*0.02, 0, 0));
  monitorGeo.setFromPoints(monitorPts);
  const monitorMat = new THREE.LineBasicMaterial({ color: 0x00ff44, transparent: true, opacity: 0.8 });
  const monitorLine = new THREE.Line(monitorGeo, monitorMat);
  monitorLine.position.set(-0.5, 0.8, -0.3);
  monitorLine.rotation.y = -0.5;
  scene.add(monitorLine);

  const c = cam(42);
  return {
    scene, camera: c,
    update(t) {
      // patient lying still, slight breathing
      const breath = Math.sin(t * 0.8) * 0.02;
      human.setPose({
        pelvis: [0, 0, 0], drop: 0,
        spine: [-0.1, 0, 0], chest: [-0.05 + breath, 0, 0],
        neck: [0.1, 0, 0], head: [0, 0, 0],
        lSh: [-0.2, 0, 0.2], lEl: [-0.5, 0, 0], lWr: [0, 0, 0],
        rSh: [-0.2, 0, -0.2], rEl: [-0.5, 0, 0], rWr: [0, 0, 0],
        lHip: [0.1, 0, 0], lKn: [0.3, 0, 0], lAn: [-0.2, 0, 0],
        rHip: [0.1, 0, 0], rKn: [0.3, 0, 0], rAn: [-0.2, 0, 0],
      });
      human.setMouth(0.05 + Math.sin(t * 2) * 0.03);

      // heart monitor animation
      const positions = monitorLine.geometry.attributes.position;
      for (let i = 0; i < 100; i++) {
        const x = (i - 50) * 0.02;
        let y = 0;
        const wavePos = (t * 3 + i * 0.1) % 10;
        if (wavePos < 1) y = Math.sin(wavePos * Math.PI) * 0.03;
        else if (wavePos < 1.5) y = Math.sin((wavePos - 1) * Math.PI * 2) * 0.01;
        positions.setY(i, y);
      }
      positions.needsUpdate = true;

      // slow camera push in
      const k = easeInOut(range(t, 0, 5));
      place(c,
        [lerp(-0.3, -0.1, k), lerp(0.6, 0.55, k), lerp(1.8, 1.2, k)],
        [0, 0.4, 0]
      );
      return { dof: { focus: c.position.distanceTo(V(0, 0.4, 0)), aperture: 0.004, maxblur: 0.01 }, bloom: 0.2 };
    },
  };
}

export const SHOTS = [
  { start: 0.0, end: 4.2, build: shot1 },      // "If you cycled non stop for a whole day"
  { start: 4.2, end: 5.6, build: shot2 },       // "some people think you would just get super fit" + BUT
  { start: 5.6, end: 9.0, build: shot3 },       // "But your legs would hit a wall... glycogen runs dry... muscles eating themselves"
  { start: 9.0, end: 12.5, build: shot4 },      // "By hour six... heart works overtime pumping thickened blood"
  { start: 12.5, end: 16.0, build: shot5 },     // "Kidneys struggle filtering all the broken proteins"
  { start: 16.0, end: 20.5, build: shot6 },     // "At twelve hours... core temperature climbs past safe limits"
  { start: 20.5, end: DURATION + 1, build: shot7 }, // "And by hour twenty four you would not be fit... in the hospital"
];