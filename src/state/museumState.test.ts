import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSEUM_BOUNDS,
  computeNoState,
  computeResponsiveCameraFov,
  computeWalkChoreography,
  dampFactor,
  smoothstep,
} from './museumState.ts';

test('computeNoState escalates Yes button scale and cycles witty messages', () => {
  const lines = ['first no', 'second no', 'third no'];
  const s1 = computeNoState(0, lines);
  assert.equal(s1.noCount, 1);
  assert.equal(s1.message, 'first no');
  assert.ok(s1.yesScale > 1.2);
  assert.equal(s1.sadCat, true);

  const s2 = computeNoState(1, lines);
  assert.equal(s2.noCount, 2);
  assert.equal(s2.message, 'second no');
  assert.ok(s2.yesScale > s1.yesScale);

  const s4 = computeNoState(3, lines);
  assert.equal(s4.noCount, 4);
  assert.equal(s4.message, 'first no');
  assert.ok(s4.yesScale <= 3.2);
});

test('computeWalkChoreography hits greeting, hand-holding, and proposal arrival cleanly', () => {
  const greet = computeWalkChoreography(10.5, false);
  assert.equal(greet.bubbleText, 'hi baby 🥰');
  assert.equal(greet.holdHands, false);
  assert.ok(greet.wave > 0.5);

  const hold = computeWalkChoreography(21.0, false);
  assert.equal(hold.bubbleText, 'same hands 😂❤️');
  assert.equal(hold.holdHands, true);

  const arrival = computeWalkChoreography(MUSEUM_BOUNDS.PROPOSAL_X, false);
  assert.equal(arrival.holdHands, false);
  assert.ok(arrival.camPos[0] > 30);
});

test('smoothstep, dampFactor, and computeResponsiveCameraFov stay bounded', () => {
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(0.5), 0.5);
  assert.equal(smoothstep(2), 1);

  const f = dampFactor(0.016, 2.0);
  assert.ok(f > 0 && f < 1);

  assert.equal(computeResponsiveCameraFov(16 / 9), 48);
  const mobileFov = computeResponsiveCameraFov(390 / 844);
  assert.ok(mobileFov > 55 && mobileFov <= 66);
});
