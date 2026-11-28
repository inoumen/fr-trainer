import { z } from 'zod';

export const skillId = z.enum([
  'avoir', 'etre', 'transitivity', 'irregular', 'subject', 'preceding',
  'reflexive', 'following', 'indirect', 'reflexivePreceding',
]);
export type Skill = z.infer<typeof skillId>;
type GrammarGroup = 'auxiliary' | 'participle' | 'agreement' | 'reflexiveVerbs';

export const grammarGroups: ReadonlyArray<{ label: GrammarGroup; skills: readonly Skill[] }> = [
  { label: 'auxiliary', skills: ['avoir', 'etre', 'transitivity'] },
  { label: 'participle', skills: ['irregular'] },
  { label: 'agreement', skills: ['subject', 'preceding'] },
  { label: 'reflexiveVerbs', skills: ['reflexive', 'following', 'indirect', 'reflexivePreceding'] },
];

export const topicId = z.enum(['work', 'city', 'travel', 'errands']);
export type Topic = z.infer<typeof topicId>;
export const localeId = z.enum(['ru', 'uk', 'en', 'pl']);
export type Locale = z.infer<typeof localeId>;

export const profileSchema = z.object({
  name: z.string().trim().max(80),
  level: z.enum(['A2', 'B1', 'B2']),
  target: z.enum(['A2', 'B1', 'B2']),
  topics: z.array(topicId).min(1),
  length: z.number().int().min(3).max(15),
  accents: z.boolean(),
  theme: z.enum(['light', 'dark']),
  locale: localeId.default('ru'),
});
export type Profile = z.infer<typeof profileSchema>;
export const defaultProfile: Profile = { name: '', level: 'A2', target: 'B1', topics: ['work','city','travel','errands'], length: 5, accents: false, theme: 'light', locale: 'ru' };

export const exerciseSchema = z.object({
  id: z.string().min(1), type: z.enum(['choice','input','transform']), level: z.enum(['A2','B1']),
  prompt: z.string().min(1), promptLanguage: z.union([localeId, z.literal('fr')]), instruction: z.string().min(1), answers: z.array(z.string().min(1)).min(1),
  distractors: z.array(z.string().min(1)), skill: skillId, vocabulary: z.array(z.string().min(1)).min(1),
  explanation: z.string().min(1), topic: topicId, difficulty: z.number().int().min(1).max(3),
  source: z.literal('template'), error: z.string().min(1),
});
export type Exercise = z.infer<typeof exerciseSchema>;

export const attemptSchema = z.object({
  id: z.string(), exerciseId: z.string(), skill: skillId, vocabulary: z.array(z.string()),
  type: exerciseSchema.shape.type, correct: z.boolean(), responseMs: z.number().nonnegative(),
  normalizedTime: z.number().nonnegative(), hinted: z.boolean(), unseen: z.boolean(),
  error: z.string().nullable(), at: z.number(), answer: z.string(),
});
export type Attempt = z.infer<typeof attemptSchema>;
