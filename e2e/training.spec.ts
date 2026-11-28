import { expect, test } from '@playwright/test';

test('saves profile, accepts keyboard answers and restores progress after reload', async ({ page }) => {
  await page.addInitScript(() => { Reflect.deleteProperty(Crypto.prototype, 'randomUUID'); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Профиль' }).click();
  await page.getByLabel('Имя').fill('Test learner');
  await page.getByLabel('Заданий за тренировку').fill('3');
  await page.getByLabel('Тема', { exact: true }).selectOption('dark');
  await page.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByRole('status')).toHaveText('Профиль сохранён.');
  await page.getByRole('button', { name: 'Тренировка', exact: true }).click();
  await page.getByRole('button', { name: 'Начать тренировку' }).click();
  for (let step = 0; step < 3; step++) {
    const field = page.getByLabel('Твой ответ');
    if (await field.isVisible()) await field.fill('test');
    else await page.keyboard.press('1');
    await page.keyboard.press('Enter');
    await expect(page.locator('.feedback')).toBeVisible();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'Тренировка завершена' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Прогресс', exact: true }).click();
  await expect(page.getByText('Всего ответов').locator('..')).toContainText('3');
  await page.getByRole('button', { name: 'Профиль' }).click();
  await expect(page.getByLabel('Имя')).toHaveValue('Test learner');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('switches app languages while retaining a legacy profile and attempts', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('fluency-profile-v1', JSON.stringify({
      name: 'Existing learner', level: 'A2', target: 'B1', topics: ['work', 'city', 'travel', 'errands'],
      length: 5, accents: false, theme: 'light',
    }));
    localStorage.setItem('fluency-attempts-v1', JSON.stringify([{
      id: 'old', exerciseId: 'avoir:apply:0:choice', skill: 'avoir', vocabulary: [],
      type: 'choice', correct: false, responseMs: 400, normalizedTime: 0.2, hinted: false,
      unseen: true, error: 'Выбор avoir', at: Date.now(), answer: 'est',
    }]));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Профиль' }).click();
  const language = page.locator('#app-language');
  await expect(language).toHaveValue('ru');
  await expect(language.locator('option')).toHaveText(['Русский', 'Українська', 'English', 'Polski']);
  await language.selectOption('uk');
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Профіль збережено.');
  await expect(page.getByLabel('Ім’я')).toHaveValue('Existing learner');
  await page.getByRole('button', { name: 'Прогрес', exact: true }).click();
  await expect(page.getByText('Вибір avoir · 1')).toBeVisible();

  await page.getByRole('button', { name: 'Профіль' }).click();
  await language.selectOption('en');
  await page.getByRole('button', { name: 'Зберегти', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Profile saved.');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('button', { name: 'Start training' }).click();
  await expect(page.locator('.prompt')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('.instruction')).toHaveText('Choose the auxiliary verb.');
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.feedback')).toContainText('Most verbs form the passé composé with avoir.');

  await page.getByRole('button', { name: 'End session' }).click();
  await page.getByRole('button', { name: 'Profile' }).click();
  await expect(language).toHaveValue('en');
  await language.selectOption('pl');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Profil zapisany.');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await page.getByLabel('Konstrukcja').selectOption('avoir');
  await page.getByRole('button', { name: 'Ćwicz tę konstrukcję' }).click();
  await expect(page.locator('.prompt')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('.instruction')).toHaveText('Wybierz czasownik posiłkowy.');
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('.feedback')).toContainText('Większość czasowników tworzy passé composé z avoir.');

  await page.getByRole('button', { name: 'Zakończ trening' }).click();
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.getByLabel('Język aplikacji')).toHaveValue('pl');
  await language.selectOption('ru');
  await page.getByRole('button', { name: 'Zapisz', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Профиль сохранён.');
});
