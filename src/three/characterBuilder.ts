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
  ringBoxLid: THREE.Group;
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

function makeTaperedSegment(
  rTop: number,
  rUpperMid: number,
  rLowerMid: number,
  rBot: number,
  height: number,
  segments = 20
): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(rBot, 0.02 * height),
    new THREE.Vector2(rLowerMid, 0.32 * height),
    new THREE.Vector2(rUpperMid, 0.68 * height),
    new THREE.Vector2(rTop, 0.97 * height),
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

  // Rubber or stacked leather outsole resting flush at y = -0.055 (ankle pivot at y = 0.055)
  const sole = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, 0.022, 0.215),
    soleMat
  );
  sole.position.set(0, -0.044, 0.046);
  sole.castShadow = true;
  shoe.add(sole);

  if (!isSneaker) {
    // Stacked derby heel block
    const heelBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.086, 0.016, 0.068),
      soleMat
    );
    heelBlock.position.set(0, -0.036, -0.028);
    shoe.add(heelBlock);
  }

  // Sculpted upper vamp + toe box
  const vampGeo = new THREE.CapsuleGeometry(0.039, 0.115, 6, 14);
  vampGeo.rotateX(Math.PI / 2);
  const vamp = new THREE.Mesh(vampGeo, shoeMat);
  vamp.scale.set(1.02, isSneaker ? 0.72 : 0.6, 1.0);
  vamp.position.set(0, -0.014, 0.048);
  vamp.castShadow = true;
  shoe.add(vamp);

  // Tapered toe cap
  const toe = new THREE.Mesh(
    new THREE.SphereGeometry(0.039, 14, 10),
    shoeMat
  );
  toe.scale.set(0.96, isSneaker ? 0.62 : 0.48, 1.12);
  toe.position.set(0, -0.02, 0.116);
  shoe.add(toe);

  // Tongue / lace bridge
  const tongue = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.022, 0.068),
    shoeMat
  );
  tongue.position.set(0, 0.008, 0.034);
  tongue.rotation.x = 0.26;
  shoe.add(tongue);

  // Heel counter
  const heel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.039, 0.042, 0.054, 16),
    shoeMat
  );
  heel.position.set(0, -0.002, -0.024);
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
  hip.position.set(xOffset, 0.925, 0);

  const hipCap = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.088 : 0.086, 18, 14),
    pantsMat
  );
  hipCap.scale.set(1.0, 0.94, 0.96);
  hipCap.castShadow = true;
  hip.add(hipCap);

  // Anatomically tapered thigh (44cm)
  const thighLen = 0.44;
  const thighGeo = makeTaperedSegment(
    isFemale ? 0.088 : 0.086,
    isFemale ? 0.081 : 0.082,
    isFemale ? 0.068 : 0.071,
    0.056,
    thighLen,
    20
  );
  thighGeo.translate(0, -thighLen, 0);
  const thigh = new THREE.Mesh(thighGeo, pantsMat);
  thigh.scale.set(1.0, 1.0, 0.95);
  thigh.castShadow = true;
  hip.add(thigh);

  // Tailored cargo pocket + top flap on Yashra's olive cargo trousers
  if (isFemale) {
    const sideSign = xOffset < 0 ? -1 : 1;
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.118, 0.086),
      pantsMat
    );
    pocket.position.set(sideSign * 0.078, -0.22, 0.006);
    pocket.rotation.z = sideSign * -0.05;
    pocket.castShadow = true;
    hip.add(pocket);

    const flap = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.026, 0.09),
      pantsMat
    );
    flap.position.set(sideSign * 0.081, -0.166, 0.006);
    flap.rotation.z = sideSign * -0.05;
    hip.add(flap);
  }

  // Knee pivot
  const knee = new THREE.Group();
  knee.position.set(0, -thighLen, 0);
  hip.add(knee);

  const kneeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.057, 16, 12),
    pantsMat
  );
  kneeCap.castShadow = true;
  knee.add(kneeCap);

  // Anatomically contoured calf/shin (43cm)
  const shinLen = 0.43;
  const shinGeo = makeTaperedSegment(0.056, 0.063, 0.054, 0.043, shinLen, 20);
  shinGeo.translate(0, -shinLen, 0);
  const shin = new THREE.Mesh(shinGeo, pantsMat);
  shin.castShadow = true;
  knee.add(shin);

  // Tailored trouser hem cuff
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.047, 0.049, 0.036, 16),
    pantsMat
  );
  cuff.position.set(0, -shinLen + 0.022, 0);
  cuff.castShadow = true;
  knee.add(cuff);

  // Ankle pivot (sits at y = 0.055 above ground)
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
  rolledSleeves: boolean,
  addWatch: boolean
): ArmRig {
  const shoulder = new THREE.Group();
  shoulder.position.set(xOffset, 0.345, 0);

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 16, 12),
    shirtMat
  );
  shoulderCap.scale.set(0.95, 1.0, 0.92);
  shoulderCap.castShadow = true;
  shoulder.add(shoulderCap);

  // Upper arm (28cm)
  const upperLen = 0.28;
  const upperGeo = makeTaperedSegment(0.051, 0.047, 0.043, 0.039, upperLen, 16);
  upperGeo.translate(0, -upperLen, 0);
  const upper = new THREE.Mesh(upperGeo, shirtMat);
  upper.castShadow = true;
  shoulder.add(upper);

  if (rolledSleeves) {
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.041, 0.01, 8, 16),
      shirtMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -upperLen + 0.02, 0);
    cuff.castShadow = true;
    shoulder.add(cuff);
  }

  // Elbow pivot
  const elbow = new THREE.Group();
  elbow.position.set(0, -upperLen, 0);
  shoulder.add(elbow);

  const elbowMat = rolledSleeves ? skinMat : shirtMat;
  const elbowCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 14, 10),
    elbowMat
  );
  elbowCap.castShadow = true;
  elbow.add(elbowCap);

  // Forearm with natural wrist taper (25cm)
  const foreLen = 0.25;
  const foreGeo = makeTaperedSegment(0.038, 0.04, 0.033, 0.027, foreLen, 16);
  foreGeo.translate(0, -foreLen, 0);
  const forearm = new THREE.Mesh(foreGeo, elbowMat);
  forearm.castShadow = true;
  elbow.add(forearm);

  if (!rolledSleeves) {
    const wristCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.033, 0.032, 14),
      shirtMat
    );
    wristCuff.position.set(0, -foreLen + 0.016, 0);
    elbow.add(wristCuff);
  } else if (addWatch) {
    const strapMat = new THREE.MeshStandardMaterial({
      color: 0x3b261b,
      roughness: 0.48,
    });
    const caseMat = new THREE.MeshStandardMaterial({
      color: 0xd8c392,
      roughness: 0.22,
      metalness: 0.85,
    });
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.018, 14),
      strapMat
    );
    strap.position.set(0, -foreLen + 0.032, 0);
    elbow.add(strap);

    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.007, 12),
      caseMat
    );
    dial.rotation.z = Math.PI / 2;
    dial.position.set(xOffset < 0 ? -0.03 : 0.03, -foreLen + 0.032, 0.004);
    elbow.add(dial);
  }

  // Sculpted human hand (palm + four individual fingers + thumb)
  const hand = new THREE.Group();
  hand.position.set(0, -foreLen, 0);
  elbow.add(hand);

  const palm = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, 0.056, 0.022),
    skinMat
  );
  palm.position.set(0, -0.028, 0);
  palm.castShadow = true;
  hand.add(palm);

  const fingerGeo = new THREE.CapsuleGeometry(0.0052, 0.034, 4, 6);
  const fingerOffsets = [-0.016, -0.0055, 0.0055, 0.016];
  const fingerScales = [0.92, 1.04, 0.98, 0.82];
  fingerOffsets.forEach((fx, idx) => {
    const f = new THREE.Mesh(fingerGeo, skinMat);
    f.scale.y = fingerScales[idx];
    f.position.set(fx, -0.072 * fingerScales[idx] + 0.003, 0.004);
    f.rotation.x = 0.14;
    hand.add(f);
  });

  const inward = xOffset < 0 ? 1 : -1;
  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0065, 0.024, 4, 8),
    skinMat
  );
  thumb.position.set(inward * 0.026, -0.025, 0.015);
  thumb.rotation.z = inward * -0.52;
  thumb.rotation.x = 0.25;
  hand.add(thumb);

  return { shoulder, elbow, hand };
}

function buildRingBox(): { ringBox: THREE.Group; ringBoxLid: THREE.Group } {
  const rb = new THREE.Group();
  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x8d152a,
    roughness: 0.62,
    metalness: 0.06,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe3be6b,
    roughness: 0.25,
    metalness: 0.85,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0xf8f3eb,
    roughness: 0.82,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4cf70,
    roughness: 0.16,
    metalness: 0.94,
  });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff5e4,
    emissiveIntensity: 0.85,
    roughness: 0.04,
    metalness: 0.18,
  });

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.084, 0.036, 0.084),
    velvetMat
  );
  base.castShadow = true;
  rb.add(base);

  const clasp = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.008, 0.006),
    trimGoldMat
  );
  clasp.position.set(0, 0.012, 0.043);
  rb.add(clasp);

  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.014, 0.068),
    cushionMat
  );
  cushion.position.y = 0.018;
  rb.add(cushion);

  // Hinged lid pivot at the back edge of the box so it flips smoothly open
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.018, -0.042);
  rb.add(lidPivot);

  const lidMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.084, 0.02, 0.084),
    velvetMat
  );
  lidMesh.position.set(0, 0.01, 0.042);
  lidMesh.castShadow = true;
  lidPivot.add(lidMesh);

  const lidLining = new THREE.Mesh(
    new THREE.PlaneGeometry(0.068, 0.068),
    cushionMat
  );
  lidLining.rotation.x = Math.PI / 2;
  lidLining.position.set(0, -0.0005, 0.042);
  lidPivot.add(lidLining);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.018, 0.0044, 10, 20),
    goldMat
  );
  band.position.set(0, 0.035, 0);
  rb.add(band);

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.0105, 0), gemMat);
  diamond.position.set(0, 0.054, 0);
  rb.add(diamond);

  return { ringBox: rb, ringBoxLid: lidPivot };
}

function buildFemaleHair(hairMat: THREE.Material): THREE.Group {
  const hair = new THREE.Group();

  // Fitted parted crown cap over oval cranium
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.128, 24, 18),
    hairMat
  );
  crown.scale.set(0.98, 1.05, 1.05);
  crown.position.set(0, 0.028, -0.018);
  crown.castShadow = true;
  hair.add(crown);

  // Layered flowing hair drape down the back & shoulders
  const drapeProfile = [
    new THREE.Vector2(0.015, -0.44),
    new THREE.Vector2(0.128, -0.42),
    new THREE.Vector2(0.146, -0.28),
    new THREE.Vector2(0.142, -0.14),
    new THREE.Vector2(0.132, -0.01),
    new THREE.Vector2(0.12, 0.065),
    new THREE.Vector2(0.001, 0.088),
  ];
  const drapeGeo = new THREE.LatheGeometry(
    drapeProfile,
    26,
    Math.PI * 0.46,
    Math.PI * 1.08
  );
  const drape = new THREE.Mesh(drapeGeo, hairMat);
  drape.position.set(0, 0.012, -0.024);
  drape.scale.set(1.02, 1.0, 0.94);
  drape.castShadow = true;
  hair.add(drape);

  // Soft cheek-framing front waves tucked smoothly behind ears
  [-1, 1].forEach((side) => {
    const strand = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.008, 0.132, 0.072),
      new THREE.Vector3(side * 0.064, 0.105, 0.095),
      new THREE.Vector3(side * 0.105, 0.045, 0.072),
      new THREE.Vector3(side * 0.115, -0.045, 0.018),
      new THREE.Vector3(side * 0.112, -0.19, -0.026),
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(strand, 16, 0.026, 10, false),
      hairMat
    );
    tube.scale.set(0.92, 1.0, 0.78);
    tube.castShadow = true;
    hair.add(tube);
  });

  return hair;
}

function buildMaleHair(hairMat: THREE.Material): THREE.Group {
  const hair = new THREE.Group();

  // Natural tapered back & temple base cap
  const base = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 18),
    hairMat
  );
  base.scale.set(0.98, 0.98, 1.04);
  base.position.set(0, 0.036, -0.018);
  base.castShadow = true;
  hair.add(base);

  // Sculpted tapered sideburns
  [-1, 1].forEach((side) => {
    const sideburn = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.064, 0.045),
      hairMat
    );
    sideburn.position.set(side * 0.102, 0.01, 0.016);
    hair.add(sideburn);
  });

  // Layered natural-volume swept hair locks
  const locks: Array<[number, number, number, number, number, number, number]> = [
    [0, 0.136, 0.008, 0.098, 0.056, 0.095, 0],
    [-0.052, 0.122, 0.038, 0.072, 0.05, 0.074, 0.18],
    [0.052, 0.124, 0.042, 0.074, 0.052, 0.076, -0.18],
    [0.012, 0.114, 0.076, 0.078, 0.046, 0.062, -0.1],
    [-0.058, 0.096, 0.072, 0.052, 0.044, 0.054, 0.22],
    [0.062, 0.098, 0.07, 0.054, 0.044, 0.054, -0.22],
    [-0.09, 0.082, 0.008, 0.052, 0.056, 0.064, 0.12],
    [0.09, 0.082, 0.008, 0.052, 0.056, 0.064, -0.12],
    [0, 0.112, -0.062, 0.096, 0.066, 0.072, 0],
  ];
  const lockGeo = new THREE.SphereGeometry(1, 14, 10);
  locks.forEach(([x, y, z, sx, sy, sz, rz]) => {
    const lock = new THREE.Mesh(lockGeo, hairMat);
    lock.position.set(x, y, z);
    lock.scale.set(sx, sy, sz);
    lock.rotation.z = rz;
    lock.castShadow = true;
    hair.add(lock);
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
    roughness: 0.56,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: spec.shirtColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: spec.pantsColor,
    roughness: 0.84,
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
    roughness: spec.isFemale ? 0.48 : 0.3,
    metalness: spec.isFemale ? 0.04 : 0.08,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: spec.soleColor,
    roughness: 0.65,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairColor,
    roughness: 0.46,
    metalness: 0.06,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x3b2619,
    roughness: 0.45,
    metalness: 0.08,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0xd4b679,
    roughness: 0.24,
    metalness: 0.85,
  });

  // Realistic human-proportioned legs (~50% height)
  const legSpread = spec.isFemale ? 0.088 : 0.094;
  const leftLeg = buildLeg(-legSpread, pantsMat, shoeMat, soleMat, spec.isFemale);
  const rightLeg = buildLeg(legSpread, pantsMat, shoeMat, soleMat, spec.isFemale);
  body.add(leftLeg.hip, rightLeg.hip);

  // Pelvis / Waist group (y = 0.925)
  const waist = new THREE.Group();
  waist.position.set(0, 0.925, 0);
  body.add(waist);

  const pelvisProfile = [
    new THREE.Vector2(0.001, -0.04),
    new THREE.Vector2(spec.isFemale ? 0.152 : 0.15, 0.0),
    new THREE.Vector2(spec.isFemale ? 0.158 : 0.148, 0.085),
    new THREE.Vector2(spec.isFemale ? 0.122 : 0.138, 0.175),
    new THREE.Vector2(0.001, 0.185),
  ];
  const pelvis = new THREE.Mesh(
    new THREE.LatheGeometry(pelvisProfile, 22),
    pantsMat
  );
  pelvis.scale.set(1.04, 1.0, 0.7);
  pelvis.castShadow = true;
  waist.add(pelvis);

  // Tailored waist belt & buckle
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(
      spec.isFemale ? 0.128 : 0.144,
      spec.isFemale ? 0.132 : 0.146,
      0.032,
      22
    ),
    beltMat
  );
  belt.scale.set(1.04, 1.0, 0.72);
  belt.position.y = 0.15;
  waist.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.034, 0.016),
    buckleMat
  );
  buckle.position.set(0, 0.15, spec.isFemale ? 0.095 : 0.105);
  waist.add(buckle);

  // Chest / Upper Torso (y = 0.14 above waist -> 1.065)
  const chest = new THREE.Group();
  chest.position.set(0, 0.14, 0);
  waist.add(chest);

  const torsoProfile = spec.isFemale
    ? [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.118, 0.01),
        new THREE.Vector2(0.146, 0.18),
        new THREE.Vector2(0.156, 0.32),
        new THREE.Vector2(0.126, 0.39),
        new THREE.Vector2(0.056, 0.43),
        new THREE.Vector2(0.001, 0.44),
      ]
    : [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.14, 0.01),
        new THREE.Vector2(0.168, 0.18),
        new THREE.Vector2(0.186, 0.335),
        new THREE.Vector2(0.148, 0.405),
        new THREE.Vector2(0.064, 0.435),
        new THREE.Vector2(0.001, 0.445),
      ];

  const torso = new THREE.Mesh(
    new THREE.LatheGeometry(torsoProfile, 24),
    shirtMat
  );
  torso.scale.set(1.04, 1.0, 0.66);
  torso.castShadow = true;
  chest.add(torso);

  if (vestMat) {
    // Sleek tailored olive waistcoat with lapels & horn buttons
    const vestProfile = [
      new THREE.Vector2(0.001, -0.015),
      new THREE.Vector2(0.148, 0.008),
      new THREE.Vector2(0.175, 0.18),
      new THREE.Vector2(0.188, 0.325),
      new THREE.Vector2(0.124, 0.385),
      new THREE.Vector2(0.074, 0.405),
      new THREE.Vector2(0.001, 0.41),
    ];
    const vest = new THREE.Mesh(
      new THREE.LatheGeometry(vestProfile, 24),
      vestMat
    );
    vest.scale.set(1.05, 1.0, 0.69);
    vest.castShadow = true;
    chest.add(vest);

    // Shirt V-neck front + crisp folded shirt collar
    const shirtV = new THREE.Mesh(
      new THREE.ConeGeometry(0.066, 0.16, 3),
      shirtMat
    );
    shirtV.rotation.x = Math.PI;
    shirtV.scale.set(1.06, 1.0, 0.32);
    shirtV.position.set(0, 0.32, 0.114);
    chest.add(shirtV);

    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.15, 0.012),
        vestMat
      );
      lapel.position.set(side * 0.036, 0.315, 0.122);
      lapel.rotation.z = side * -0.26;
      chest.add(lapel);
    });

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.066, 0.013, 8, 18),
      shirtMat
    );
    collar.rotation.x = Math.PI / 2 + 0.16;
    collar.position.set(0, 0.415, 0.01);
    chest.add(collar);

    const btnMat = new THREE.MeshStandardMaterial({
      color: 0x26281c,
      roughness: 0.38,
    });
    for (let b = 0; b < 3; b++) {
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0075, 0.0075, 0.008, 10),
        btnMat
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, 0.065 + b * 0.065, 0.128);
      chest.add(btn);
    }
  } else {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.059, 0.012, 8, 18),
      shirtMat
    );
    collar.rotation.x = Math.PI / 2 + 0.2;
    collar.position.set(0, 0.415, 0.012);
    chest.add(collar);
  }

  // Arms mounted cleanly to chest clavicle width
  const armX = spec.isFemale ? 0.175 : 0.205;
  const leftArm = buildArm(-armX, shirtMat, skinMat, !spec.isFemale, !spec.isFemale);
  const rightArm = buildArm(armX, shirtMat, skinMat, !spec.isFemale, false);
  chest.add(leftArm.shoulder, rightArm.shoulder);

  // Hinged velvet ring box in Berlin's right hand
  const { ringBox, ringBoxLid } = buildRingBox();
  ringBox.position.set(0, -0.068, 0.045);
  ringBox.visible = false;
  rightArm.hand.add(ringBox);

  // Natural human neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.041, 0.048, 0.115, 16),
    skinMat
  );
  neck.position.set(0, 0.46, 0);
  neck.castShadow = true;
  chest.add(neck);

  // Realistic sculpted oval head (~7.2-head human proportions)
  const head = new THREE.Group();
  head.position.set(0, 0.565, 0.008);
  chest.add(head);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 24, 20),
    skinMat
  );
  cranium.scale.set(0.9, 1.06, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted lower face, cheekbones, jawline & chin
  const jaw = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 20, 16),
    skinMat
  );
  jaw.scale.set(0.86, 1.06, 0.88);
  jaw.position.set(0, -0.044, 0.016);
  jaw.castShadow = true;
  head.add(jaw);

  // Ears tucked naturally against temples
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.021, 12, 10),
      skinMat
    );
    ear.scale.set(0.45, 1.05, 0.68);
    ear.position.set(side * 0.104, -0.012, -0.008);
    head.add(ear);
  });

  // Sculpted nose bridge + delicate nose tip
  const noseBridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.008, 0.028, 4, 8),
    skinMat
  );
  noseBridge.position.set(0, -0.006, 0.11);
  noseBridge.rotation.x = -0.22;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 10, 8),
    skinMat
  );
  noseTip.scale.set(1.0, 0.85, 1.05);
  noseTip.position.set(0, -0.022, 0.116);
  head.add(noseTip);

  // Curved face decal mapped accurately onto front facial oval
  const faceTex = createFaceTexture(spec.isFemale);
  const facePatch = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.121,
      20,
      16,
      Math.PI * 0.3,
      Math.PI * 0.4,
      Math.PI * 0.33,
      Math.PI * 0.36
    ),
    new THREE.MeshBasicMaterial({
      map: faceTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  facePatch.scale.set(0.91, 1.08, 0.98);
  facePatch.position.set(0, -0.004, 0.004);
  head.add(facePatch);

  // Layered realistic hair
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
    ringBoxLid,
    shadowDisc,
    baseScale,
    isFemale: spec.isFemale,
  };
}
