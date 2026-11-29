import { CharacterRig } from './characterBuilder';
import { lerp, smoothstep } from '../state/museumState';

export interface CharacterPoseParams {
  walkCycle: number;
  walkAmt: number; // 0..1
  waveAmt: number; // 0..1 (Berlin waving during greeting)
  admireAmt: number; // 0..1 (Yashra looking at hero portrait)
  holdHandsAmt: number; // 0..1 (walking hand-in-hand)
  kneelAmt: number; // 0..1 (proposal kneel & emotional reaction)
  hugAmt: number; // 0..1 (post-yes happy stand / embrace)
  kissAmt: number; // 0..1 (leaning in for kiss)
  idleTime: number;
}

function resetPose(rig: CharacterRig) {
  rig.body.position.set(0, 0, 0);
  rig.waist.rotation.set(0, 0, 0);
  rig.chest.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);

  rig.leftLeg.hip.rotation.set(0, 0, 0);
  rig.leftLeg.knee.rotation.set(0, 0, 0);
  rig.leftLeg.ankle.rotation.set(0, 0, 0);

  rig.rightLeg.hip.rotation.set(0, 0, 0);
  rig.rightLeg.knee.rotation.set(0, 0, 0);
  rig.rightLeg.ankle.rotation.set(0, 0, 0);

  rig.leftArm.shoulder.rotation.set(0, 0, 0);
  rig.leftArm.elbow.rotation.set(0, 0, 0);
  rig.leftArm.hand.rotation.set(0, 0, 0);

  rig.rightArm.shoulder.rotation.set(0, 0, 0);
  rig.rightArm.elbow.rotation.set(0, 0, 0);
  rig.rightArm.hand.rotation.set(0, 0, 0);

  rig.ringBox.visible = false;
  rig.ringBoxLid.rotation.x = 0;
}

export function animateCharacterPose(
  rig: CharacterRig,
  p: CharacterPoseParams
): void {
  resetPose(rig);

  const breathe = Math.sin(p.idleTime * 2.1 + (rig.isFemale ? 0 : 0.8));
  const walkS = Math.sin(p.walkCycle) * p.walkAmt;
  const walkC = Math.cos(p.walkCycle) * p.walkAmt;

  // Natural subtle chest breathing
  rig.chest.rotation.x = breathe * 0.016;
  rig.head.rotation.x = -breathe * 0.01;

  // 1) Natural human walking stride
  if (p.walkAmt > 0.005) {
    rig.leftLeg.hip.rotation.x = walkS * 0.52;
    rig.rightLeg.hip.rotation.x = -walkS * 0.52;
    rig.leftLeg.knee.rotation.x = Math.max(0, -walkC) * 0.72;
    rig.rightLeg.knee.rotation.x = Math.max(0, walkC) * 0.72;
    rig.leftLeg.ankle.rotation.x = -walkS * 0.14;
    rig.rightLeg.ankle.rotation.x = walkS * 0.14;

    rig.leftArm.shoulder.rotation.x = -walkS * 0.34;
    rig.rightArm.shoulder.rotation.x = walkS * 0.34;
    rig.leftArm.shoulder.rotation.z = -0.05;
    rig.rightArm.shoulder.rotation.z = 0.05;
    rig.leftArm.elbow.rotation.x = -0.2 * p.walkAmt;
    rig.rightArm.elbow.rotation.x = -0.2 * p.walkAmt;

    rig.waist.rotation.y = walkS * 0.055;
    rig.chest.rotation.y = -walkS * 0.075;
    rig.body.position.y = Math.abs(walkS) * 0.022 * rig.baseScale;
  } else {
    rig.leftArm.shoulder.rotation.z = -0.06;
    rig.rightArm.shoulder.rotation.z = 0.06;
    rig.leftArm.elbow.rotation.x = -0.12;
    rig.rightArm.elbow.rotation.x = -0.12;
  }

  // 2) Berlin greeting wave ("hi baby 🥰")
  if (!rig.isFemale && p.waveAmt > 0.01) {
    const w = smoothstep(p.waveAmt);
    const waveOsc = Math.sin(p.idleTime * 6.2) * 0.22;
    rig.rightArm.shoulder.rotation.x = lerp(
      rig.rightArm.shoulder.rotation.x,
      -0.32,
      w
    );
    rig.rightArm.shoulder.rotation.z = lerp(
      rig.rightArm.shoulder.rotation.z,
      2.12 + waveOsc,
      w
    );
    rig.rightArm.elbow.rotation.x = lerp(
      rig.rightArm.elbow.rotation.x,
      -0.44,
      w
    );
    rig.head.rotation.z = lerp(rig.head.rotation.z, 0.05, w);
  }

  // 3) Yashra admiring Hero Portrait
  if (rig.isFemale && p.admireAmt > 0.01) {
    const a = smoothstep(p.admireAmt);
    rig.head.rotation.x = lerp(rig.head.rotation.x, -0.14, a);
    rig.head.rotation.y = lerp(rig.head.rotation.y, 0.24, a);
  }

  // 4) Holding hands side-by-side ("same hands 😂❤️")
  if (p.holdHandsAmt > 0.01) {
    const h = smoothstep(p.holdHandsAmt);
    if (rig.isFemale) {
      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        -0.12,
        h
      );
      rig.leftArm.shoulder.rotation.z = lerp(
        rig.leftArm.shoulder.rotation.z,
        -0.34,
        h
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.28,
        h
      );
      rig.head.rotation.y = lerp(rig.head.rotation.y, 0.12, h);
    } else {
      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -0.12,
        h
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        0.34,
        h
      );
      rig.rightArm.elbow.rotation.x = lerp(
        rig.rightArm.elbow.rotation.x,
        -0.28,
        h
      );
      rig.head.rotation.y = lerp(rig.head.rotation.y, -0.14, h);
    }
  }

  // 5) Two-stage Aesthetic Proposal Kneel, Hinged Ring Box Opening & Emotional Reaction
  if (p.kneelAmt > 0.01) {
    const kneelDrop = smoothstep(Math.min(1, p.kneelAmt * 1.45));
    const boxOpen = smoothstep(Math.max(0, (p.kneelAmt - 0.32) / 0.58));

    if (!rig.isFemale) {
      // Berlin drops gracefully onto his right knee with left foot planted forward
      rig.rightLeg.hip.rotation.x = lerp(
        rig.rightLeg.hip.rotation.x,
        0.06,
        kneelDrop
      );
      rig.rightLeg.knee.rotation.x = lerp(
        rig.rightLeg.knee.rotation.x,
        1.56,
        kneelDrop
      );
      rig.rightLeg.ankle.rotation.x = lerp(
        rig.rightLeg.ankle.rotation.x,
        -0.32,
        kneelDrop
      );

      rig.leftLeg.hip.rotation.x = lerp(
        rig.leftLeg.hip.rotation.x,
        -1.42,
        kneelDrop
      );
      rig.leftLeg.knee.rotation.x = lerp(
        rig.leftLeg.knee.rotation.x,
        1.44,
        kneelDrop
      );

      rig.body.position.y = lerp(
        rig.body.position.y,
        -0.41 * rig.baseScale,
        kneelDrop
      );
      rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.08, kneelDrop);
      rig.head.rotation.x = lerp(rig.head.rotation.x, -0.22, kneelDrop);

      // Right hand presents open velvet ring box smoothly toward Yashra
      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -1.02,
        kneelDrop
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        -0.1,
        kneelDrop
      );
      rig.rightArm.elbow.rotation.x = lerp(
        rig.rightArm.elbow.rotation.x,
        -0.4,
        kneelDrop
      );
      rig.rightArm.hand.rotation.x = lerp(
        rig.rightArm.hand.rotation.x,
        0.18,
        kneelDrop
      );

      // Left arm rests poised near his front thigh
      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        0.14,
        kneelDrop
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.36,
        kneelDrop
      );

      rig.ringBox.visible = kneelDrop > 0.3 && p.hugAmt < 0.25 && p.kissAmt < 0.1;
      rig.ringBoxLid.rotation.x = lerp(0, -1.78, boxOpen);
    } else {
      // Yashra places left hand gently over her heart and right hand near her lips/cheek in happy emotion
      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        -0.72,
        kneelDrop
      );
      rig.leftArm.shoulder.rotation.z = lerp(
        rig.leftArm.shoulder.rotation.z,
        0.24,
        kneelDrop
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -1.48,
        kneelDrop
      );
      rig.leftArm.hand.rotation.z = lerp(
        rig.leftArm.hand.rotation.z,
        -0.15,
        kneelDrop
      );

      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -0.94,
        kneelDrop
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        -0.16,
        kneelDrop
      );
      rig.rightArm.elbow.rotation.x = lerp(
        rig.rightArm.elbow.rotation.x,
        -1.84,
        kneelDrop
      );

      rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.04, kneelDrop);
      rig.head.rotation.x = lerp(rig.head.rotation.x, 0.12, kneelDrop);
      rig.head.rotation.z = lerp(rig.head.rotation.z, 0.07, kneelDrop);
    }
  }

  // 6) Happy stand & open arms after Yes ("hugAmt")
  if (p.hugAmt > 0.01 && p.kissAmt < 0.99) {
    const h = smoothstep(p.hugAmt) * (1 - smoothstep(p.kissAmt));
    if (h > 0.01) {
      [rig.leftArm, rig.rightArm].forEach((arm, idx) => {
        const sign = idx === 0 ? -1 : 1;
        arm.shoulder.rotation.x = lerp(arm.shoulder.rotation.x, -0.45, h);
        arm.shoulder.rotation.z = lerp(arm.shoulder.rotation.z, sign * 0.22, h);
        arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, -0.6, h);
      });
    }
  }

  // 7) Gentle romantic embrace & kiss ("kissAmt")
  if (p.kissAmt > 0.01) {
    const ks = smoothstep(p.kissAmt);
    const sway = Math.sin(p.idleTime * 1.15) * 0.02 * ks;
    if (!rig.isFemale) {
      rig.leftLeg.knee.rotation.x = lerp(rig.leftLeg.knee.rotation.x, 0.07, ks);
      rig.rightLeg.knee.rotation.x = lerp(rig.rightLeg.knee.rotation.x, 0.07, ks);
      rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.14, ks);
      rig.chest.rotation.z = sway;
      rig.head.rotation.x = lerp(rig.head.rotation.x, 0.22, ks);
      rig.head.rotation.z = lerp(rig.head.rotation.z, 0.15, ks);

      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        -0.86,
        ks
      );
      rig.leftArm.shoulder.rotation.z = lerp(
        rig.leftArm.shoulder.rotation.z,
        0.22,
        ks
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.78,
        ks
      );

      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -0.86,
        ks
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        -0.22,
        ks
      );
      rig.rightArm.elbow.rotation.x = lerp(
        rig.rightArm.elbow.rotation.x,
        -0.78,
        ks
      );
    } else {
      rig.body.position.y = lerp(rig.body.position.y, 0.028 * rig.baseScale, ks);
      rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.04, ks);
      rig.chest.rotation.z = -sway;
      rig.head.rotation.x = lerp(rig.head.rotation.x, -0.17, ks);
      rig.head.rotation.z = lerp(rig.head.rotation.z, -0.13, ks);

      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        -1.15,
        ks
      );
      rig.leftArm.shoulder.rotation.z = lerp(
        rig.leftArm.shoulder.rotation.z,
        0.16,
        ks
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.78,
        ks
      );

      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -1.15,
        ks
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        -0.16,
        ks
      );
      rig.rightArm.elbow.rotation.x = lerp(
        rig.rightArm.elbow.rotation.x,
        -0.78,
        ks
      );
    }
  }
}
