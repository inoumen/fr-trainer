import { exerciseSchema, type Exercise, type Locale, type Skill, type Topic } from './model';
import { grammarText, translate } from './i18n';

type Pattern = [id: string, topic: Topic, vocabulary: string, sentences: string[], correct: string, wrong: string[], infinitive?: string];
const patterns: Record<Skill, Pattern[]> = {
  avoir: [
    ['apply','work',"postuler à une offre",['Elle ___ postulé à une offre à Paris.', 'On ___ postulé à une offre en télétravail.'],'a',['est','ont']],
    ['compare','errands','comparer les prix',['On ___ comparé les prix au marché.', 'On ___ comparé les prix avant de commander.'],'a',['est','ont']],
    ['book','city','réserver une table',['Ils ___ réservé une table à Rouen.', 'Ils ___ réservé une table pour samedi.'],'ont',['sont','a']],
  ],
  etre: [
    ['go','city','aller au marché',['Elle ___ allée au marché.', 'Elle ___ allée à la gare à pied.'],'est',['a','sont']],
    ['arrive','travel','arriver à temps',['Ils ___ arrivés à temps pour le départ.', 'Ils ___ arrivés trop tard à Saint-Lazare.'],'sont',['ont','est']],
  ],
  transitivity: [
    ['climb','city','monter à pied',['Clara ___ montée au troisième étage.', 'Clara ___ montée sans prendre l’ascenseur.'],'est',['a','sont']],
    ['carry','errands','monter les courses',['Clara ___ monté les courses.', 'Clara ___ monté les cartons au grenier.'],'a',['est','sont']],
    ['go-out','city','sortir prendre l’air',['Elles ___ sorties prendre l’air.', 'Elles ___ sorties après le dîner.'],'sont',['ont','est']],
    ['take-out','errands','sortir les poubelles',['Elles ___ sorti les poubelles.', 'Elles ___ sorti les chaises du garage.'],'ont',['sont','a']],
  ],
  irregular: [
    ['take','travel','prendre le train',['J’ai ___ le train pour Rouen.', 'J’ai ___ le premier train pour Paris.'],'pris',['prendu','prit'],'prendre'],
    ['write','work','écrire au recruteur',['Elle a ___ au recruteur.', 'Elle a ___ un message à son équipe.'],'écrit',['écrite','écris'],'écrire'],
    ['do','work','faire le point',['On a ___ le point sur le projet.', 'On a ___ le point avant la réunion.'],'fait',['fais','faite'],'faire'],
  ],
  subject: [
    ['come','work','venir à la réunion',['Léa et Inès sont ___ à la réunion.', 'Léa et Inès sont ___ pour présenter la démo.'],'venues',['venu','venus'],'venir'],
    ['return','travel','rentrer en train',['Les deux collègues (des femmes) sont ___ en train.', 'Les deux collègues (des femmes) sont ___ à Rouen hier soir.'],'rentrées',['rentré','rentrés'],'rentrer'],
  ],
  preceding: [
    ['groceries','errands','faire les courses',['Les courses que j’ai ___ sont dans le coffre.', 'Ces courses, je les ai ___ ce matin.'],'faites',['fait','faits'],'faire'],
    ['tasks','work','terminer les tâches',['Les tâches qu’elle a ___ sont dans le rapport.', 'Ces tâches, elle les a ___ avant la réunion.'],'terminées',['terminé','terminés'],'terminer'],
  ],
  reflexive: [
    ['wash','errands','se laver',['Il s’est ___ avant le petit-déjeuner.'],'lavé',['lavée','lavés'],'se laver'],
    ['wash-f','errands','se laver',['Elle s’est ___ avant de partir.'],'lavée',['lavé','lavées'],'se laver'],
    ['wash-mp','errands','se laver',['Ils se sont ___ après le sport.'],'lavés',['lavé','lavées'],'se laver'],
    ['wash-fp','errands','se laver',['Elles se sont ___ après le sport.'],'lavées',['lavé','lavés'],'se laver'],
    ['prepare','work','se préparer',['Elles se sont ___ pour l’entretien.', 'Elles se sont ___ avant la présentation.'],'préparées',['préparé','préparés'],'se préparer'],
    ['look','city','se regarder',['Elles se sont ___ sans parler.', 'Elles se sont ___ en souriant.'],'regardées',['regardé','regardés'],'se regarder'],
  ],
  following: [
    ['hands','errands','se laver les mains',['Elles se sont ___ les mains avant de dîner.', 'Elles se sont ___ les mains en rentrant.'],'lavé',['lavées','lavés'],'se laver'],
    ['face','errands','se laver le visage',['Marie s’est ___ le visage en rentrant.', 'Elle s’est ___ le visage avant de sortir.'],'lavé',['lavée','lavés'],'se laver'],
    ['teeth','errands','se brosser les dents',['Elles se sont ___ les dents avant de partir.', 'Elles se sont ___ les dents après le repas.'],'brossé',['brossées','brossés'],'se brosser'],
    ['hair','city','se couper les cheveux',['Elles se sont ___ les cheveux avant les vacances.', 'Elles se sont ___ les cheveux à la maison.'],'coupé',['coupées','coupés'],'se couper'],
  ],
  indirect: [
    ['talk','work','se parler',['Elles se sont ___ après l’entretien.', 'Elles se sont ___ au téléphone.'],'parlé',['parlées','parlés'],'se parler'],
    ['reply','work','se répondre',['Elles se sont ___ par e-mail.', 'Elles se sont ___ pendant la réunion.'],'répondu',['répondues','répondus'],'se répondre'],
  ],
  reflexivePreceding: [
    ['washed','errands','se laver les mains',['Les mains qu’elles se sont ___ sentent le savon.', 'Regarde les mains qu’elles se sont ___.'],'lavées',['lavé','lavés'],'se laver'],
    ['broken','city','se casser une dent',['La dent qu’elle s’est ___ lui fait mal.', 'Elle montre la dent qu’elle s’est ___.'],'cassée',['cassé','cassés'],'se casser'],
  ],
};

const transformations: Array<[id: string, skill: Skill, topic: Topic, vocabulary: string, prompt: string | { message: 'tasks' | 'hands' }, answers: string[]]> = [
  ['hands','following','errands','se laver les mains','Elles se lavent les mains.', ['Elles se sont lavé les mains.']],
  ['prepared','reflexive','work','se préparer','Elles se préparent pour l’entretien.', ['Elles se sont préparées pour l’entretien.']],
  ['talk','indirect','work','se parler','Elles se parlent après la réunion.', ['Elles se sont parlé après la réunion.']],
  ['train','irregular','travel','prendre le train','Nous prenons le train pour Rouen.', ['Nous avons pris le train pour Rouen.']],
  ['apply','avoir','work','postuler à une offre','On postule à cette offre.', ['On a postulé à cette offre.']],
  ['go','etre','city','aller au marché','Elle va au marché.', ['Elle est allée au marché.']],
  ['come','subject','work','venir à la réunion','Léa et Inès viennent à la réunion.', ['Léa et Inès sont venues à la réunion.']],
  ['take-out','transitivity','errands','sortir les poubelles','Elles sortent les poubelles.', ['Elles ont sorti les poubelles.']],
  ['tasks','preceding','work','terminer les tâches',{ message: 'tasks' }, ['Ces tâches, elle les a terminées.']],
  ['hands-cod','reflexivePreceding','errands','se laver les mains',{ message: 'hands' }, ['les mains qu’elles se sont lavées']],
];

export function generateExercises(locale: Locale = 'ru'): Exercise[] {
  const t = translate(locale);
  const drills = (Object.keys(patterns) as Skill[]).flatMap(skill =>
    patterns[skill].flatMap(([id, topic, vocabulary, sentences, correct, wrong, infinitive]) =>
      sentences.flatMap((prompt, variant) => (['choice', 'input'] as const).map(type => ({
        id: `${skill}:${id}:${variant}:${type}`, type, level: infinitive && skill !== 'irregular' ? 'B1' : 'A2',
        prompt, promptLanguage: 'fr',
        instruction: infinitive
          ? t(type === 'choice' ? 'chooseForm' : 'typeForm').replace('{verb}', infinitive)
          : t(type === 'choice' ? 'chooseAuxiliary' : 'typeAuxiliary'),
        answers: [correct], distractors: type === 'choice' ? wrong : [], skill, topic, vocabulary: [vocabulary],
        explanation: grammarText(locale, skill).explanation, difficulty: type === 'choice' ? 1 : 2, source: 'template', error: skill,
      }))),
    ),
  );
  const production = transformations.map(([id, skill, topic, vocabulary, prompt, answers]) => ({
    id: `transform:${id}`, type: 'transform', level: 'B1',
    prompt: typeof prompt === 'string' ? prompt : t(prompt.message),
    promptLanguage: typeof prompt === 'string' ? 'fr' : locale,
    instruction: t(typeof prompt === 'string' ? 'rewrite' : 'writeFrench'),
    answers, distractors: [], skill, topic, vocabulary: [vocabulary], explanation: grammarText(locale, skill).explanation,
    difficulty: 3, source: 'template', error: skill,
  }));
  return exerciseSchema.array().parse([...drills, ...production]);
}
