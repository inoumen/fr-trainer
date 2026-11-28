import { describe, expect, it } from 'vitest';
import { generateExercises } from './grammar';
import { baseline, exampleId, isCorrect, selectExercise, stats } from './learning';
import { defaultProfile, type Attempt } from './model';

const bank = generateExercises();

describe('passé composé', () => {
  it.each([
    ['reflexive:wash:0:input', 'lavé', 'lavée'],
    ['reflexive:wash-f:0:input', 'lavée', 'lavé'],
    ['reflexive:wash-mp:0:input', 'lavés', 'lavé'],
    ['reflexive:wash-fp:0:input', 'lavées', 'lavé'],
    ['following:hands:0:input', 'lavé', 'lavées'],
    ['indirect:talk:0:input', 'parlé', 'parlées'],
    ['reflexive:look:0:input', 'regardées', 'regardé'],
    ['reflexivePreceding:washed:0:input', 'lavées', 'lavé'],
    ['preceding:groceries:0:input', 'faites', 'fait'],
    ['transitivity:carry:0:input', 'a', 'est'],
    ['transitivity:climb:0:input', 'est', 'a'],
  ])('%s', (id, correct, wrong) => {
    const exercise = bank.find(item => item.id === id)!;
    expect(isCorrect(exercise, correct, true)).toBe(true);
    expect(isCorrect(exercise, wrong, true)).toBe(false);
  });

  it('handles compatible punctuation and optional accents', () => {
    const exercise = bank.find(item => item.id === 'transform:hands-cod')!;
    expect(isCorrect(exercise, " Les mains qu'elles se sont lavees. ", false)).toBe(true);
    expect(isCorrect(exercise, " Les mains qu'elles se sont lavees. ", true)).toBe(false);
    expect(isCorrect(exercise, 'Les mains qu’elles se sont lavées.', true)).toBe(true);
  });

  it('generates unique IDs and options that remain distinct when accents are ignored', () => {
    expect(new Set(bank.map(item => item.id)).size).toBe(bank.length);
    for (const exercise of bank) {
      expect(exercise.distractors.some(wrong => isCorrect(exercise, wrong, false))).toBe(false);
    }
  });
});

describe('review', () => {
  const failed = bank.find(item => item.id === 'following:hands:0:input')!;
  const attempt: Attempt = {
    id: 'attempt', exerciseId: failed.id, skill: failed.skill, vocabulary: failed.vocabulary,
    type: failed.type, correct: false, hinted: false, unseen: true, at: 10,
    responseMs: 500, normalizedTime: 500 / baseline(failed), answer: 'lavées', error: failed.error,
  };
  it('revisits the misconception using a different example', () => {
    const next = selectExercise(bank, [attempt], [failed.id], defaultProfile, 11, false)!;
    expect(next.skill).toBe('following');
    expect(exampleId(next.id)).not.toBe(exampleId(failed.id));
  });
  it('makes a miss due now and schedules correct independent attempts', () => {
    expect(stats([attempt]).due).toBe(attempt.at);
    expect(stats([{ ...attempt, correct: true }]).due).toBe(attempt.at + 86400000);
    expect(stats([{ ...attempt, correct: true, hinted: true }]).due).toBe(attempt.at);
  });
});
