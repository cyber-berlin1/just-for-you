import { CharacterRig } from './characterBuilder';
import { lerp, smoothstep } from '../state/museumState';

export interface CharacterPoseParams {
  walkCycle: number;
  walkAmt: number; // 0..1
  waveAmt: number; // 0..1 (Noah waving during greeting)
  admireAmt: number; // 0..1 (Yashra looking at hero portrait)
  holdHandsAmt: number; // 0..1 (walking hand-in-hand)
  kneelAmt: number; // 0..1 (proposal kneel & surprised reaction)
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
}

export function animateCharacterPose(
  rig: CharacterRig,
  p: CharacterPoseParams
): void {
  resetPose(rig);

  const breathe = Math.sin(p.idleTime * 2.1 + (rig.isFemale ? 0 : 0.8));
  const walkS = Math.sin(p.walkCycle) * p.walkAmt;
  const walkC = Math.cos(p.walkCycle) * p.walkAmt;

  // Base subtle breathing
  rig.chest.rotation.x = breathe * 0.018;
  rig.head.rotation.x = -breathe * 0.012;

  // 1) Walking kinematics
  if (p.walkAmt > 0.005) {
    rig.leftLeg.hip.rotation.x = walkS * 0.56;
    rig.rightLeg.hip.rotation.x = -walkS * 0.56;
    rig.leftLeg.knee.rotation.x = Math.max(0, -walkC) * 0.78;
    rig.rightLeg.knee.rotation.x = Math.max(0, walkC) * 0.78;
    rig.leftLeg.ankle.rotation.x = -walkS * 0.14;
    rig.rightLeg.ankle.rotation.x = walkS * 0.14;

    rig.leftArm.shoulder.rotation.x = -walkS * 0.36;
    rig.rightArm.shoulder.rotation.x = walkS * 0.36;
    rig.leftArm.shoulder.rotation.z = -0.05;
    rig.rightArm.shoulder.rotation.z = 0.05;
    rig.leftArm.elbow.rotation.x = -0.18 * p.walkAmt;
    rig.rightArm.elbow.rotation.x = -0.18 * p.walkAmt;

    rig.waist.rotation.y = walkS * 0.06;
    rig.chest.rotation.y = -walkS * 0.08;
    rig.body.position.y = Math.abs(walkS) * 0.026 * rig.baseScale;
  } else {
    rig.leftArm.shoulder.rotation.z = -0.06;
    rig.rightArm.shoulder.rotation.z = 0.06;
    rig.leftArm.elbow.rotation.x = -0.1;
    rig.rightArm.elbow.rotation.x = -0.1;
  }

  // 2) Noah greeting wave ("hi baby 🥰")
  if (!rig.isFemale && p.waveAmt > 0.01) {
    const w = smoothstep(p.waveAmt);
    const waveOsc = Math.sin(p.idleTime * 6.5) * 0.24;
    rig.rightArm.shoulder.rotation.x = lerp(
      rig.rightArm.shoulder.rotation.x,
      -0.35,
      w
    );
    rig.rightArm.shoulder.rotation.z = lerp(
      rig.rightArm.shoulder.rotation.z,
      2.15 + waveOsc,
      w
    );
    rig.rightArm.elbow.rotation.x = lerp(
      rig.rightArm.elbow.rotation.x,
      -0.45,
      w
    );
    rig.head.rotation.z = lerp(rig.head.rotation.z, 0.06, w);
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
      // Her left arm reaches slightly left & inward toward Noah
      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        -0.12,
        h
      );
      rig.leftArm.shoulder.rotation.z = lerp(
        rig.leftArm.shoulder.rotation.z,
        -0.36,
        h
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.28,
        h
      );
      rig.head.rotation.y = lerp(rig.head.rotation.y, 0.12, h);
    } else {
      // Noah's right arm reaches slightly right & inward toward Yashra
      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -0.12,
        h
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        0.36,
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

  // 5) Proposal kneel & surprised reaction
  if (p.kneelAmt > 0.01) {
    const k = smoothstep(p.kneelAmt);
    if (!rig.isFemale) {
      // Noah drops smoothly onto right knee, left foot planted forward
      rig.rightLeg.hip.rotation.x = lerp(rig.rightLeg.hip.rotation.x, 0.08, k);
      rig.rightLeg.knee.rotation.x = lerp(rig.rightLeg.knee.rotation.x, 1.56, k);

      rig.leftLeg.hip.rotation.x = lerp(rig.leftLeg.hip.rotation.x, -1.45, k);
      rig.leftLeg.knee.rotation.x = lerp(rig.leftLeg.knee.rotation.x, 1.48, k);

      rig.body.position.y = lerp(rig.body.position.y, -0.4 * rig.baseScale, k);
      rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.08, k);
      rig.head.rotation.x = lerp(rig.head.rotation.x, -0.22, k);

      // Right arm holds open velvet ring box out toward Yashra
      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -1.08,
        k
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        -0.1,
        k
      );
      rig.rightArm.elbow.rotation.x = lerp(
        rig.rightArm.elbow.rotation.x,
        -0.38,
        k
      );
      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        0.16,
        k
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.32,
        k
      );
      rig.ringBox.visible = k > 0.35 && p.hugAmt < 0.25 && p.kissAmt < 0.1;
    } else {
      // Yashra brings both hands up toward her cheeks in happy surprise
      [rig.leftArm, rig.rightArm].forEach((arm, idx) => {
        const sign = idx === 0 ? -1 : 1;
        arm.shoulder.rotation.x = lerp(arm.shoulder.rotation.x, -0.82, k);
        arm.shoulder.rotation.z = lerp(arm.shoulder.rotation.z, sign * -0.18, k);
        arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, -1.78, k);
      });
      rig.head.rotation.x = lerp(rig.head.rotation.x, 0.12, k);
      rig.head.rotation.z = lerp(rig.head.rotation.z, 0.06, k);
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
    if (!rig.isFemale) {
      // Noah leans slightly down/forward & tilts head slightly right, arms around her waist
      rig.leftLeg.knee.rotation.x = lerp(rig.leftLeg.knee.rotation.x, 0.08, ks);
      rig.rightLeg.knee.rotation.x = lerp(rig.rightLeg.knee.rotation.x, 0.08, ks);
      rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.16, ks);
      rig.head.rotation.x = lerp(rig.head.rotation.x, 0.24, ks);
      rig.head.rotation.z = lerp(rig.head.rotation.z, 0.16, ks);

      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        -0.88,
        ks
      );
      rig.leftArm.shoulder.rotation.z = lerp(
        rig.leftArm.shoulder.rotation.z,
        0.24,
        ks
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.78,
        ks
      );

      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -0.88,
        ks
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        -0.24,
        ks
      );
      rig.rightArm.elbow.rotation.x = lerp(
        rig.rightArm.elbow.rotation.x,
        -0.78,
        ks
      );
    } else {
      // Yashra tilts slightly up onto tiptoes, arms gently around his shoulders/neck
      rig.body.position.y = lerp(rig.body.position.y, 0.028 * rig.baseScale, ks);
      rig.chest.rotation.x = lerp(rig.chest.rotation.x, 0.05, ks);
      rig.head.rotation.x = lerp(rig.head.rotation.x, -0.18, ks);
      rig.head.rotation.z = lerp(rig.head.rotation.z, -0.13, ks);

      rig.leftArm.shoulder.rotation.x = lerp(
        rig.leftArm.shoulder.rotation.x,
        -1.18,
        ks
      );
      rig.leftArm.shoulder.rotation.z = lerp(
        rig.leftArm.shoulder.rotation.z,
        0.18,
        ks
      );
      rig.leftArm.elbow.rotation.x = lerp(
        rig.leftArm.elbow.rotation.x,
        -0.78,
        ks
      );

      rig.rightArm.shoulder.rotation.x = lerp(
        rig.rightArm.shoulder.rotation.x,
        -1.18,
        ks
      );
      rig.rightArm.shoulder.rotation.z = lerp(
        rig.rightArm.shoulder.rotation.z,
        -0.18,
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
