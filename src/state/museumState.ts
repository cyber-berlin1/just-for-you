export type MuseumPhase =
  | 'intro'
  | 'walk'
  | 'kneel'
  | 'board'
  | 'said-yes'
  | 'kiss-prompt'
  | 'kiss'
  | 'finale';

export interface NoButtonState {
  noCount: number;
  message: string;
  yesScale: number;
  noScale: number;
  sadCat: boolean;
}

export interface WalkChoreography {
  speed: number;
  bubbleText: string | null;
  holdHands: boolean;
  wave: number; // 0..1
  admireHero: number; // 0..1
  herX: number;
  herZ: number;
  himX: number;
  himZ: number;
  herYaw: number;
  himYaw: number;
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

export const MUSEUM_BOUNDS = {
  HERO_X: 11,
  BACK_Z: -7.2,
  START_X: 4.5,
  PROPOSAL_X: 35.5,
  HALL_CENTER_X: 12,
  HALL_LENGTH: 72,
  HALL_WIDTH: 14.4,
  HALL_HEIGHT: 6.8,
} as const;

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

export function dampFactor(dt: number, k: number): number {
  return 1 - Math.exp(-Math.max(0, dt) * k);
}

export function computeResponsiveCameraFov(aspect: number): number {
  if (!Number.isFinite(aspect) || aspect >= 1) return 48;
  const targetHFovRad = (38 * Math.PI) / 180;
  const vFovDeg =
    (2 *
      Math.atan(Math.tan(targetHFovRad / 2) / Math.max(0.42, aspect)) *
      180) /
    Math.PI;
  return clamp(vFovDeg, 48, 66);
}

export function computeNoState(
  currentCount: number,
  noLines: readonly string[]
): NoButtonState {
  const nextCount = currentCount + 1;
  const line =
    noLines.length > 0
      ? noLines[(nextCount - 1) % noLines.length]
      : 'baby... the other button 👀';
  // Grows dramatically across clicks like the video (up to ~3.4x width/scale feel)
  const yesScale = Math.min(1 + nextCount * 0.34, 3.2);
  const noScale = Math.max(1 - nextCount * 0.06, 0.72);
  return {
    noCount: nextCount,
    message: line,
    yesScale,
    noScale,
    sadCat: true,
  };
}

/**
 * Computes continuous positions, rotations, gesture weights, speech bubbles,
 * and camera targets along the gallery walkthrough (`x` from START_X to PROPOSAL_X).
 *
 * Segments:
 * - [4.5 .. 13.5]: Approaches the dramatic black Hero Alcove (`HERO_X = 11`), pauses briefly to admire;
 *                  Noah waits just right of the alcove (`x ~ 14.2`), waves and says "hi baby 🥰".
 * - [13.5 .. 27.5]: They join side-by-side holding hands (`same hands 😂❤️`) past the framed memories.
 * - [27.5 .. 35.5]: Approach the proposal wall display (`PROPOSAL_X = 35.5`), smoothly separating to face each other.
 */
export function computeWalkChoreography(
  x: number,
  isPortraitViewport: boolean
): WalkChoreography {
  const k = isPortraitViewport ? 1.45 : 1;
  const heroX = MUSEUM_BOUNDS.HERO_X;
  const endX = MUSEUM_BOUNDS.PROPOSAL_X;
  const cx = clamp(x, MUSEUM_BOUNDS.START_X, endX);

  // Speed slows gently near Hero portrait & near arrival
  const nearHero = clamp(1 - Math.abs(cx - (heroX - 0.5)) / 4.2, 0, 1);
  const nearEnd = clamp((endX - cx) * 0.95, 0.55, 2.9);
  const speed = Math.min(lerp(2.85, 1.45, nearHero), nearEnd);

  // Greeting segment: x in [7.2 .. 15.2]
  const greetWindow =
    smoothstep((cx - 6.8) / 1.4) * (1 - smoothstep((cx - 14.5) / 1.5));

  // Holding hands segment: x in [15.5 .. 28.8]
  const holdHandsFactor =
    smoothstep((cx - 15.2) / 1.6) * (1 - smoothstep((cx - 28.0) / 1.8));
  const holdHands = holdHandsFactor > 0.45;

  // Speech bubble during walk
  let bubbleText: string | null = null;
  const greetBubbleStart = isPortraitViewport ? 9.5 : 8.2;
  if (cx >= greetBubbleStart && cx < 15.0) {
    bubbleText = 'hi baby 🥰';
  } else if (cx >= 17.0 && cx < 27.2) {
    bubbleText = 'same hands 😂❤️';
  }

  // Her path: walks along z ~ -2.85, slight look left toward Hero frame then straight ahead
  const herX = cx;
  const herZ = lerp(-2.75, -3.05, smoothstep((cx - 14) / 4));

  // Him path:
  // While cx < 14.5, Berlin stands warmly waiting facing her (-PI/2 -> turning +PI/2 to walk)
  // Once cx >= 14.5, he falls in smoothly beside her
  const joinT = smoothstep((cx - 12.2) / 4.0);
  const himWaitX = isPortraitViewport ? 14.0 : 15.4;
  const himWaitZ = -3.45;
  const himWalkX = lerp(cx - 0.15, cx - 0.55, smoothstep((cx - 27.5) / 4.5));
  const himWalkZ = lerp(-3.45, -3.65, smoothstep((cx - 15) / 3));

  const himX = lerp(himWaitX, himWalkX, joinT);
  const himZ = lerp(himWaitZ, himWalkZ, joinT);

  // Yaw angles (0 = +Z toward camera, +PI/2 = +X right, -PI/2 = -X left, PI = -Z toward back wall)
  const admireHero = nearHero;
  const herLookWall = nearHero * 0.45 + holdHandsFactor * 0.28;
  const herYaw = lerp(Math.PI * 0.5, Math.PI * 0.85, herLookWall);

  // Berlin looks left (-PI/2) at Yashra during greeting, then turns right (+PI/2) as they walk together
  const himLookBack = 1 - smoothstep((cx - 13.6) / 2.2);
  const himYaw = lerp(
    Math.PI * 0.5 + holdHandsFactor * 0.22,
    -Math.PI * 0.42,
    himLookBack
  );

  // Camera choreography:
  // 1) Near Hero: frames hero portrait + Yashra + Berlin on right
  // 2) Holding hands: cozy behind/angled shot viewing them & gallery frames
  // 3) Approaching end: sweeps smoothly in front to reveal the "Will you be mine?" wall display
  const heroCamMix =
    smoothstep((cx - 4.5) / 2.5) * (1 - smoothstep((cx - 14.2) / 3.0));
  const endCamMix = smoothstep((cx - 27.5) / 6.0);

  // Base gallery follow cam (for hand-holding corridor)
  const baseCamX = cx - 2.3;
  const baseCamY = 1.85;
  const baseCamZ = 2.0 * k;
  const baseLookX = cx + 1.6;
  const baseLookY = 1.65;
  const baseLookZ = -4.2;

  // Hero alcove showcase cam (frames big black alcove + Yashra + Berlin)
  const heroCamX = lerp(
    isPortraitViewport ? 9.8 : 9.2,
    12.6,
    smoothstep((cx - 6) / 7)
  );
  const heroCamY = 2.05;
  const heroCamZ = 4.3 * k;
  const heroLookX = lerp(
    isPortraitViewport ? 11.5 : 11.0,
    12.4,
    smoothstep((cx - 6) / 7)
  );
  const heroLookY = 2.35;
  const heroLookZ = -4.8;

  // Proposal arrival cam
  const endCamX = endX;
  const endCamY = 1.65;
  const endCamZ = 3.8 * k;
  const endLookX = endX;
  const endLookY = 2.35;
  const endLookZ = -5.5;

  const camX = lerp(lerp(baseCamX, heroCamX, heroCamMix), endCamX, endCamMix);
  const camY = lerp(lerp(baseCamY, heroCamY, heroCamMix), endCamY, endCamMix);
  const camZ = lerp(lerp(baseCamZ, heroCamZ, heroCamMix), endCamZ, endCamMix);

  const lookX = lerp(
    lerp(baseLookX, heroLookX, heroCamMix),
    endLookX,
    endCamMix
  );
  const lookY = lerp(
    lerp(baseLookY, heroLookY, heroCamMix),
    endLookY,
    endCamMix
  );
  const lookZ = lerp(
    lerp(baseLookZ, heroLookZ, heroCamMix),
    endLookZ,
    endCamMix
  );

  return {
    speed,
    bubbleText,
    holdHands,
    wave: greetWindow,
    admireHero,
    herX,
    herZ,
    himX,
    himZ,
    herYaw,
    himYaw,
    camPos: [camX, camY, camZ],
    lookAt: [lookX, lookY, lookZ],
  };
}
