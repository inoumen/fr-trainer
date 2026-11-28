import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';

it('creates a local profile and preserves one row per attempt ID', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(readFileSync('src-tauri/migrations/001.sql', 'utf8'));
    const saveProfile = db.prepare('INSERT INTO profile VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data');
    saveProfile.run('{"level":"A2"}');
    saveProfile.run('{"level":"B1"}');
    expect(db.prepare('SELECT data FROM profile').get()?.data).toBe('{"level":"B1"}');

    const saveAttempt = db.prepare('INSERT INTO attempts VALUES (?, ?) ON CONFLICT(id) DO NOTHING');
    saveAttempt.run('first', '{"correct":true}');
    saveAttempt.run('first', '{"correct":false}');
    expect(db.prepare('SELECT data FROM attempts').all()).toEqual([{ data: '{"correct":true}' }]);
  } finally {
    db.close();
  }
});
