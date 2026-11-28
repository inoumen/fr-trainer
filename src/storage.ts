import { isTauri } from '@tauri-apps/api/core';
import Database from '@tauri-apps/plugin-sql';
import { attemptSchema, profileSchema, defaultProfile, type Attempt, type Profile } from './model';

let connection: Promise<Database> | undefined;
function database() {
  connection ??= Database.load('sqlite:trainer.db').catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}

const profileKey = 'fluency-profile-v1';
const attemptKey = 'fluency-attempts-v1';

export async function loadData() {
  if (!isTauri()) {
    const profile = localStorage.getItem(profileKey);
    return { profile: profile ? profileSchema.parse(JSON.parse(profile)) : defaultProfile,
      attempts: attemptSchema.array().parse(JSON.parse(localStorage.getItem(attemptKey) ?? '[]')) };
  }
  const db = await database();
  const [profiles, attempts] = await Promise.all([
    db.select<{ data: string }[]>('SELECT data FROM profile WHERE id = 1'),
    db.select<{ data: string }[]>('SELECT data FROM attempts ORDER BY rowid'),
  ]);
  return {
    profile: profiles.length ? profileSchema.parse(JSON.parse(profiles[0].data)) : defaultProfile,
    attempts: attempts.map(row => attemptSchema.parse(JSON.parse(row.data))),
  };
}

export async function saveProfile(profile: Profile) {
  const data = JSON.stringify(profileSchema.parse(profile));
  if (!isTauri()) {
    localStorage.setItem(profileKey, data);
    return;
  }
  await (await database()).execute('INSERT INTO profile VALUES (1, $1) ON CONFLICT(id) DO UPDATE SET data = excluded.data', [data]);
}

export async function saveAttempt(attempt: Attempt) {
  const data = JSON.stringify(attemptSchema.parse(attempt));
  if (!isTauri()) {
    const attempts = attemptSchema.array().parse(JSON.parse(localStorage.getItem(attemptKey) ?? '[]'));
    if (!attempts.some(item => item.id === attempt.id)) localStorage.setItem(attemptKey, JSON.stringify([...attempts, attempt]));
    return;
  }
  await (await database()).execute('INSERT INTO attempts VALUES ($1, $2) ON CONFLICT(id) DO NOTHING', [attempt.id, data]);
}
