import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GalleryConfig } from '../config/galleryConfig';
import { MUSEUM_BOUNDS } from '../state/museumState';
import { buildCharacter, CharacterRig } from './characterBuilder';
import {
  createCeilingGridTexture,
  createFallbackArtTexture,
  createHeroPlaceholderTexture,
  createLimestoneFloorTextures,
  createPlaqueTexture,
  createProposalBoardTexture,
} from './textures';

export interface FloatingHeart {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  speed: number;
  phase: number;
  y: number;
}

export interface MuseumSceneHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  her: CharacterRig;
  him: CharacterRig;
  sunLight: THREE.DirectionalLight;
  setHeroPhoto: (src: string) => void;
  setBoardSaidYes: (saidYes: boolean) => void;
  updateHearts: (dt: number, active: boolean) => void;
  dispose: () => void;
}

interface FrameHandle {
  group: THREE.Group;
  photoMesh: THREE.Mesh;
  innerW: number;
  innerH: number;
}

export function createMuseumScene(
  renderer: THREE.WebGLRenderer,
  config: GalleryConfig,
  isSoftwareGl: boolean,
  isMobile = false
): MuseumSceneHandle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161416);
  scene.fog = new THREE.Fog(0x181618, 28, 70);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 110);

  const disposables: Array<{ dispose: () => void }> = [];

  // Studio/Gallery IBL via RoomEnvironment (guarded so restricted PC GPUs fall back cleanly)
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const pmremRt = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = pmremRt.texture;
    scene.environmentIntensity = 0.52;
    roomEnv.dispose();
    disposables.push(pmremRt, pmrem);
  } catch {
    // Fallback to hemisphere + directional + gallery lights
  }

  const anisotropy = isSoftwareGl
    ? 1
    : Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const {
    HALL_CENTER_X: HX,
    HALL_LENGTH: HL,
    HALL_WIDTH: HW,
    HALL_HEIGHT: HH,
    BACK_Z: BZ,
    HERO_X: HERO,
    PROPOSAL_X: S4,
  } = MUSEUM_BOUNDS;

  // ---------- 1. Gallery Floor, Walls, Ceiling & Lighting Tracks ----------
  const floorTex = createLimestoneFloorTextures(anisotropy);
  trackTex(floorTex.map);
  trackTex(floorTex.roughnessMap);
  trackTex(floorTex.bumpMap);

  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex.map,
      roughnessMap: floorTex.roughnessMap,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.9,
      metalness: 0.05,
      envMapIntensity: 0.85,
    })
  );
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(HL, HW)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(HX, 0, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbebbb4,
      roughness: 0.94,
      metalness: 0.01,
    })
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa8a59e,
      roughness: 0.88,
    })
  );

  const addWall = (
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    ry = 0
  ) => {
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), wallMat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    scene.add(m);
  };

  addWall(HL, HH, HX, HH / 2, BZ, 0);
  addWall(HL, HH, HX, HH / 2, HW / 2, Math.PI);
  addWall(HW, HH, HX - HL / 2, HH / 2, 0, Math.PI / 2);
  addWall(HW, HH, HX + HL / 2, HH / 2, 0, -Math.PI / 2);

  // Subtle architectural baseboard along back wall
  const baseboard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(HL, 0.14, 0.05)),
    trimMat
  );
  baseboard.position.set(HX, 0.07, BZ + 0.025);
  scene.add(baseboard);

  // Dark acoustic coffered ceiling
  const ceilTex = trackTex(createCeilingGridTexture(anisotropy));
  const ceilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ceilTex,
      roughness: 0.94,
    })
  );
  const ceiling = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(HL, HW)),
    ceilMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(HX, HH, 0);
  scene.add(ceiling);

  // Ceiling lighting track rails + sculpted canister fixtures
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0e0d0f,
      roughness: 0.45,
      metalness: 0.55,
    })
  );
  const fixtureBodyGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 12));
  const fixtureLensGeo = trackGeo(new THREE.CircleGeometry(0.058, 12));
  const fixtureLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      emissive: 0xffebd0,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );

  [-5.1, -1.6, 2.2].forEach((rz) => {
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(HL, 0.06, 0.08)),
      railMat
    );
    rail.position.set(HX, HH - 0.04, rz);
    scene.add(rail);
  });

  const addTrackLightFixture = (x: number, railZ: number, aimX: number, aimZ: number) => {
    const fixture = new THREE.Group();
    fixture.position.set(x, HH - 0.14, railZ);
    const body = new THREE.Mesh(fixtureBodyGeo, railMat);
    body.rotation.x = Math.PI / 2;
    const lens = new THREE.Mesh(fixtureLensGeo, fixtureLensMat);
    lens.position.z = 0.112;
    fixture.add(body, lens);
    fixture.lookAt(aimX, 2.6, aimZ);
    scene.add(fixture);
  };

  // ---------- 2. Lighting Rig (Warm/Cool Contrast + Gallery Spots) ----------
  const hemi = new THREE.HemisphereLight(0xfff5e6, 0x625750, 0.42);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xffecd6, 0.72);
  sunLight.position.set(HERO + 3, 6.2, 4.5);
  sunLight.target.position.set(HERO, 0, -3);
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    const shadowRes = isMobile ? 512 : 1024;
    sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    sunLight.shadow.camera.left = -7;
    sunLight.shadow.camera.right = 7;
    sunLight.shadow.camera.top = 7;
    sunLight.shadow.camera.bottom = -7;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 22;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
  }
  scene.add(sunLight, sunLight.target);

  // 4 warm gallery fill PointLights spaced cleanly along the corridor
  [-4, 11, 24, 35.5].forEach((lx) => {
    const pt = new THREE.PointLight(0xffe6ca, 1.9, 20, 1.8);
    pt.position.set(lx, 5.4, -1.6);
    scene.add(pt);
  });

  // ---------- 3. Gallery Frames Builder ----------
  const frameBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x131113, roughness: 0.42, metalness: 0.15 })
  );
  const frameWarmMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a181a, roughness: 0.36, metalness: 0.2 })
  );
  const matBoardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf9f7f2, roughness: 0.92 })
  );
  const glazeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.04,
      roughness: 0.08,
      metalness: 0.1,
    })
  );

  function createGalleryFrame(
    x: number,
    w: number,
    h: number,
    tex: THREE.Texture,
    isHero: boolean,
    withSpotlight: boolean
  ): FrameHandle {
    const g = new THREE.Group();
    g.position.set(x, isHero ? 3.2 : 2.85, BZ + (isHero ? 0.16 : 0.12));
    scene.add(g);

    const fw = isHero ? 0.07 : 0.055;
    const matMargin = isHero ? 0.16 : 0.18;
    const totalW = w + 2 * (matMargin + fw);
    const totalH = h + 2 * (matMargin + fw);
    const fm = isHero ? frameWarmMat : frameBlackMat;

    const bars: Array<[number, number, number, number]> = [
      [0, totalH / 2 - fw / 2, totalW, fw],
      [0, -totalH / 2 + fw / 2, totalW, fw],
      [-totalW / 2 + fw / 2, 0, fw, totalH],
      [totalW / 2 - fw / 2, 0, fw, totalH],
    ];
    bars.forEach(([bx, by, bw, bh]) => {
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bw, bh, 0.09)),
        fm
      );
      bar.position.set(bx, by, 0.045);
      bar.castShadow = !isSoftwareGl;
      g.add(bar);
    });

    const backing = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(totalW - 2 * fw, totalH - 2 * fw)),
      matBoardMat
    );
    backing.position.z = 0.02;
    g.add(backing);

    const photoMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        roughness: 0.55,
      })
    );
    const photoMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, h)),
      photoMat
    );
    photoMesh.position.z = 0.032;
    g.add(photoMesh);

    const glass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(w, h)),
      glazeMat
    );
    glass.position.z = 0.058;
    g.add(glass);

    addTrackLightFixture(x, -5.1, x, BZ + 0.15);

    if (withSpotlight) {
      const sp = new THREE.SpotLight(
        0xfff2e0,
        isHero ? 14 : 6.5,
        15,
        isHero ? 0.58 : 0.48,
        0.78,
        1.6
      );
      sp.position.set(0, 3.2, 2.2);
      sp.target = photoMesh;
      g.add(sp);
    }

    return { group: g, photoMesh, innerW: w, innerH: h };
  }

  function applyImageToFrame(frame: FrameHandle, src: string) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const upload = () => {
        const tex = trackTex(new THREE.Texture(img));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = anisotropy;
        tex.needsUpdate = true;

        const mat = frame.photoMesh.material as THREE.MeshStandardMaterial;
        mat.map = tex;
        mat.needsUpdate = true;

        const ratio = img.width / img.height;
        const boxRatio = frame.innerW / frame.innerH;
        frame.photoMesh.scale.set(
          ratio > boxRatio ? 1 : ratio / boxRatio,
          ratio > boxRatio ? boxRatio / ratio : 1,
          1
        );
      };
      if (typeof img.decode === 'function') {
        img.decode().then(upload, upload);
      } else {
        upload();
      }
    };
    img.src = src;
  }

  // ---------- 4. Hero Black Feature Alcove & Large Hero Frame ----------
  const alcoveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0c0c0e,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const alcoveWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.6, HH, 0.12)),
    alcoveMat
  );
  alcoveWall.position.set(HERO, HH / 2, BZ + 0.06);
  alcoveWall.receiveShadow = true;
  scene.add(alcoveWall);

  // Subtle side lighting fixtures aimed at hero frame
  addTrackLightFixture(HERO - 1.5, -5.1, HERO, BZ + 0.2);
  addTrackLightFixture(HERO + 1.5, -5.1, HERO, BZ + 0.2);

  const heroPlaceholderTex = trackTex(createHeroPlaceholderTexture(anisotropy));
  // Large hero frame preserved at generous scale (2.68m x 4.8m)!
  const heroFrame = createGalleryFrame(
    HERO,
    2.68,
    4.8,
    heroPlaceholderTex,
    true,
    true
  );

  // White museum pedestal bench + angled dark museum plaque in front of hero frame
  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.58 })
  );
  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.7, 0.78, 1.1)),
    plinthMat
  );
  plinth.position.set(HERO + 0.2, 0.39, BZ + 2.05);
  plinth.castShadow = !isSoftwareGl;
  plinth.receiveShadow = true;
  scene.add(plinth);

  const plaqueTex = trackTex(
    createPlaqueTexture(
      config.NAME,
      config.PLAQUE_SUBTITLE,
      config.PLAQUE_YEAR,
      anisotropy
    )
  );
  const plaqueBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.12, 0.045, 0.66)),
    frameBlackMat
  );
  plaqueBase.position.set(HERO + 0.2, 0.81, BZ + 2.02);
  plaqueBase.rotation.x = 0.36;
  scene.add(plaqueBase);

  const plaqueFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.04, 0.58)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: plaqueTex, roughness: 0.45 }))
  );
  plaqueFace.position.set(HERO + 0.2, 0.835, BZ + 2.04);
  plaqueFace.rotation.x = -Math.PI / 2 + 0.36;
  scene.add(plaqueFace);

  // ---------- 5. Framed Gallery Memories Along Corridor ----------
  const memorySlots: Array<[number, number]> = [
    [-2.5, 1],
    [2.0, 2],
    [19.8, 1],
    [24.0, 2],
    [28.2, 3],
  ];
  const photos = config.MEMORIES.length ? config.MEMORIES : [config.PHOTO_SRC];

  memorySlots.forEach(([fx, idx], slotIdx) => {
    const src = photos[idx % photos.length];
    const fallbackTex = trackTex(createFallbackArtTexture(slotIdx, anisotropy));
    if (!src) {
      createGalleryFrame(fx, 1.85, 2.4, fallbackTex, false, false);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const upload = () => {
        const r = img.width / img.height;
        const w = r < 1 ? 2.55 * r : 2.55;
        const h = w / r;
        const tex = trackTex(new THREE.Texture(img));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        createGalleryFrame(fx, w, h, tex, false, false);
      };
      if (typeof img.decode === 'function') {
        img.decode().then(upload, upload);
      } else {
        upload();
      }
    };
    img.src = src;
  });

  // Minimalist gallery benches & ceramic pedestal sculptures
  const benchMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xedeae3, roughness: 0.72 })
  );
  [1.0, 21.8, 27.2].forEach((bx) => {
    const bench = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.3, 0.44, 0.68)),
      benchMat
    );
    bench.position.set(bx, 0.22, BZ + 1.55);
    bench.castShadow = !isSoftwareGl;
    bench.receiveShadow = true;
    scene.add(bench);
  });

  const sculptureMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9d4ca, roughness: 0.28, metalness: 0.08 })
  );
  [
    [4.5, 1.45],
    [17.6, 1.45],
  ].forEach(([px, dz]) => {
    const ped = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 1.08, 0.68)),
      plinthMat
    );
    ped.position.set(px, 0.54, BZ + dz);
    ped.castShadow = !isSoftwareGl;
    ped.receiveShadow = true;
    scene.add(ped);

    const orb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.35, 24, 18)),
      sculptureMat
    );
    orb.position.set(px, 1.43, BZ + dz);
    orb.castShadow = !isSoftwareGl;
    scene.add(orb);
  });

  // ---------- 6. Proposal Wall Display Board & Foreground Bench ----------
  const boardState = createProposalBoardTexture(config.HIS_NAME, anisotropy);
  trackTex(boardState.texture);

  const boardW = 5.4;
  const boardH = 3.1;
  const boardGroup = new THREE.Group();
  boardGroup.position.set(S4, 3.28, BZ + 0.14);
  scene.add(boardGroup);

  const boardFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boardW + 0.22, boardH + 0.22, 0.1)),
    frameBlackMat
  );
  boardFrame.castShadow = !isSoftwareGl;
  boardGroup.add(boardFrame);

  const boardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(boardW, boardH)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: boardState.texture,
        roughness: 0.35,
        emissive: 0xffffff,
        emissiveMap: boardState.texture,
        emissiveIntensity: 0.18,
      })
    )
  );
  boardFace.position.z = 0.055;
  boardGroup.add(boardFace);

  addTrackLightFixture(S4 - 1.2, -5.1, S4, BZ + 0.2);
  addTrackLightFixture(S4 + 1.2, -5.1, S4, BZ + 0.2);

  const propSpot = new THREE.SpotLight(0xfff4e6, 9.0, 14, 0.65, 0.85, 1.6);
  propSpot.position.set(0, 3.1, 2.8);
  propSpot.target = boardFace;
  boardGroup.add(propSpot);

  // Minimalist wood-top gallery benches flanking the proposal stage (keeps characters & UI clear)
  const woodTopMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2a582, roughness: 0.52 })
  );
  const benchBaseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c564f, roughness: 0.82 })
  );
  const benchTopGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.08, 0.58));
  const benchBaseGeo = trackGeo(new THREE.BoxGeometry(1.88, 0.34, 0.44));
  [S4 - 3.65, S4 + 3.65].forEach((bx) => {
    const benchTop = new THREE.Mesh(benchTopGeo, woodTopMat);
    benchTop.position.set(bx, 0.38, -1.75);
    benchTop.castShadow = !isSoftwareGl;
    benchTop.receiveShadow = true;
    scene.add(benchTop);

    const benchBase = new THREE.Mesh(benchBaseGeo, benchBaseMat);
    benchBase.position.set(bx, 0.17, -1.75);
    benchBase.castShadow = !isSoftwareGl;
    scene.add(benchBase);
  });

  // ---------- 7. Articulated 3D Characters (Yashra & Noah) ----------
  const her = buildCharacter({
    isFemale: true,
    heightMeters: 1.66,
    skinColor: 0xdfb092,
    shirtColor: 0xf4f1eb,
    pantsColor: 0x555f39,
    shoeColor: 0xf4f3ef,
    soleColor: 0xd8d3ca,
    hairColor: 0x171110,
  });

  const him = buildCharacter({
    isFemale: false,
    heightMeters: 1.78,
    skinColor: 0xdba98a,
    shirtColor: 0xf4f1eb,
    vestColor: 0x566039,
    pantsColor: 0xb99c6e,
    shoeColor: 0x513324,
    soleColor: 0x2d1b12,
    hairColor: 0x241914,
  });

  scene.add(her.root, him.root);

  // ---------- 8. 3D Floating Celebration Hearts ----------
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.06);
  heartShape.bezierCurveTo(0, 0.14, -0.14, 0.14, -0.14, 0.04);
  heartShape.bezierCurveTo(-0.14, -0.05, 0, -0.1, 0, -0.16);
  heartShape.bezierCurveTo(0, -0.1, 0.14, -0.05, 0.14, 0.04);
  heartShape.bezierCurveTo(0.14, 0.14, 0, 0.14, 0, 0.06);

  const heartGeo = trackGeo(
    new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  heartGeo.center();

  const heartColors = [0xd9536f, 0xf2a7b4, 0xe87b92, 0xf7cbd3];
  const heartMats = heartColors.map((col) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.25,
        roughness: 0.32,
      })
    )
  );

  const hearts: FloatingHeart[] = [];
  const heartCount = isMobile ? 16 : 24;
  for (let i = 0; i < heartCount; i++) {
    const mesh = new THREE.Mesh(heartGeo, heartMats[i % heartMats.length]);
    const scale = 0.6 + (i % 5) * 0.14;
    mesh.scale.setScalar(scale);
    mesh.visible = false;
    scene.add(mesh);
    hearts.push({
      mesh,
      baseX: S4 + ((i * 1.37) % 5.4) - 2.7,
      baseZ: -3.2 + ((i * 0.89) % 2.4) - 1.2,
      speed: 0.55 + (i % 4) * 0.18,
      phase: i * 0.85,
      y: 0.4 + (i % 7) * 0.52,
    });
  }

  // Apply initial Hero photo if present
  if (config.PHOTO_SRC) {
    applyImageToFrame(heroFrame, config.PHOTO_SRC);
  }

  let heartElapsed = 0;

  return {
    scene,
    camera,
    her,
    him,
    sunLight,
    setHeroPhoto: (src: string) => applyImageToFrame(heroFrame, src),
    setBoardSaidYes: (saidYes: boolean) => boardState.redraw(saidYes),
    updateHearts: (dt: number, active: boolean) => {
      if (!active) {
        for (const h of hearts) h.mesh.visible = false;
        return;
      }
      heartElapsed += dt;
      for (const h of hearts) {
        h.mesh.visible = true;
        h.y += h.speed * dt;
        if (h.y > 4.4) h.y = 0.35;
        h.mesh.position.set(
          h.baseX + Math.sin(heartElapsed * 1.4 + h.phase) * 0.22,
          h.y,
          h.baseZ + Math.cos(heartElapsed * 1.1 + h.phase) * 0.14
        );
        h.mesh.rotation.y = heartElapsed * 1.2 + h.phase;
        h.mesh.rotation.z = Math.sin(heartElapsed * 2 + h.phase) * 0.18;
      }
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
