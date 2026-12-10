// One quest per seed, and a clue that is generated from the real objective so it cannot lie.
export const QUEST_KINDS = {
  relic: {
    title: 'Recover the Sun Relic',
    goal: 'Take the Sun Relic (*) in region 9, return west, leave by <.',
    guardian: 'a line-gazing wraith',
    counterGear: 'mirror',
    doneText: 'The Sun Relic is in your pack. Now get home.',
  },
  curse: {
    title: 'Break the Pass Curse',
    goal: 'Break the curse idol (&) in region 9, return west, leave.',
    guardian: 'a line-charging ram',
    counterGear: 'bell',
    doneText: 'The idol cracks. The mountain notices. Get home.',
  },
  beast: {
    title: 'Drive Out the Great Beast',
    goal: 'Drive out the Great Beast (B) in region 9, return, leave.',
    guardian: 'the lunging Great Beast',
    counterGear: 'salt',
    doneText: 'The beast flees over the ridge. Now get home.',
  },
};
export function chooseQuestForSeed(rng) {
  const kinds = Object.keys(QUEST_KINDS);
  return kinds[Math.floor(rng() * kinds.length)];
}
export function makeTrueClue(questKind, objectiveRegionName, gateGearName) {
  const q = QUEST_KINDS[questKind];
  return `TRUE CLUE: it waits in region 9 (${objectiveRegionName}), guarded by ${q.guardian}. ${gateGearName} open the gate; a long way round exists.`;
}
export function questPhaseText(state) {
  if (state.phase === 'return') return 'RETURN: cross the changed pass west and leave by < in region 1.';
  if (state.phase === 'won') return 'Quest complete and home again.';
  if (state.phase === 'dead') return 'The run is over.';
  return QUEST_KINDS[state.questKind].goal;
}
