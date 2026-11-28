import type { Attempt, Exercise, Profile, Skill } from './model';

const day = 86_400_000;
export const contrast: Partial<Record<Skill, Skill[]>> = {
  following: ['reflexive', 'reflexivePreceding'],
  reflexive: ['following', 'indirect'],
  indirect: ['reflexive', 'following'],
  reflexivePreceding: ['following', 'preceding'],
  avoir: ['etre', 'transitivity'],
  etre: ['avoir', 'transitivity'],
};

export function normalize(value: string, accents: boolean) {
  const cleaned = value.normalize('NFC').toLocaleLowerCase('fr').replace(/[’‘ʼ]/g, "'")
    .replace(/\s*'\s*/g, "'").replace(/\s*,\s*/g, ', ').trim().replace(/[.!?]+$/, '').trim()
    .replace(/\s+/g, ' ');
  return accents ? cleaned : cleaned.normalize('NFD').replace(/\p{M}/gu, '');
}

export function isCorrect(exercise: Exercise, answer: string, accents: boolean) {
  return exercise.answers.some(expected => normalize(expected, accents) === normalize(answer, accents));
}

export function baseline(exercise: Exercise) {
  const reading = exercise.prompt.split(/\s+/).length * 300;
  return 2_000 + reading + (exercise.type === 'choice' ? 0 : exercise.answers[0].length * 260);
}

export function stats(attempts: Attempt[]) {
  const ordered = [...attempts].sort((a, b) => a.at - b.at);
  const recent = ordered.slice(-8);
  const last = ordered.at(-1);
  if (!last) return { count: 0, correct: 0, mastery: 0, due: 0 };
  let streak = 0;
  for (const attempt of [...ordered].reverse()) {
    if (!attempt.correct || attempt.hinted) break;
    streak++;
  }
  const quality = recent.reduce((sum, attempt) => {
    if (!attempt.correct) return sum;
    if (attempt.hinted) return sum + 0.4;
    const speed = attempt.type === 'choice' ? 0 : 0.05 * Math.max(0, 1 - attempt.normalizedTime / 2);
    return sum + 0.85 + (attempt.unseen ? 0.10 : 0) + speed;
  }, 0);
  const examples = new Set(ordered.filter(item => item.correct && !item.hinted && item.type !== 'choice').map(item => exampleId(item.exerciseId)));
  const mastery = Math.round(100 * (quality / recent.length) * Math.min(1, examples.size / 4 + 0.25));
  const intervals = [0, 1, 3, 7, 14, 30];
  return { count: ordered.length, correct: ordered.filter(a => a.correct).length, mastery,
    due: last.at + intervals[Math.min(streak, intervals.length - 1)] * day };
}

export function exampleId(exerciseId: string) {
  return exerciseId.replace(/:(choice|input)$/, '');
}

export function selectExercise(bank: Exercise[], attempts: Attempt[], used: string[], profile: Profile, now: number, mixed: boolean, focus?: Skill) {
  const candidates = bank.filter(item => !focus || item.skill === focus);
  const unseenInSession = candidates.filter(item => !used.some(id => exampleId(id) === exampleId(item.id)));
  const pool = unseenInSession.length ? unseenInSession : candidates.filter(item => item.id !== used.at(-1));
  const skillStats = new Map([...new Set(pool.map(item => item.skill))].map(skill => [skill, stats(attempts.filter(a => a.skill === skill))]));
  const vocabularyStats = new Map([...new Set(pool.flatMap(item => item.vocabulary))].map(word => [word, stats(attempts.filter(a => a.vocabulary.includes(word)))]));
  const last = attempts.at(-1);
  const ideal = (mastery: number) => mastery >= 45 ? 3 : mastery >= 20 ? 2 : 1;
  function score(item: Exercise) {
    const skill = skillStats.get(item.skill)!;
    const seen = attempts.filter(attempt => exampleId(attempt.exerciseId) === exampleId(item.id));
    const difficulty = mixed ? 3 : ideal(skill.mastery);
    const remediate = !mixed && last && !last.correct;
    return (skill.due <= now ? 13 : 0) + (100 - skill.mastery) / 15
      + (remediate && item.skill === last.skill ? 14 : 0)
      + (remediate && contrast[last.skill]?.includes(item.skill) ? 11 : 0)
      - (last?.correct && last.skill === item.skill ? 9 : 0)
      - Math.abs(item.difficulty - difficulty) * 3
      + (profile.topics.includes(item.topic) ? 4 : 0)
      + (profile.level !== 'A2' || item.level === 'A2' ? 2 : 0)
      + (item.vocabulary.some(word => vocabularyStats.get(word)!.due <= now) ? 2 : 0)
      - seen.length * 6
      - (used.includes(item.id) ? 15 : 0);
  }
  return pool.map(item => ({ item, score: score(item) })).sort((a, b) => b.score - a.score)[0]?.item;
}
