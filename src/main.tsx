import { StrictMode, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { generateExercises } from './grammar';
import { baseline, exampleId, isCorrect, selectExercise, stats } from './learning';
import { defaultProfile, grammarGroups, localeId, profileSchema, skillId, topicId, type Attempt, type Exercise, type Locale, type Profile, type Skill } from './model';
import { loadData, saveAttempt, saveProfile } from './storage';
import { grammarText, languageNames, translate } from './i18n';
import './style.css';

type Mode = 'daily' | 'focus' | 'mixed';
type Page = 'train' | 'progress' | 'profile';
const tabs: Page[] = ['train', 'progress', 'profile'];
const letters = ['à','â','ç','é','è','ê','ë','î','ï','ô','œ','ù','û','ü'];
type Session = { mode: Mode; focus?: Skill; used: string[]; results: Attempt[]; exercise?: Exercise };

function Training({ session, update, profile, bank, history, record }: {
  session: Session; update: (value: Session | null) => void; profile: Profile;
  bank: Exercise[]; history: Attempt[]; record: (attempt: Attempt) => Promise<void>;
}) {
  const exercise = session.exercise!;
  const t = translate(profile.locale);
  const [answer, setAnswer] = useState('');
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState<Attempt>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const started = useRef(performance.now());
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const attemptId = useRef<string | null>(null);
  const saving = useRef(false);
  const options = [...exercise.distractors];
  const position = exercise.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % (options.length + 1);
  options.splice(position, 0, exercise.answers[0]);

  useEffect(() => {
    (feedback ? next.current : input.current ?? submit.current)?.focus();
  }, [feedback]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (exercise.type !== 'choice' || feedback || pending || event.altKey || event.ctrlKey || event.metaKey) return;
      const choice = options[Number(event.key) - 1];
      if (!choice || !/^[1-9]$/.test(event.key)) return;
      event.preventDefault();
      setAnswer(choice);
      submit.current?.focus();
    }
    const element = form.current;
    element?.addEventListener('keydown', shortcut);
    return () => element?.removeEventListener('keydown', shortcut);
  });

  async function check(event: FormEvent) {
    event.preventDefault();
    if (saving.current || feedback || !answer.trim()) return;
    saving.current = true;
    setPending(true);
    setError('');
    const responseMs = Math.round(performance.now() - started.current);
    const correct = isCorrect(exercise, answer, profile.accents);
    attemptId.current ??= crypto.randomUUID?.()
      ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
    const attempt: Attempt = {
      id: attemptId.current, exerciseId: exercise.id, skill: exercise.skill, vocabulary: exercise.vocabulary,
      type: exercise.type, correct, responseMs, normalizedTime: responseMs / baseline(exercise),
      hinted: hint, unseen: !history.some(item => exampleId(item.exerciseId) === exampleId(exercise.id)),
      error: correct ? null : exercise.error, at: Date.now(), answer,
    };
    try {
      await record(attempt);
      setFeedback(attempt);
    } catch {
      setError(t('answerFailed'));
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  function continueSession() {
    if (!feedback) return;
    const used = [...session.used, exercise.id];
    const results = [...session.results, feedback];
    const selected = used.length < profile.length
      ? selectExercise(bank, history, used, profile, Date.now(), session.mode === 'mixed', session.focus)
      : undefined;
    update({ ...session, exercise: selected, used, results });
  }

  function insertLetter(letter: string) {
    const field = input.current;
    if (!field) return;
    const start = field.selectionStart ?? answer.length;
    const end = field.selectionEnd ?? start;
    setAnswer(answer.slice(0, start) + letter + answer.slice(end));
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + letter.length, start + letter.length);
    });
  }

  return <section className="card training">
    <div className="exercise-meta"><span>{t(session.mode)}</span><span>{session.used.length + 1} / {profile.length}</span></div>
    <progress value={session.used.length + Number(Boolean(feedback))} max={profile.length} aria-label={t('sessionProgress')} />
    <p className="instruction">{exercise.instruction}</p>
    <h2 className="prompt" lang={exercise.promptLanguage}>{exercise.prompt}</h2>
    <form ref={form} onSubmit={check}>
      {exercise.type === 'choice' ? <div className="options" aria-label={t('options')}>
        {options.map((option, index) => <button type="button" className="option" key={option} disabled={Boolean(feedback) || pending} aria-pressed={answer === option} onClick={() => { setAnswer(option); submit.current?.focus(); }}><kbd>{index + 1}</kbd><span lang="fr">{option}</span></button>)}
      </div> : <><label htmlFor="answer">{t('answer')}</label>
        <input id="answer" ref={input} lang="fr" value={answer} onChange={event => setAnswer(event.target.value)} disabled={Boolean(feedback) || pending} autoComplete="off" spellCheck={false} />
        {!feedback && <div className="letters" aria-label={t('letters')}>{letters.map(letter => <button key={letter} type="button" disabled={pending} onClick={() => insertLetter(letter)}>{letter}</button>)}</div>}
      </>}
      {error && <p role="alert">{error}</p>}
      {feedback ? <div className="feedback" data-correct={feedback.correct} role="status">
        <strong>{feedback.correct ? t('correct') : t('incorrect')}</strong>
        <p className="solution" lang="fr">{exercise.prompt.includes('___') ? exercise.prompt.replace('___', exercise.answers[0]) : exercise.answers[0]}</p>
        <p>{exercise.explanation}</p>
        <p className="muted" lang="fr">{exercise.vocabulary.join(' · ')}</p>
      </div> : null}
      <div className="actions">
        {feedback ? <button type="button" ref={next} className="primary" onClick={continueSession}>{session.used.length + 1 === profile.length ? t('results') : t('next')} <kbd>↵</kbd></button>
          : <button className="primary" ref={submit} aria-disabled={!answer.trim() || pending}>{pending ? t('saving') : t('check')} <kbd>↵</kbd></button>}
        {!feedback && exercise.type !== 'choice' && session.mode !== 'mixed' && <button type="button" disabled={pending} onClick={() => setHint(true)}>{t('hint')}</button>}
      </div>
      {hint && !feedback && <p role="status">{exercise.explanation}</p>}
    </form>
  </section>;
}

function Dashboard({ attempts, locale }: { attempts: Attempt[]; locale: Locale }) {
  const t = translate(locale);
  const correct = attempts.filter(item => item.correct).length;
  const words = [...new Set(attempts.flatMap(item => item.vocabulary))];
  const mistakes = skillId.options
    .map(skill => ({ skill, count: attempts.filter(item => item.skill === skill && item.error !== null).length }))
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count);
  const now = Date.now();
  const today = new Date().setHours(0, 0, 0, 0);
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, attempts }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fluency-attempts.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="dashboard">
    <div className="metrics">
      <div className="card"><strong>{attempts.length}</strong><span>{t('total')}</span></div>
      <div className="card"><strong>{attempts.length ? Math.round(correct / attempts.length * 100) + '%' : '—'}</strong><span>{t('accuracy')}</span></div>
      <div className="card"><strong>{attempts.filter(item => item.at >= today).length}</strong><span>{t('today')}</span></div>
    </div>
    <section className="card"><h2>Passé composé</h2>{grammarGroups.map(group => <section key={group.label} className="skill-group">
      <h3>{t(group.label)}</h3><ul className="skill-list">
      {group.skills.map(skill => {
        const result = stats(attempts.filter(item => item.skill === skill));
        return <li key={skill}><div><span>{grammarText(locale, skill).title}</span><small>{result.count ? (result.due <= now ? t('due') : new Date(result.due).toLocaleDateString(locale)) : t('newSkill')}</small></div><meter min={0} max={100} value={result.mastery} aria-label={grammarText(locale, skill).title} /><span>{result.mastery}%</span></li>;
      })}
    </ul></section>)}</section>
    <section className="card"><h2>{t('vocabulary')}</h2>{words.length ? <ul className="skill-list">{words.map(word => {
      const result = stats(attempts.filter(item => item.vocabulary.includes(word)));
      return <li key={word}><div lang="fr">{word}</div><meter min={0} max={100} value={result.mastery} aria-label={word} /><span>{result.mastery}%</span></li>;
    })}</ul> : <p>{t('noVocabulary')}</p>}</section>
    {mistakes.length > 0 && <section className="card"><h2>{t('mistakes')}</h2><ul>{mistakes.map(item => <li key={item.skill}>{grammarText(locale, item.skill).mistake} · {item.count}</li>)}</ul></section>}
    <button onClick={download}>{t('download')}</button>
  </div>;
}

function ProfileEditor({ profile, onSave }: { profile: Profile; onSave: (next: Profile) => Promise<void> }) {
  const t = translate(profile.locale);
  const [draft, setDraft] = useState(profile);
  const [status, setStatus] = useState<'invalidProfile' | 'saved' | 'saveFailed'>();
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const parsed = profileSchema.safeParse(draft);
    if (!parsed.success) {
      setStatus('invalidProfile');
      return;
    }
    setPending(true);
    try {
      await onSave(parsed.data);
      setStatus('saved');
    } catch {
      setStatus('saveFailed');
    } finally {
      setPending(false);
    }
  }
  return <form className="card editor" onSubmit={submit}>
    <label>{t('name')}<input value={draft.name} maxLength={80} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
    <div className="fields">{(['level','target'] as const).map(key => <label key={key}>{key === 'level' ? t('level') : t('target')}<select value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })}>{['A2','B1','B2'].map(level => <option key={level}>{level}</option>)}</select></label>)}</div>
    <fieldset><legend>{t('practiceTopics')}</legend>{topicId.options.map(topic => <label className="check" key={topic}><input type="checkbox" checked={draft.topics.includes(topic)} onChange={event => setDraft({ ...draft, topics: event.target.checked ? [...draft.topics, topic] : draft.topics.filter(value => value !== topic) })} />{t(topic)}</label>)}</fieldset>
    <div className="fields"><label>{t('length')}<input type="number" min={3} max={15} required value={Number.isNaN(draft.length) ? '' : draft.length} onChange={event => setDraft({ ...draft, length: event.target.valueAsNumber })} /></label>
      <div><label htmlFor="theme">{t('theme')}</label><select id="theme" value={draft.theme} onChange={event => setDraft({ ...draft, theme: event.target.value === 'dark' ? 'dark' : 'light' })}><option value="light">{t('light')}</option><option value="dark">{t('dark')}</option></select></div></div>
    <label htmlFor="app-language">{t('language')}</label>
    <select id="app-language" value={draft.locale} onChange={event => setDraft({ ...draft, locale: localeId.parse(event.target.value) })}>
      {localeId.options.map(locale => <option key={locale} value={locale} lang={locale}>{languageNames[locale]}</option>)}
    </select>
    <label className="check"><input type="checkbox" checked={draft.accents} onChange={event => setDraft({ ...draft, accents: event.target.checked })} />{t('accents')}</label>
    <div className="actions"><button className="primary" disabled={pending}>{t('save')}</button><span role="status">{status && t(status)}</span></div>
  </form>;
}

function App() {
  const [page, setPage] = useState<Page>('train');
  const [profile, setProfile] = useState(defaultProfile);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [focus, setFocus] = useState<Skill>('following');
  const [session, setSession] = useState<Session | null>(null);
  const t = translate(profile.locale);
  const bank = useMemo(() => generateExercises(profile.locale), [profile.locale]);

  useEffect(() => {
    let active = true;
    loadData().then(data => {
      if (!active) return;
      setProfile(data.profile);
      setAttempts(data.attempts);
      setLoading(false);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = profile.theme;
    document.documentElement.lang = profile.locale;
  }, [profile.theme, profile.locale]);

  function start(mode: Mode) {
    const skill = mode === 'focus' ? focus : undefined;
    setSession({ mode, focus: skill, used: [], results: [], exercise: selectExercise(bank, attempts, [], profile, Date.now(), mode === 'mixed', skill) });
  }

  async function record(attempt: Attempt) {
    await saveAttempt(attempt);
    setAttempts(previous => previous.some(item => item.id === attempt.id) ? previous : [...previous, attempt]);
  }

  if (error) return <main><h1>{t('loadFailed')}</h1><button onClick={() => location.reload()}>{t('retry')}</button></main>;
  if (loading) return <main role="status">{t('loading')}</main>;
  return <div className="shell">
    <aside><div className="brand"><span className="mark" aria-hidden="true">é</span><span>French Fluency<br />Trainer</span></div>
      <nav aria-label={t('sections')}>{tabs.map(tab => <button key={tab} aria-current={page === tab ? 'page' : undefined} disabled={Boolean(session?.exercise) && tab !== 'train'} onClick={() => setPage(tab)}>{t(tab)}</button>)}</nav>
      <small>{t('french')} · {profile.level} → {profile.target}</small>
    </aside>
    <main><header><h1>{t(page)}</h1>{page === 'train' && session && <button onClick={() => setSession(null)}>{session.exercise ? t('end') : t('back')}</button>}</header>
      {page === 'progress' && <Dashboard attempts={attempts} locale={profile.locale} />}
      {page === 'profile' && <ProfileEditor profile={profile} onSave={async next => { await saveProfile(next); setProfile(next); }} />}
      {page === 'train' && (session?.exercise ? <Training key={session.used.length} session={session} update={setSession} profile={profile} bank={bank} history={attempts} record={record} />
        : session ? <section className="card"><h2>{t('completed')}</h2><p>{t('score').replace('{correct}', String(session.results.filter(item => item.correct).length)).replace('{total}', String(session.results.length))}</p><button className="primary" onClick={() => { setSession(null); setPage('progress'); }}>{t('viewProgress')}</button></section>
          : <div className="modes"><section className="card hero"><p className="eyebrow">{t('grammar')} · {profile.level}–{profile.target}</p><h2 lang="fr">Passé composé</h2><p>{t('intro')}</p><button className="primary" onClick={() => start('daily')}>{t('startDaily')} <span aria-hidden="true">→</span></button></section>
            <section className="card"><h2>{t('lab')}</h2><p>{t('labIntro')}</p><label htmlFor="skill">{t('construction')}</label><select id="skill" value={focus} onChange={event => setFocus(event.target.value as Skill)}>{grammarGroups.map(group => <optgroup key={group.label} label={t(group.label)}>{group.skills.map(skill => <option key={skill} value={skill}>{grammarText(profile.locale, skill).title}</option>)}</optgroup>)}</select><button onClick={() => start('focus')}>{t('startLab')}</button></section>
            <section className="card"><h2>{t('mixedTitle')}</h2><p>{t('mixedIntro')}</p><button onClick={() => start('mixed')}>{t('startMixed')}</button></section></div>)}
    </main>
  </div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
