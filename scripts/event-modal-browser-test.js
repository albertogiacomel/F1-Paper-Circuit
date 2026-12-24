import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { openBrowser, delay } from './game-kit-cdp.js';

const root = resolve(import.meta.dirname, '..');
const captureScreenshots = process.env.CAPTURE_SCREENSHOTS === '1';

const page = await openBrowser(join(root, 'dist'), {
  entry: '/index.html',
  artifactsPath: join(root, 'artifacts', 'event-modal'),
  blockRemoteAI: true,
});

const { evaluate, command } = page;

const wait = async (expression, timeoutMs = 10000) => {
  const attempts = Math.ceil(timeoutMs / 25);
  for (let i = 0; i < attempts; i++) {
    if (await evaluate(expression)) return;
    await delay(25);
  }
  throw new Error('Browser condition failed: ' + expression);
};

const press = async (key, code, vk) => {
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
};

const clickButtonByText = async (pattern) => {
  await evaluate(`(() => {
    const re = new RegExp(${JSON.stringify(pattern)}, 'i');
    const btn = [...document.querySelectorAll('button')].find(b => !b.disabled && re.test(b.textContent.trim()));
    if (!btn) throw new Error('Button not found: ' + re);
    btn.click();
  })()`);
};

try {
  await command('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  await wait('Boolean(window.__gameKit)');
  await evaluate('localStorage.clear(); window.__gameKit.settings.update({ language: "it", theme: "light", muted: true })');
  await wait('document.documentElement.lang === "it" && !document.documentElement.classList.contains("dark")');
  // Dismiss optional Klaro privacy banner if rendered so it does not overlap screenshots or dialogs
  await evaluate('document.querySelector("#klaro-cookie-notice button")?.click()');

  // 1. Start 1 vs 1 local race
  await clickButtonByText('1 VS 1 LOCALE');
  await wait('Boolean(document.querySelector(\'button[aria-label^="Lancia Dado"]\'))');

  // 2. Open SettingsModal, verify auto-close toggle defaults to ON, enable manual dice
  await clickButtonByText('^Gara$');
  await wait('Boolean(document.querySelector(\'[data-setting-auto-close="true"]\'))');
  assert.equal(
    await evaluate('document.querySelector(\'[data-setting-auto-close="true"]\').getAttribute("aria-checked")'),
    'true',
    'Auto-close modals should default to enabled'
  );
  if (captureScreenshots) {
    const settingsShot = await command('Page.captureScreenshot', { format: 'png' });
    await writeFile('/tmp/settings-auto-close.png', Buffer.from(settingsShot.data, 'base64'));
  }

  // Enable manual dice switch (first switch in settings modal)
  await evaluate('document.querySelectorAll(\'button[role="switch"]\')[0].click()');
  await wait('document.querySelectorAll(\'button[role="switch"]\')[0].getAttribute("aria-checked") === "true"');
  await clickButtonByText('^Chiudi$');
  await wait('Boolean(document.querySelector(\'button[aria-label^="Inserisci Dado"]\'))');

  // 3. Focus Roll button, open MANUAL_INPUT, verify dialog semantics & Escape + focus restoration
  await evaluate('document.querySelector(\'button[aria-label^="Inserisci Dado"]\').focus()');
  await evaluate('document.querySelector(\'button[aria-label^="Inserisci Dado"]\').click()');
  await wait('Boolean(document.querySelector(\'dialog[open] [data-purpose="manual-input-modal-card"]\'))');
  assert.equal(
    await evaluate('document.querySelector(\'[data-purpose="manual-input-modal-card"]\').closest("dialog").matches(":modal")'),
    true,
    'MANUAL_INPUT should open inside a native modal <dialog>'
  );
  assert.equal(
    await evaluate('document.querySelector(\'[data-purpose="manual-input-modal-card"] h2\').textContent.trim()'),
    'Inserisci il Dado'
  );
  assert.equal(
    await evaluate('document.querySelector(\'[data-purpose="manual-input-modal-card"]\').contains(document.activeElement)'),
    true,
    'Focus should move inside MANUAL_INPUT dialog on open'
  );

  await press('Escape', 'Escape', 27);
  await wait('!document.querySelector(\'[data-purpose="manual-input-modal-card"]\')');
  await wait('document.activeElement?.getAttribute("aria-label")?.startsWith("Inserisci Dado")');

  // 4. Open MANUAL_INPUT again and pick 3 to land on Australia DRS zone (cell 3)
  await evaluate('document.querySelector(\'button[aria-label^="Inserisci Dado"]\').click()');
  await wait('Boolean(document.querySelector(\'[data-purpose="manual-input-modal-card"]\'))');
  await clickButtonByText('^3$');
  await wait('Boolean(document.querySelector(\'[data-purpose="dice-modal-card"]\'))');

  // Verify Italian labels and initial focus on CONTINUE button
  const diceInfo = await evaluate(`(() => {
    const card = document.querySelector('[data-purpose="dice-modal-card"]');
    const dialog = card.closest('dialog');
    const continueBtn = card.querySelector('[data-purpose="continue-button"]');
    const pauseBtn = card.querySelector('[data-purpose="pause-timer-button"]');
    const countdown = card.querySelector('[data-purpose="timer-countdown"]');
    return {
      isModalDialog: Boolean(dialog && dialog.open && dialog.matches(':modal')),
      hasLabelledBy: Boolean(dialog?.getAttribute('aria-labelledby')),
      heading: card.querySelector('h2').textContent.trim(),
      continueText: continueBtn.textContent.trim(),
      pauseText: pauseBtn.textContent.trim(),
      countdownText: countdown.textContent.trim(),
      focusedContinue: document.activeElement === continueBtn,
      hint: card.textContent.includes('Premi Esc o Invio per chiudere')
    };
  })()`);
  assert.equal(diceInfo.isModalDialog, true);
  assert.equal(diceInfo.hasLabelledBy, true);
  assert.equal(diceInfo.heading, 'Hai tirato...');
  assert.equal(diceInfo.continueText, 'Continua');
  assert.equal(diceInfo.pauseText, 'Pausa');
  assert.match(diceInfo.countdownText, /^Chiusura in \ds$/);
  assert.equal(diceInfo.focusedContinue, true);
  assert.equal(diceInfo.hint, true);

  // 5. Pause timer on DICE modal and verify it does NOT auto-close after 2.4s
  await evaluate('document.querySelector(\'[data-purpose="pause-timer-button"]\').click()');
  await wait('document.querySelector(\'[data-purpose="pause-timer-button"]\').getAttribute("aria-pressed") === "true"');
  assert.equal(
    await evaluate('document.querySelector(\'[data-purpose="pause-timer-button"]\').textContent.trim()'),
    'Riprendi'
  );
  assert.equal(
    await evaluate('document.querySelector(\'[data-purpose="timer-countdown"]\').textContent.trim()'),
    'Chiusura in pausa'
  );

  // Verify Tab focus trapping stays inside dialog
  for (let i = 0; i < 4; i++) {
    await press('Tab', 'Tab', 9);
    assert.equal(
      await evaluate('document.querySelector(\'[data-purpose="dice-modal-card"]\').contains(document.activeElement)'),
      true,
      'Tab focus must remain trapped inside the modal dialog'
    );
  }

  await delay(2400);
  assert.equal(
    await evaluate('Boolean(document.querySelector(\'[data-purpose="dice-modal-card"]\'))'),
    true,
    'Paused DICE modal must not auto-close'
  );

  // Resume timer, then focus CONTINUE and dismiss via Enter key
  await evaluate('document.querySelector(\'[data-purpose="pause-timer-button"]\').click()');
  await wait('document.querySelector(\'[data-purpose="pause-timer-button"]\').getAttribute("aria-pressed") === "false"');
  await evaluate('document.querySelector(\'[data-purpose="continue-button"]\').focus()');
  await press('Enter', 'Enter', 13);
  await wait('!document.querySelector(\'[data-purpose="dice-modal-card"]\')');

  // 6. Wait for DRS ATTIVO! EVENT modal
  await wait('Boolean(document.querySelector(\'[data-purpose="event-modal-card"]\'))');
  const eventInfo = await evaluate(`(() => {
    const card = document.querySelector('[data-purpose="event-modal-card"]');
    const dialog = card.closest('dialog');
    const continueBtn = card.querySelector('[data-purpose="continue-button"]');
    const pauseBtn = card.querySelector('[data-purpose="pause-timer-button"]');
    const countdown = card.querySelector('[data-purpose="timer-countdown"]');
    return {
      isModalDialog: Boolean(dialog && dialog.open && dialog.matches(':modal')),
      hasLabelledBy: Boolean(dialog?.getAttribute('aria-labelledby')),
      hasDescribedBy: Boolean(dialog?.getAttribute('aria-describedby')),
      heading: card.querySelector('h2').textContent.trim(),
      continueText: continueBtn.textContent.trim(),
      pauseText: pauseBtn.textContent.trim(),
      countdownText: countdown.textContent.trim(),
      focusedContinue: document.activeElement === continueBtn,
      hint: card.textContent.includes('Premi Esc o Invio per chiudere')
    };
  })()`);
  assert.equal(eventInfo.isModalDialog, true);
  assert.equal(eventInfo.hasLabelledBy, true);
  assert.equal(eventInfo.hasDescribedBy, true);
  assert.equal(eventInfo.heading, 'DRS ATTIVO!');
  assert.equal(eventInfo.continueText, 'Continua');
  assert.equal(eventInfo.pauseText, 'Pausa');
  assert.match(eventInfo.countdownText, /^Chiusura in \d+s$/);
  assert.equal(eventInfo.focusedContinue, true);
  assert.equal(eventInfo.hint, true);

  if (captureScreenshots) {
    // Wait briefly so countdown displays ~8s like the mockup
    await delay(1200);
    const drsShot = await command('Page.captureScreenshot', { format: 'png' });
    await writeFile('/tmp/drs-modal-it.png', Buffer.from(drsShot.data, 'base64'));
  }

  // Dismiss EVENT modal with Escape
  await press('Escape', 'Escape', 27);
  await wait('!document.querySelector(\'[data-purpose="event-modal-card"]\')');

  // Verify Player 1 moved to position 5 (3 + 2 DRS boost) and turn switched to Player 2
  await wait('JSON.parse(localStorage.getItem("f1_paper_save_v3")).turn === 2');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("f1_paper_save_v3")).p1.position'), 5);

  // 7. Disable auto-close in SettingsModal and verify persistence across reload
  await clickButtonByText('^Gara$');
  await wait('Boolean(document.querySelector(\'[data-setting-auto-close="true"]\'))');
  await evaluate('document.querySelector(\'[data-setting-auto-close="true"]\').click()');
  await wait('document.querySelector(\'[data-setting-auto-close="true"]\').getAttribute("aria-checked") === "false"');
  await clickButtonByText('^Chiudi$');

  await evaluate('window.__navigationPending = true');
  await command('Page.reload', { ignoreCache: true });
  await wait('!window.__navigationPending && Boolean(window.__gameKit)');
  await wait('Boolean(document.querySelector(\'button[aria-label^="Inserisci Dado"]\'))');

  assert.equal(
    await evaluate('JSON.parse(localStorage.getItem("f1_paper_save_v3")).autoCloseModals'),
    false,
    'autoCloseModals=false should persist in SavedState across reload'
  );

  // 8. Roll 2 for Player 2 with autoCloseModals=false and verify DICE modal stays open without timer bar
  await evaluate('document.querySelector(\'button[aria-label^="Inserisci Dado"]\').click()');
  await wait('Boolean(document.querySelector(\'[data-purpose="manual-input-modal-card"]\'))');
  await clickButtonByText('^2$');
  await wait('Boolean(document.querySelector(\'[data-purpose="dice-modal-card"]\'))');
  assert.equal(
    await evaluate('Boolean(document.querySelector(\'[data-purpose="timer-control-bar"]\'))'),
    false,
    'Timer bar should be hidden when autoCloseModals is disabled'
  );
  await delay(2400);
  assert.equal(
    await evaluate('Boolean(document.querySelector(\'[data-purpose="dice-modal-card"]\'))'),
    true,
    'DICE modal must remain open when autoCloseModals is disabled'
  );

  // Dismiss DICE and subsequent DRS EVENT modal via Escape
  await press('Escape', 'Escape', 27);
  await wait('!document.querySelector(\'[data-purpose="dice-modal-card"]\')');
  await wait('Boolean(document.querySelector(\'[data-purpose="event-modal-card"]\'))');
  assert.equal(
    await evaluate('Boolean(document.querySelector(\'[data-purpose="timer-control-bar"]\'))'),
    false
  );
  await press('Escape', 'Escape', 27);
  await wait('!document.querySelector(\'[data-purpose="event-modal-card"]\')');

  assert.deepEqual(page.errors, [], 'Page must have zero runtime exceptions');
  console.log('PASS EventModal: keyboard dismissal, focus trap/restore, timer pause/resume, opt-out persistence, and Italian i18n');
} finally {
  await page.close();
}
