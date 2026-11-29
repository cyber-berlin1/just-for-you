import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GalleryConfig } from '../config/galleryConfig';
import {
  MUSEUM_BOUNDS,
  MuseumPhase,
  computeResponsiveCameraFov,
  computeWalkChoreography,
  dampFactor,
  lerp,
  smoothstep,
} from '../state/museumState';
import { animateCharacterPose } from '../three/characterAnimation';
import { createMuseumScene, MuseumSceneHandle } from '../three/museumScene';
import {
  createAfterDrawPacer,
  isSoftwareRendererContext,
} from '../three/webglUtils';

interface MuseumCanvasProps {
  config: GalleryConfig;
  phase: MuseumPhase;
  heroPhotoUrl: string;
  walkResetNonce: number;
  onReachKneel: () => void;
  onShowBoard: () => void;
}

export function MuseumCanvas({
  config,
  phase,
  heroPhotoUrl,
  walkResetNonce,
  onReachKneel,
  onShowBoard,
}: MuseumCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);
  const herTagRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const callbacksRef = useRef({ onReachKneel, onShowBoard });
  callbacksRef.current = { onReachKneel, onShowBoard };

  const sceneHandleRef = useRef<MuseumSceneHandle | null>(null);
  const simRef = useRef({
    walkX: MUSEUM_BOUNDS.START_X as number,
    walkCycle: 0,
    kneelTimer: 0,
    kneelBlend: 0,
    hugBlend: 0,
    kissBlend: 0,
    idleTime: 0,
    boardNotified: false,
    kneelNotified: false,
    lastBoardYes: false,
    resetRequested: false,
  });

  // Update hero photo when user picks a custom photo
  useEffect(() => {
    if (sceneHandleRef.current && heroPhotoUrl) {
      sceneHandleRef.current.setHeroPhoto(heroPhotoUrl);
    }
  }, [heroPhotoUrl]);

  // Reset walk choreography when replaying
  useEffect(() => {
    simRef.current.resetRequested = true;
  }, [walkResetNonce]);

  // Fallback timer progression if WebGL is disabled on the user's PC
  useEffect(() => {
    if (!webglUnavailable) return;
    if (phase === 'walk') {
      const t = window.setTimeout(() => callbacksRef.current.onReachKneel(), 2600);
      return () => window.clearTimeout(t);
    }
    if (phase === 'kneel') {
      const t = window.setTimeout(() => callbacksRef.current.onShowBoard(), 1400);
      return () => window.clearTimeout(t);
    }
  }, [webglUnavailable, phase]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: false,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        });
      } catch {
        renderer = null;
      }
    }

    if (!renderer) {
      setWebglUnavailable(true);
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = isSoftwareRendererContext(gl);
    const isMobile =
      window.matchMedia?.('(pointer: coarse)').matches ||
      Math.min(window.innerWidth, window.innerHeight) < 768;

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = isMobile
        ? THREE.PCFShadowMap
        : THREE.PCFSoftShadowMap;
    }

    const canvas = renderer.domElement;
    canvas.className = 'block w-full h-full';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    let museum: MuseumSceneHandle;
    try {
      museum = createMuseumScene(renderer, config, isSoftwareGl, isMobile);
    } catch {
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      setWebglUnavailable(true);
      return;
    }
    sceneHandleRef.current = museum;

    if (!isSoftwareGl) {
      try {
        renderer.compile(museum.scene, museum.camera);
      } catch {
        // Proceed with lazy shader compilation per draw call
      }
    }

    const resize = () => {
      if (!renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      museum.camera.aspect = w / h;
      museum.camera.fov = computeResponsiveCameraFov(w / h);
      museum.camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    // Pre-allocated scratch vectors (zero allocations inside render loop)
    const camTarget = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const lookCurrent = new THREE.Vector3(11, 2.2, -4.5);
    const projVec = new THREE.Vector3();

    // Initial camera placement near Hero alcove
    const initPortrait =
      (container.clientWidth || window.innerWidth) <
      (container.clientHeight || window.innerHeight);
    museum.camera.position.set(8.5, 2.05, 4.2 * (initPortrait ? 1.45 : 1));
    museum.camera.lookAt(lookCurrent);

    const afterDraw = createAfterDrawPacer(gl);

    let disposed = false;
    let rafId = 0;
    let cancelAfterDraw: (() => void) | null = null;
    let lastNow = performance.now();
    let lastBubbleText: string | null = null;

    const updateSimulation = (dt: number) => {
      const sim = simRef.current;
      const curPhase = phaseRef.current;
      const isPortrait =
        (container.clientWidth || window.innerWidth) <
        (container.clientHeight || window.innerHeight);
      const k = isPortrait ? 1.45 : 1;

      if (sim.resetRequested) {
        sim.resetRequested = false;
        sim.walkX = MUSEUM_BOUNDS.START_X;
        sim.walkCycle = 0;
        sim.kneelTimer = 0;
        sim.kneelBlend = 0;
        sim.hugBlend = 0;
        sim.kissBlend = 0;
        sim.boardNotified = false;
        sim.kneelNotified = false;
        if (sim.lastBoardYes) {
          sim.lastBoardYes = false;
          museum.setBoardSaidYes(false);
        }
      }

      sim.idleTime += dt;

      const boardYesNow =
        curPhase === 'said-yes' ||
        curPhase === 'kiss-prompt' ||
        curPhase === 'kiss' ||
        curPhase === 'finale';
      if (boardYesNow !== sim.lastBoardYes) {
        sim.lastBoardYes = boardYesNow;
        museum.setBoardSaidYes(boardYesNow);
      }

      const { PROPOSAL_X: S4 } = MUSEUM_BOUNDS;
      let bubbleText: string | null = null;

      if (curPhase === 'intro') {
        const w = computeWalkChoreography(MUSEUM_BOUNDS.START_X, isPortrait);
        museum.her.root.position.set(w.herX, 0, w.herZ);
        museum.her.root.rotation.y = w.herYaw;
        museum.him.root.position.set(w.himX, 0, w.himZ);
        museum.him.root.rotation.y = w.himYaw;

        animateCharacterPose(museum.her, {
          walkCycle: 0,
          walkAmt: 0,
          waveAmt: 0,
          admireAmt: 0.4,
          holdHandsAmt: 0,
          kneelAmt: 0,
          hugAmt: 0,
          kissAmt: 0,
          idleTime: sim.idleTime,
        });
        animateCharacterPose(museum.him, {
          walkCycle: 0,
          walkAmt: 0,
          waveAmt: 0,
          admireAmt: 0,
          holdHandsAmt: 0,
          kneelAmt: 0,
          hugAmt: 0,
          kissAmt: 0,
          idleTime: sim.idleTime,
        });

        camTarget.set(w.camPos[0], w.camPos[1], w.camPos[2]);
        lookTarget.set(w.lookAt[0], w.lookAt[1], w.lookAt[2]);
      } else if (curPhase === 'walk') {
        const w = computeWalkChoreography(sim.walkX, isPortrait);
        sim.walkX = Math.min(S4, sim.walkX + w.speed * dt);
        sim.walkCycle += dt * w.speed * 3.35;

        const cur = computeWalkChoreography(sim.walkX, isPortrait);
        bubbleText = cur.bubbleText;

        museum.her.root.position.set(cur.herX, 0, cur.herZ);
        museum.her.root.rotation.y = cur.herYaw;
        museum.him.root.position.set(cur.himX, 0, cur.himZ);
        museum.him.root.rotation.y = cur.himYaw;

        const holdAmt = cur.holdHands ? 1 : 0;
        animateCharacterPose(museum.her, {
          walkCycle: sim.walkCycle,
          walkAmt: 1,
          waveAmt: 0,
          admireAmt: cur.admireHero,
          holdHandsAmt: holdAmt,
          kneelAmt: 0,
          hugAmt: 0,
          kissAmt: 0,
          idleTime: sim.idleTime,
        });
        animateCharacterPose(museum.him, {
          walkCycle: sim.walkCycle + 0.35,
          walkAmt: sim.walkX > 12.2 ? 1 : 0,
          waveAmt: cur.wave,
          admireAmt: 0,
          holdHandsAmt: holdAmt,
          kneelAmt: 0,
          hugAmt: 0,
          kissAmt: 0,
          idleTime: sim.idleTime,
        });

        camTarget.set(cur.camPos[0], cur.camPos[1], cur.camPos[2]);
        lookTarget.set(cur.lookAt[0], cur.lookAt[1], cur.lookAt[2]);

        if (S4 - sim.walkX < 0.08 && !sim.kneelNotified) {
          sim.kneelNotified = true;
          callbacksRef.current.onReachKneel();
        }
      } else {
        // Proposal / Celebration / Kiss zone at S4
        if (sim.walkX < S4 - 0.5) {
          sim.walkX = S4;
          museum.camera.position.set(S4 - 1.2, 1.68, 3.55 * k);
          lookCurrent.set(S4, 2.25, -4.6);
        }

        if (curPhase === 'kneel' || curPhase === 'board') {
          sim.kneelTimer += dt;
          sim.kneelBlend = Math.min(1, sim.kneelBlend + dt * 2.2);
          sim.hugBlend = Math.max(0, sim.hugBlend - dt * 1.8);
          sim.kissBlend = 0;

          if (curPhase === 'kneel') {
            bubbleText = sim.kneelBlend > 0.35 ? 'please say yes 🥺💍' : null;
            if (sim.kneelTimer > 2.2 && !sim.boardNotified) {
              sim.boardNotified = true;
              callbacksRef.current.onShowBoard();
            }
          }
        } else if (
          curPhase === 'said-yes' ||
          curPhase === 'kiss-prompt' ||
          curPhase === 'finale'
        ) {
          sim.kneelBlend = Math.max(0, sim.kneelBlend - dt * 2.2);
          sim.hugBlend = Math.min(1, sim.hugBlend + dt * 1.8);
          sim.kissBlend = Math.max(0, sim.kissBlend - dt * 1.8);
        } else if (curPhase === 'kiss') {
          sim.kneelBlend = 0;
          sim.hugBlend = 1;
          sim.kissBlend = Math.min(1, sim.kissBlend + dt * 2.2);
        }

        const ke = smoothstep(sim.kneelBlend);
        const ks = smoothstep(sim.kissBlend);
        const sep = lerp(0.58, 0.195, ks);

        museum.him.root.position.set(S4 - sep, 0, -3.2);
        museum.him.root.rotation.y = Math.PI / 2;

        museum.her.root.position.set(S4 + sep, 0, -3.2);
        museum.her.root.rotation.y = -Math.PI / 2;

        animateCharacterPose(museum.her, {
          walkCycle: 0,
          walkAmt: 0,
          waveAmt: 0,
          admireAmt: 0,
          holdHandsAmt: 0,
          kneelAmt: ke,
          hugAmt: sim.hugBlend,
          kissAmt: ks,
          idleTime: sim.idleTime,
        });
        animateCharacterPose(museum.him, {
          walkCycle: 0,
          walkAmt: 0,
          waveAmt: 0,
          admireAmt: 0,
          holdHandsAmt: 0,
          kneelAmt: ke,
          hugAmt: sim.hugBlend,
          kissAmt: ks,
          idleTime: sim.idleTime,
        });

        if (curPhase === 'board') {
          camTarget.set(S4, 3.28, -4.1);
          lookTarget.set(S4, 3.28, -7.0);
        } else if (curPhase === 'kiss') {
          camTarget.set(S4, 1.52, 2.3 * k);
          lookTarget.set(S4, 2.05, -4.2);
        } else {
          camTarget.set(S4, 1.62, 3.55 * k);
          lookTarget.set(S4, 2.45, -4.6);
        }
      }

      // Smooth exponential damping on camera & sun shadow frustum
      const camAlpha = dampFactor(dt, curPhase === 'board' ? 3.2 : 2.1);
      museum.camera.position.lerp(camTarget, camAlpha);
      lookCurrent.lerp(lookTarget, camAlpha);
      museum.camera.lookAt(lookCurrent);

      const midX =
        (museum.her.root.position.x + museum.him.root.position.x) * 0.5;
      museum.sunLight.position.set(midX + 3, 6.2, 4.5);
      museum.sunLight.target.position.set(midX, 0, -3);

      // Update floating 3D celebration hearts
      museum.updateHearts(
        dt,
        curPhase === 'said-yes' ||
          curPhase === 'kiss-prompt' ||
          curPhase === 'kiss' ||
          curPhase === 'finale'
      );

      // Direct DOM update for Berlin & Yashra overhead name tags + speech bubble (zero React re-renders)
      const tagEl = tagRef.current;
      const herTagEl = herTagRef.current;
      const bubbleEl = bubbleRef.current;
      if (tagEl && bubbleEl) {
        const showTag =
          curPhase !== 'intro' &&
          curPhase !== 'board' &&
          curPhase !== 'said-yes';
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const kissSpread = smoothstep(sim.kissBlend) * (w < 640 ? 18 : 24);

        const himHeadY =
          museum.him.root.position.y +
          (1.94 - smoothstep(sim.kneelBlend) * 0.42) * museum.him.baseScale;
        projVec
          .set(museum.him.root.position.x, himHeadY, museum.him.root.position.z)
          .project(museum.camera);

        const visibleOnScreen = showTag && projVec.z <= 1;
        tagEl.style.opacity = visibleOnScreen ? '1' : '0';
        if (visibleOnScreen) {
          const sx = (projVec.x * 0.5 + 0.5) * w - kissSpread;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          tagEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(
            1
          )}px, 0) translate(-50%, -100%)`;
        }

        if (herTagEl) {
          const herHeadY =
            museum.her.root.position.y +
            (1.92 + smoothstep(sim.kissBlend) * 0.03) * museum.her.baseScale;
          projVec
            .set(museum.her.root.position.x, herHeadY, museum.her.root.position.z)
            .project(museum.camera);

          const herVisible = showTag && projVec.z <= 1;
          herTagEl.style.opacity = herVisible ? '1' : '0';
          if (herVisible) {
            const hx = (projVec.x * 0.5 + 0.5) * w + kissSpread;
            const hy = (-projVec.y * 0.5 + 0.5) * h;
            herTagEl.style.transform = `translate3d(${hx.toFixed(
              1
            )}px, ${hy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }

        if (bubbleText !== lastBubbleText) {
          lastBubbleText = bubbleText;
          if (bubbleText) {
            bubbleEl.textContent = bubbleText;
            bubbleEl.style.opacity = '1';
            bubbleEl.style.transform = 'translateY(0px)';
          } else {
            bubbleEl.style.opacity = '0';
            bubbleEl.style.transform = 'translateY(4px)';
          }
        }
      }
    };

    const tick = (now: number) => {
      if (disposed || !renderer) return;
      const dt = Math.min(
        isSoftwareGl ? 0.24 : 0.05,
        Math.max(0.001, (now - lastNow) / 1000)
      );
      lastNow = now;

      updateSimulation(dt);
      renderer.render(museum.scene, museum.camera);

      if (isSoftwareGl) {
        cancelAfterDraw = afterDraw(() => tick(performance.now()));
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      updateSimulation(0.016);
      renderer.render(museum.scene, museum.camera);
      cancelAfterDraw = afterDraw(() => tick(performance.now()));
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      cancelAfterDraw?.();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      museum.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      sceneHandleRef.current = null;
    };
  }, [config]);

  return (
    <div className="fixed inset-0 w-full h-full z-0">
      <div ref={mountRef} className="w-full h-full" />

      {webglUnavailable && (
        <div className="fixed inset-0 z-10 flex flex-col items-center justify-center bg-[#181618] px-6 text-center">
          <div className="bg-[#f9f7f2] p-3 border-[6px] border-[#151416] shadow-2xl max-w-xs w-full">
            {heroPhotoUrl && (
              <img
                src={heroPhotoUrl}
                alt={`For ${config.NAME}`}
                className="w-full aspect-[3/4] object-cover block"
              />
            )}
          </div>
          <div className="mt-4 bg-[#161416] border border-white/15 px-6 py-3 rounded">
            <p className="font-editorial italic text-2xl text-[#f5f1ea]">
              For {config.NAME}
            </p>
            <p className="text-xs text-[#beb7af] mt-0.5">
              {config.PLAQUE_SUBTITLE}
            </p>
          </div>
        </div>
      )}

      {contextLost && !webglUnavailable && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-[#181618] text-[#f5efe6] text-sm">
          Restoring gallery view...
        </div>
      )}

      {/* Overhead Male Character Tag + Speech Bubble (direct DOM transform updates) */}
      <div
        ref={tagRef}
        data-testid="him-tag"
        className="fixed left-0 top-0 z-10 pointer-events-none flex flex-col items-center gap-1.5 transition-opacity duration-300"
        style={{ opacity: 0, willChange: 'transform' }}
      >
        <div
          ref={bubbleRef}
          data-testid="speech-bubble"
          className="bg-white text-[#2b2023] text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-xl shadow-lg max-w-[78vw] whitespace-normal sm:whitespace-nowrap text-center transition-all duration-300"
          style={{ opacity: 0 }}
        />
        <div className="inline-flex items-center gap-1.5 bg-[#1e1c1e]/85 text-white text-xs font-semibold px-2.5 py-1 rounded-md shadow">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full bg-[#37c6a8]"
            aria-hidden="true"
          />
          <span>{config.HIS_NAME}</span>
        </div>
      </div>

      {/* Overhead Female Character Tag (direct DOM transform updates) */}
      <div
        ref={herTagRef}
        data-testid="her-tag"
        className="fixed left-0 top-0 z-10 pointer-events-none flex flex-col items-center transition-opacity duration-300"
        style={{ opacity: 0, willChange: 'transform' }}
      >
        <div className="inline-flex items-center gap-1.5 bg-[#1e1c1e]/85 text-white text-xs font-semibold px-2.5 py-1 rounded-md shadow">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full bg-[#e87b92]"
            aria-hidden="true"
          />
          <span>{config.NAME}</span>
        </div>
      </div>
    </div>
  );
}
