import * as THREE from 'three';
import { createContactShadowTexture, createFaceTexture } from './textures';

export interface LimbRig {
  hip: THREE.Group;
  knee: THREE.Group;
  ankle: THREE.Group;
}

export interface ArmRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  hand: THREE.Group;
}

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  waist: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftLeg: LimbRig;
  rightLeg: LimbRig;
  leftArm: ArmRig;
  rightArm: ArmRig;
  ringBox: THREE.Group;
  shadowDisc: THREE.Mesh;
  baseScale: number;
  isFemale: boolean;
}

export interface CharacterSpec {
  isFemale: boolean;
  heightMeters: number;
  skinColor: number;
  shirtColor: number;
  vestColor?: number;
  pantsColor: number;
  shoeColor: number;
  soleColor: number;
  hairColor: number;
}

function makeLatheSegment(
  rTop: number,
  rMid: number,
  rBot: number,
  height: number,
  segments = 20
): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(rBot, 0.02 * height),
    new THREE.Vector2(rMid, 0.5 * height),
    new THREE.Vector2(rTop, 0.96 * height),
    new THREE.Vector2(0.001, height),
  ];
  return new THREE.LatheGeometry(pts, segments);
}

function buildShoe(
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  isSneaker: boolean
): THREE.Group {
  const shoe = new THREE.Group();

  // Outsole resting flush at y = -0.05 (ankle pivot sits at y = 0.05)
  const soleGeo = new THREE.BoxGeometry(0.094, 0.024, 0.215);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, -0.038, 0.044);
  sole.castShadow = true;
  shoe.add(sole);

  // Sculpted upper shoe body
  const upperGeo = new THREE.CapsuleGeometry(0.042, 0.11, 6, 14);
  upperGeo.rotateX(Math.PI / 2);
  const upper = new THREE.Mesh(upperGeo, shoeMat);
  upper.scale.set(1.04, isSneaker ? 0.78 : 0.66, 1.0);
  upper.position.set(0, -0.008, 0.046);
  upper.castShadow = true;
  shoe.add(upper);

  // Heel counter
  const heel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.043, 0.045, 0.052, 16),
    shoeMat
  );
  heel.position.set(0, 0.003, -0.024);
  heel.castShadow = true;
  shoe.add(heel);

  return shoe;
}

function buildLeg(
  xOffset: number,
  pantsMat: THREE.Material,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
  isFemale: boolean
): LimbRig {
  const hip = new THREE.Group();
  hip.position.set(xOffset, 0.88, 0);

  const hipCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.094, 18, 14),
    pantsMat
  );
  hipCap.scale.set(1.0, 0.94, 0.96);
  hipCap.castShadow = true;
  hip.add(hipCap);

  // Tailored thigh
  const thighLen = 0.42;
  const thighGeo = makeLatheSegment(
    isFemale ? 0.092 : 0.095,
    isFemale ? 0.083 : 0.086,
    0.072,
    thighLen
  );
  thighGeo.translate(0, -thighLen, 0);
  const thigh = new THREE.Mesh(thighGeo, pantsMat);
  thigh.castShadow = true;
  hip.add(thigh);

  // Subtle side cargo pocket for Yashra's olive cargo trousers
  if (isFemale) {
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.115, 0.085),
      pantsMat
    );
    const sideSign = xOffset < 0 ? -1 : 1;
    pocket.position.set(sideSign * 0.082, -0.22, 0.006);
    pocket.rotation.z = sideSign * -0.04;
    pocket.castShadow = true;
    hip.add(pocket);
  }

  // Knee pivot
  const knee = new THREE.Group();
  knee.position.set(0, -thighLen, 0);
  hip.add(knee);

  const kneeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 16, 12),
    pantsMat
  );
  kneeCap.castShadow = true;
  knee.add(kneeCap);

  // Shin / Calf
  const shinLen = 0.41;
  const shinGeo = makeLatheSegment(0.072, 0.066, 0.052, shinLen);
  shinGeo.translate(0, -shinLen, 0);
  const shin = new THREE.Mesh(shinGeo, pantsMat);
  shin.castShadow = true;
  knee.add(shin);

  // Ankle cuff
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.058, 0.042, 16),
    pantsMat
  );
  cuff.position.set(0, -shinLen + 0.028, 0);
  cuff.castShadow = true;
  knee.add(cuff);

  // Ankle pivot (sits at y = 0.05 above ground)
  const ankle = new THREE.Group();
  ankle.position.set(0, -shinLen, 0);
  knee.add(ankle);

  const shoe = buildShoe(shoeMat, soleMat, isFemale);
  ankle.add(shoe);

  return { hip, knee, ankle };
}

function buildArm(
  xOffset: number,
  shirtMat: THREE.Material,
  skinMat: THREE.Material,
  rolledSleeves: boolean
): ArmRig {
  const shoulder = new THREE.Group();
  shoulder.position.set(xOffset, 0.31, 0);

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 16, 12),
    shirtMat
  );
  shoulderCap.scale.set(0.95, 1.0, 0.92);
  shoulderCap.castShadow = true;
  shoulder.add(shoulderCap);

  // Upper arm sleeve
  const upperLen = 0.27;
  const upperGeo = makeLatheSegment(0.056, 0.05, 0.045, upperLen, 16);
  upperGeo.translate(0, -upperLen, 0);
  const upper = new THREE.Mesh(upperGeo, shirtMat);
  upper.castShadow = true;
  shoulder.add(upper);

  if (rolledSleeves) {
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.046, 0.011, 8, 16),
      shirtMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -upperLen + 0.022, 0);
    cuff.castShadow = true;
    shoulder.add(cuff);
  }

  // Elbow pivot
  const elbow = new THREE.Group();
  elbow.position.set(0, -upperLen, 0);
  shoulder.add(elbow);

  const elbowMat = rolledSleeves ? skinMat : shirtMat;
  const elbowCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.043, 14, 10),
    elbowMat
  );
  elbowCap.castShadow = true;
  elbow.add(elbowCap);

  // Forearm
  const foreLen = 0.24;
  const foreGeo = makeLatheSegment(0.043, 0.039, 0.033, foreLen, 16);
  foreGeo.translate(0, -foreLen, 0);
  const forearm = new THREE.Mesh(foreGeo, elbowMat);
  forearm.castShadow = true;
  elbow.add(forearm);

  if (!rolledSleeves) {
    const wristCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.037, 0.03, 14),
      shirtMat
    );
    wristCuff.position.set(0, -foreLen + 0.015, 0);
    elbow.add(wristCuff);
  }

  // Hand pivot
  const hand = new THREE.Group();
  hand.position.set(0, -foreLen, 0);
  elbow.add(hand);

  const palm = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 14, 12),
    skinMat
  );
  palm.scale.set(0.76, 1.32, 0.56);
  palm.position.set(0, -0.04, 0);
  palm.castShadow = true;
  hand.add(palm);

  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.01, 0.024, 4, 8),
    skinMat
  );
  const inward = xOffset < 0 ? 1 : -1;
  thumb.position.set(inward * 0.02, -0.024, 0.016);
  thumb.rotation.z = inward * -0.45;
  hand.add(thumb);

  return { shoulder, elbow, hand };
}

function buildRingBox(): THREE.Group {
  const rb = new THREE.Group();
  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x9b182d,
    roughness: 0.65,
    metalness: 0.05,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0xf7f1e8,
    roughness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2cb68,
    roughness: 0.18,
    metalness: 0.92,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff5e4,
    emissiveIntensity: 0.65,
    roughness: 0.05,
    metalness: 0.15,
  });

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.082, 0.036, 0.082),
    velvetMat
  );
  base.castShadow = true;
  rb.add(base);

  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.066, 0.014, 0.066),
    cushionMat
  );
  cushion.position.y = 0.018;
  rb.add(cushion);

  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(0.082, 0.018, 0.082),
    velvetMat
  );
  lid.position.set(0, 0.052, -0.04);
  lid.rotation.x = -1.75;
  rb.add(lid);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.018, 0.0045, 10, 20),
    goldMat
  );
  band.position.set(0, 0.035, 0);
  rb.add(band);

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.01, 0), gemMat);
  diamond.position.set(0, 0.054, 0);
  rb.add(diamond);

  return rb;
}

function buildFemaleHair(hairMat: THREE.Material): THREE.Group {
  const hair = new THREE.Group();

  // Fitted crown cap wrapping upper/back cranium seamlessly
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.163, 24, 18),
    hairMat
  );
  crown.scale.set(1.02, 1.04, 1.06);
  crown.position.set(0, 0.024, -0.022);
  crown.castShadow = true;
  hair.add(crown);

  // Smooth continuous flowing hair drape down back & behind ears
  const drapeProfile = [
    new THREE.Vector2(0.02, -0.45),
    new THREE.Vector2(0.162, -0.43),
    new THREE.Vector2(0.172, -0.3),
    new THREE.Vector2(0.166, -0.15),
    new THREE.Vector2(0.158, -0.02),
    new THREE.Vector2(0.145, 0.06),
    new THREE.Vector2(0.001, 0.085),
  ];
  const drapeGeo = new THREE.LatheGeometry(
    drapeProfile,
    26,
    Math.PI * 0.48,
    Math.PI * 1.04
  );
  const drape = new THREE.Mesh(drapeGeo, hairMat);
  drape.position.set(0, 0.015, -0.028);
  drape.scale.set(1.04, 1.0, 0.94);
  drape.castShadow = true;
  hair.add(drape);

  // Soft swept front bangs & side locks tucked gently behind ears
  [-1, 1].forEach((side) => {
    const bangCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.008, 0.148, 0.098),
      new THREE.Vector3(side * 0.072, 0.122, 0.126),
      new THREE.Vector3(side * 0.128, 0.062, 0.092),
      new THREE.Vector3(side * 0.144, -0.035, 0.02),
      new THREE.Vector3(side * 0.138, -0.18, -0.03),
    ]);
    const bang = new THREE.Mesh(
      new THREE.TubeGeometry(bangCurve, 16, 0.032, 10, false),
      hairMat
    );
    bang.scale.set(0.92, 1.0, 0.78);
    bang.castShadow = true;
    hair.add(bang);
  });

  return hair;
}

function buildMaleHair(hairMat: THREE.Material): THREE.Group {
  const hair = new THREE.Group();

  // Soft cohesive base volume covering back, sides, and crown
  const base = new THREE.Mesh(
    new THREE.SphereGeometry(0.166, 24, 18),
    hairMat
  );
  base.scale.set(1.04, 0.98, 1.06);
  base.position.set(0, 0.038, -0.022);
  base.castShadow = true;
  hair.add(base);

  // Cohesive fluffy hair waves (larger, softer overlapping volumes without bumpy seams)
  const waves: Array<[number, number, number, number, number, number]> = [
    [0, 0.155, 0.01, 0.12, 0.075, 0.115],
    [-0.065, 0.135, 0.045, 0.088, 0.068, 0.088],
    [0.065, 0.135, 0.045, 0.088, 0.068, 0.088],
    [0, 0.122, 0.092, 0.095, 0.06, 0.075],
    [-0.072, 0.1, 0.092, 0.068, 0.056, 0.065],
    [0.072, 0.1, 0.092, 0.068, 0.056, 0.065],
    [-0.112, 0.09, 0.01, 0.068, 0.072, 0.078],
    [0.112, 0.09, 0.01, 0.068, 0.072, 0.078],
    [0, 0.13, -0.075, 0.115, 0.082, 0.088],
  ];
  const waveGeo = new THREE.SphereGeometry(1, 16, 12);
  waves.forEach(([x, y, z, sx, sy, sz]) => {
    const w = new THREE.Mesh(waveGeo, hairMat);
    w.position.set(x, y, z);
    w.scale.set(sx, sy, sz);
    w.castShadow = true;
    hair.add(w);
  });

  return hair;
}

export function buildCharacter(spec: CharacterSpec): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const baseScale = spec.heightMeters / 1.82;
  body.scale.setScalar(baseScale);
  root.add(body);

  // Soft grounded contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 24),
    shadowMat
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  const skinMat = new THREE.MeshStandardMaterial({
    color: spec.skinColor,
    roughness: 0.58,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: spec.shirtColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: spec.pantsColor,
    roughness: 0.82,
    metalness: 0.02,
  });
  const vestMat = spec.vestColor
    ? new THREE.MeshStandardMaterial({
        color: spec.vestColor,
        roughness: 0.72,
        metalness: 0.04,
      })
    : null;
  const shoeMat = new THREE.MeshStandardMaterial({
    color: spec.shoeColor,
    roughness: spec.isFemale ? 0.5 : 0.34,
    metalness: 0.04,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: spec.soleColor,
    roughness: 0.65,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairColor,
    roughness: 0.72,
    metalness: 0.02,
  });

  // Legs
  const leftLeg = buildLeg(-0.095, pantsMat, shoeMat, soleMat, spec.isFemale);
  const rightLeg = buildLeg(0.095, pantsMat, shoeMat, soleMat, spec.isFemale);
  body.add(leftLeg.hip, rightLeg.hip);

  // Waist / Pelvis group
  const waist = new THREE.Group();
  waist.position.set(0, 0.88, 0);
  body.add(waist);

  const pelvisProfile = [
    new THREE.Vector2(0.001, -0.04),
    new THREE.Vector2(0.168, 0.0),
    new THREE.Vector2(spec.isFemale ? 0.172 : 0.165, 0.09),
    new THREE.Vector2(spec.isFemale ? 0.138 : 0.155, 0.18),
    new THREE.Vector2(0.001, 0.19),
  ];
  const pelvis = new THREE.Mesh(
    new THREE.LatheGeometry(pelvisProfile, 22),
    pantsMat
  );
  pelvis.scale.set(1.04, 1.0, 0.72);
  pelvis.castShadow = true;
  waist.add(pelvis);

  // Chest / Upper Torso (overlaps pelvis cleanly at y = 0.14 so zero gap!)
  const chest = new THREE.Group();
  chest.position.set(0, 0.14, 0);
  waist.add(chest);

  const torsoProfile = spec.isFemale
    ? [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.135, 0.01),
        new THREE.Vector2(0.165, 0.18),
        new THREE.Vector2(0.178, 0.31),
        new THREE.Vector2(0.138, 0.38),
        new THREE.Vector2(0.065, 0.42),
        new THREE.Vector2(0.001, 0.43),
      ]
    : [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.156, 0.01),
        new THREE.Vector2(0.185, 0.18),
        new THREE.Vector2(0.205, 0.33),
        new THREE.Vector2(0.158, 0.4),
        new THREE.Vector2(0.072, 0.43),
        new THREE.Vector2(0.001, 0.44),
      ];

  const torso = new THREE.Mesh(
    new THREE.LatheGeometry(torsoProfile, 24),
    shirtMat
  );
  torso.scale.set(1.05, 1.0, 0.68);
  torso.castShadow = true;
  chest.add(torso);

  if (vestMat) {
    // Sleek tailored olive vest overlapping waist cleanly down to trouser line
    const vestProfile = [
      new THREE.Vector2(0.001, -0.025),
      new THREE.Vector2(0.164, 0.005),
      new THREE.Vector2(0.193, 0.18),
      new THREE.Vector2(0.204, 0.32),
      new THREE.Vector2(0.13, 0.38),
      new THREE.Vector2(0.082, 0.4),
      new THREE.Vector2(0.001, 0.405),
    ];
    const vest = new THREE.Mesh(
      new THREE.LatheGeometry(vestProfile, 24),
      vestMat
    );
    vest.scale.set(1.06, 1.0, 0.71);
    vest.castShadow = true;
    chest.add(vest);

    // Crisp white shirt V-neck collar & buttons on chest front
    const shirtV = new THREE.Mesh(
      new THREE.ConeGeometry(0.072, 0.15, 3),
      shirtMat
    );
    shirtV.rotation.x = Math.PI;
    shirtV.scale.set(1.1, 1.0, 0.35);
    shirtV.position.set(0, 0.315, 0.128);
    chest.add(shirtV);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.015, 8, 18),
      shirtMat
    );
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.405, 0.012);
    chest.add(collar);

    const btnMat = new THREE.MeshStandardMaterial({
      color: 0x26281c,
      roughness: 0.4,
    });
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 10),
        btnMat
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, 0.065 + b * 0.066, 0.142);
      chest.add(btn);
    }
  } else {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.013, 8, 18),
      shirtMat
    );
    collar.rotation.x = Math.PI / 2 + 0.18;
    collar.position.set(0, 0.405, 0.012);
    chest.add(collar);
  }

  // Arms mounted to chest
  const armX = spec.isFemale ? 0.2 : 0.228;
  const leftArm = buildArm(-armX, shirtMat, skinMat, !spec.isFemale);
  const rightArm = buildArm(armX, shirtMat, skinMat, !spec.isFemale);
  chest.add(leftArm.shoulder, rightArm.shoulder);

  // Ring box in Noah's right hand
  const ringBox = buildRingBox();
  ringBox.position.set(0, -0.075, 0.045);
  ringBox.visible = false;
  rightArm.hand.add(ringBox);

  // Neck + Head group
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.049, 0.055, 0.12, 16),
    skinMat
  );
  neck.position.set(0, 0.44, 0);
  neck.castShadow = true;
  chest.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.615, 0.01);
  chest.add(head);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 24, 20),
    skinMat
  );
  cranium.scale.set(0.95, 1.07, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 12, 10),
      skinMat
    );
    ear.scale.set(0.55, 1.0, 0.72);
    ear.position.set(side * 0.135, -0.01, -0.01);
    head.add(ear);
  });

  // Delicate sculpted nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 12, 10),
    skinMat
  );
  nose.scale.set(0.85, 1.05, 1.15);
  nose.position.set(0, -0.016, 0.138);
  head.add(nose);

  // Curved face decal
  const faceTex = createFaceTexture(spec.isFemale);
  const facePatch = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.148,
      20,
      16,
      Math.PI * 0.28,
      Math.PI * 0.44,
      Math.PI * 0.34,
      Math.PI * 0.34
    ),
    new THREE.MeshBasicMaterial({
      map: faceTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  facePatch.scale.set(0.95, 1.07, 0.96);
  head.add(facePatch);

  // Hair
  const hair = spec.isFemale ? buildFemaleHair(hairMat) : buildMaleHair(hairMat);
  head.add(hair);

  return {
    root,
    body,
    waist,
    chest,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    ringBox,
    shadowDisc,
    baseScale,
    isFemale: spec.isFemale,
  };
}
