import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { openBrowser, delay } from './game-kit-cdp.js';

const root = resolve(import.meta.dirname, '..');

// WCAG 2.x color math helpers
function parseRgba(cssColor) {
  if (!cssColor || cssColor === 'transparent' || cssColor === 'none') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const match = cssColor.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
  if (!match) {
    throw new Error(`Unable to parse CSS color: ${cssColor}`);
  }
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] === undefined ? 1 : Number(match[4]),
  };
}

function compositeOver(fg, bg) {
  const alpha = Math.max(0, Math.min(1, fg.a));
  return {
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 1,
  };
}

function relativeLuminance({ r, g, b }) {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(c1, c2) {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function rectsOverlap(a, b) {
  return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
}

async function runCheck() {
  const page = await openBrowser(join(root, 'dist'), {
    entry: '/index.html',
    artifactsPath: join(root, 'artifacts', 'a11y'),
    blockRemoteAI: true,
  });

  const { evaluate, command } = page;
  const wait = async (expr) => {
    for (let i = 0; i < 300; i++) {
      if (await evaluate(expr)) return;
      await delay(25);
    }
    throw new Error(`Timed out waiting for: ${expr}`);
  };

  const setViewport = async (width, height, mobile = false) => {
    await command('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
    });
    await delay(80);
  };

  const pressKey = async (key, code, vk) => {
    await command('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk });
    await command('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
    await delay(40);
  };

  const tabToSelector = async (selector, maxTabs = 40) => {
    for (let i = 0; i < maxTabs; i++) {
      const matched = await evaluate(`Boolean(document.activeElement && document.activeElement.matches(${JSON.stringify(selector)}))`);
      if (matched) return true;
      await pressKey('Tab', 'Tab', 9);
    }
    return false;
  };

  const inspectActiveFocus = async () =>
    evaluate(`(() => {
      const el = document.activeElement;
      if (!el) return null;
      const cs = getComputedStyle(el);
      const inner = getComputedStyle(document.body).getPropertyValue('--a11y-focus-inner').trim() || '#ffffff';
      return {
        tag: el.tagName,
        id: el.id || null,
        role: el.getAttribute('role') || null,
        ariaLabel: el.getAttribute('aria-label') || null,
        outlineStyle: cs.outlineStyle,
        outlineWidth: parseFloat(cs.outlineWidth) || 0,
        outlineColor: cs.outlineColor,
        boxShadow: cs.boxShadow,
        focusInnerHex: inner,
        matchesFocusVisible: el.matches(':focus-visible')
      };
    })()`);

  const hexToRgba = (hex) => {
    const clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
      return {
        r: parseInt(clean[0] + clean[0], 16),
        g: parseInt(clean[1] + clean[1], 16),
        b: parseInt(clean[2] + clean[2], 16),
        a: 1,
      };
    }
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
      a: 1,
    };
  };

  const assertFocusVisible = (info, label) => {
    assert.ok(info, `${label}: expected active element`);
    assert.equal(info.matchesFocusVisible, true, `${label}: expected :focus-visible to match`);
    assert.notEqual(info.outlineStyle, 'none', `${label}: outlineStyle must not be none`);
    assert.ok(info.outlineWidth >= 2, `${label}: outlineWidth (${info.outlineWidth}px) must be >= 2px`);
    const outlineRgba = parseRgba(info.outlineColor);
    assert.ok(outlineRgba.a > 0, `${label}: outlineColor must be visible (${info.outlineColor})`);
    const innerRgba = info.focusInnerHex.startsWith('#') ? hexToRgba(info.focusInnerHex) : parseRgba(info.focusInnerHex);
    const ratio = contrastRatio(outlineRgba, innerRgba);
    assert.ok(ratio >= 3.0, `${label}: focus indicator contrast ${ratio.toFixed(2)}:1 must be >= 3.0:1`);
    return Number(ratio.toFixed(2));
  };

  const report = { timestamp: new Date().toISOString(), status: 'PASS', themes: {} };

  try {
    await command('Page.bringToFront');
    await wait('Boolean(window.__gameKit) && Boolean(document.querySelector("[data-kit-settings]"))');
    await setViewport(1280, 800, false);

    // Start a 1 vs 1 local race so PlayerCard and TrackMap are rendered
    await evaluate('window.__gameKit.settings.update({ language: "en", theme: "light", contrast: "normal", muted: true })');
    await wait('document.documentElement.lang === "en" && !document.documentElement.classList.contains("dark")');
    await evaluate(`(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => /1 VS 1 LOCAL/i.test(b.textContent || ''));
      if (!btn) throw new Error('Start 1 VS 1 LOCAL button not found');
      btn.click();
    })()`);
    await wait('Boolean(document.querySelector("[data-track-cell=drs]")) && Boolean(document.querySelector("[data-track-cell=standard]"))');

    for (const theme of ['light', 'dark']) {
      await evaluate(`window.__gameKit.settings.update({ language: "en", theme: ${JSON.stringify(theme)}, contrast: "normal", muted: true })`);
      await wait(theme === 'dark'
        ? 'document.documentElement.classList.contains("dark")'
        : '!document.documentElement.classList.contains("dark")');
      await delay(100);

      const themeReport = { targetSize: {}, focusVisible: {}, nonTextContrast: {} };

      // 1. WCAG 2.5.8 Target Size (Desktop 1280x800 and Mobile 375x667)
      for (const vp of [
        { name: 'desktop', width: 1280, height: 800, mobile: false },
        { name: 'mobile', width: 375, height: 667, mobile: true },
      ]) {
        await setViewport(vp.width, vp.height, vp.mobile);

        // Enter PlayerCard edit mode
        await evaluate(`(() => {
          const editBtn = document.querySelector('button[aria-label^="Edit "]');
          if (editBtn) editBtn.click();
        })()`);
        await wait('Boolean(document.querySelector("input[type=text]")) && Boolean(document.querySelector("button[aria-label^=\\"Save \\"]"))');

        const cardMetrics = await evaluate(`(() => {
          const input = document.querySelector('input[type="text"]');
          const save = document.querySelector('button[aria-label^="Save "]');
          const ir = input.getBoundingClientRect();
          const sr = save.getBoundingClientRect();
          return {
            input: { width: ir.width, height: ir.height, left: ir.left, right: ir.right, top: ir.top, bottom: ir.bottom, ariaLabel: input.getAttribute('aria-label') },
            save: { width: sr.width, height: sr.height, left: sr.left, right: sr.right, top: sr.top, bottom: sr.bottom, ariaLabel: save.getAttribute('aria-label') }
          };
        })()`);

        assert.ok(cardMetrics.input.width >= 24 && cardMetrics.input.height >= 24,
          `${theme}/${vp.name} PlayerCard input ${cardMetrics.input.width}x${cardMetrics.input.height} < 24x24`);
        assert.ok(cardMetrics.save.width >= 24 && cardMetrics.save.height >= 24,
          `${theme}/${vp.name} PlayerCard save button ${cardMetrics.save.width}x${cardMetrics.save.height} < 24x24`);
        assert.ok(cardMetrics.save.ariaLabel && cardMetrics.save.ariaLabel.trim().length > 0,
          `${theme}/${vp.name} PlayerCard save button missing aria-label`);
        assert.equal(rectsOverlap(cardMetrics.input, cardMetrics.save), false,
          `${theme}/${vp.name} PlayerCard input and save button overlap`);

        // On desktop, also check keyboard focus on PlayerCard input and save button
        if (vp.name === 'desktop') {
          const inputFocus = await inspectActiveFocus();
          themeReport.focusVisible.playerNameInput = assertFocusVisible(inputFocus, `${theme} PlayerCard input`);

          await pressKey('Tab', 'Tab', 9);
          const saveFocus = await inspectActiveFocus();
          assert.ok(saveFocus?.ariaLabel?.startsWith('Save '), `${theme} Tab from input should focus Save button`);
          themeReport.focusVisible.playerSaveButton = assertFocusVisible(saveFocus, `${theme} PlayerCard save button`);
        }

        // Exit PlayerCard edit mode
        await evaluate(`document.querySelector('button[aria-label^="Save "]').click()`);
        await wait('!document.querySelector("input[type=text]")');

        themeReport.targetSize[vp.name] = {
          playerInput: { width: Number(cardMetrics.input.width.toFixed(1)), height: Number(cardMetrics.input.height.toFixed(1)) },
          playerSave: { width: Number(cardMetrics.save.width.toFixed(1)), height: Number(cardMetrics.save.height.toFixed(1)) },
        };
      }

      // 2. SettingsModal: Target Size, Focus Visible, and Switch Contrast
      await setViewport(1280, 800, false);
      await evaluate(`(() => {
        const btn = [...document.querySelectorAll('header button')].find((b) => /Race|Gara/i.test(b.textContent || ''));
        if (!btn) throw new Error('Race settings button not found');
        btn.click();
      })()`);
      await wait('Boolean(document.querySelector("#manual-dice-switch")) && Boolean(document.querySelector("#settings-circuit-select"))');

      const modalControls = await evaluate(`(() => {
        const dialog = document.querySelector('[role="dialog"][aria-labelledby="settings-modal-title"]');
        return [...dialog.querySelectorAll('button, select')].map((el) => {
          const r = el.getBoundingClientRect();
          return {
            tag: el.tagName,
            id: el.id || null,
            role: el.getAttribute('role') || null,
            width: r.width,
            height: r.height,
          };
        });
      })()`);
      for (const ctrl of modalControls) {
        assert.ok(ctrl.width >= 24 && ctrl.height >= 24,
          `${theme} SettingsModal control ${ctrl.tag}#${ctrl.id || ''} too small: ${ctrl.width}x${ctrl.height}`);
      }

      // Keyboard Tab to manual-dice switch and circuit select
      await evaluate('document.querySelector("[role=dialog][aria-labelledby=settings-modal-title] button").focus()');
      const focusedSwitch = await tabToSelector('#manual-dice-switch', 15);
      assert.equal(focusedSwitch, true, `${theme} should reach #manual-dice-switch via Tab`);
      themeReport.focusVisible.manualDiceSwitch = assertFocusVisible(await inspectActiveFocus(), `${theme} manual-dice switch`);

      const focusedSelect = await tabToSelector('#settings-circuit-select', 10);
      assert.equal(focusedSelect, true, `${theme} should reach #settings-circuit-select via Tab`);
      themeReport.focusVisible.circuitSelect = assertFocusVisible(await inspectActiveFocus(), `${theme} circuit select`);

      // Inspect Manual-Dice Switch Contrast in OFF and ON states
      const readSwitchColors = () =>
        evaluate(`(() => {
          const btn = document.querySelector('#manual-dice-switch');
          const track = btn.querySelector('[data-a11y-switch-track]');
          const thumb = btn.querySelector('[data-a11y-switch-thumb]');
          const btnStyle = getComputedStyle(btn);
          const trackStyle = getComputedStyle(track);
          const thumbStyle = getComputedStyle(thumb);
          return {
            role: btn.getAttribute('role'),
            ariaChecked: btn.getAttribute('aria-checked'),
            btnBg: btnStyle.backgroundColor,
            trackBg: trackStyle.backgroundColor,
            trackBorder: trackStyle.borderTopColor,
            thumbBg: thumbStyle.backgroundColor,
          };
        })()`);

      // Ensure OFF state first
      let sw = await readSwitchColors();
      assert.equal(sw.role, 'switch', `${theme} manual-dice control must have role="switch"`);
      if (sw.ariaChecked === 'true') {
        await evaluate('document.querySelector("#manual-dice-switch").click()');
        await wait('document.querySelector("#manual-dice-switch").getAttribute("aria-checked") === "false"');
        sw = await readSwitchColors();
      }

      const offBtnBg = parseRgba(sw.btnBg);
      const offTrackBg = parseRgba(sw.trackBg);
      const offTrackBorder = parseRgba(sw.trackBorder);
      const offThumbBg = parseRgba(sw.thumbBg);
      const offTrackVsBtn = contrastRatio(offTrackBg, offBtnBg);
      const offBorderVsBtn = contrastRatio(offTrackBorder, offBtnBg);
      const offThumbVsTrack = contrastRatio(offThumbBg, offTrackBg);

      if (theme === 'light') {
        assert.ok(offTrackVsBtn >= 3.0, `${theme} OFF track vs button bg ${offTrackVsBtn.toFixed(2)}:1 < 3.0:1`);
      } else {
        assert.ok(Math.max(offTrackVsBtn, offBorderVsBtn) >= 3.0,
          `${theme} OFF track/border vs button bg ${Math.max(offTrackVsBtn, offBorderVsBtn).toFixed(2)}:1 < 3.0:1`);
      }
      assert.ok(offThumbVsTrack >= 3.0, `${theme} OFF thumb vs track ${offThumbVsTrack.toFixed(2)}:1 < 3.0:1`);

      // Toggle to ON state and wait for color transition to settle
      await evaluate('document.querySelector("#manual-dice-switch").click()');
      await wait('document.querySelector("#manual-dice-switch").getAttribute("aria-checked") === "true"');
      await delay(250);
      sw = await readSwitchColors();

      const onBtnBg = parseRgba(sw.btnBg);
      const onTrackBg = parseRgba(sw.trackBg);
      const onTrackBorder = parseRgba(sw.trackBorder);
      const onThumbBg = parseRgba(sw.thumbBg);
      const onTrackVsBtn = contrastRatio(onTrackBg, onBtnBg);
      const onBorderVsBtn = contrastRatio(onTrackBorder, onBtnBg);
      const onThumbVsTrack = contrastRatio(onThumbBg, onTrackBg);

      assert.ok(Math.max(onTrackVsBtn, onBorderVsBtn) >= 3.0,
        `${theme} ON track/border vs button bg ${Math.max(onTrackVsBtn, onBorderVsBtn).toFixed(2)}:1 < 3.0:1`);
      assert.ok(onThumbVsTrack >= 3.0, `${theme} ON thumb vs track ${onThumbVsTrack.toFixed(2)}:1 < 3.0:1`);

      // Reset switch back to OFF and close modal
      await evaluate('document.querySelector("#manual-dice-switch").click()');
      await wait('document.querySelector("#manual-dice-switch").getAttribute("aria-checked") === "false"');
      await evaluate('document.querySelector("[role=dialog][aria-labelledby=settings-modal-title] button[aria-label=Close]").click()');
      await wait('!document.querySelector("[role=dialog][aria-labelledby=settings-modal-title]")');

      // 3. TrackMap Non-text Contrast (DRS badge and standard cell numbers)
      const trackMetrics = await evaluate(`(() => {
        const drs = document.querySelector('[data-track-cell="drs"]');
        const drsCircle = drs.querySelector('circle');
        const drsIcon = drs.querySelector('svg');
        const std = document.querySelector('[data-track-cell="standard"]');
        const stdCircle = std.querySelector('circle');
        const stdText = std.querySelector('text');
        const asphaltPath = [...document.querySelectorAll('svg path[stroke]')].find((p) => {
          const s = p.getAttribute('stroke');
          return s === '#1e1e26' || s === '#475569';
        });
        return {
          asphalt: asphaltPath ? asphaltPath.getAttribute('stroke') : '#475569',
          drsFill: getComputedStyle(drsCircle).fill,
          drsIconColor: getComputedStyle(drsIcon).color,
          stdCircleFill: getComputedStyle(stdCircle).fill,
          stdCircleOpacity: parseFloat(getComputedStyle(stdCircle).opacity),
          stdTextFill: getComputedStyle(stdText).fill,
          stdTextOpacity: parseFloat(getComputedStyle(stdText).opacity),
        };
      })()`);

      const asphaltRgba = hexToRgba(trackMetrics.asphalt);
      const drsBg = parseRgba(trackMetrics.drsFill);
      const drsFg = parseRgba(trackMetrics.drsIconColor);
      const drsRatio = contrastRatio(drsFg, drsBg);
      assert.ok(drsRatio >= 3.0, `${theme} TrackMap DRS icon contrast ${drsRatio.toFixed(2)}:1 < 3.0:1`);

      const stdCircleRaw = parseRgba(trackMetrics.stdCircleFill);
      const stdCircleEffective = compositeOver({ ...stdCircleRaw, a: trackMetrics.stdCircleOpacity }, asphaltRgba);
      const stdTextRaw = parseRgba(trackMetrics.stdTextFill);
      const stdTextEffective = compositeOver({ ...stdTextRaw, a: trackMetrics.stdTextOpacity }, stdCircleEffective);
      const stdCellRatio = contrastRatio(stdTextEffective, stdCircleEffective);
      assert.ok(stdCellRatio >= 3.0, `${theme} TrackMap cell number contrast ${stdCellRatio.toFixed(2)}:1 < 3.0:1`);

      themeReport.nonTextContrast = {
        switchOffTrackVsBtn: Number(offTrackVsBtn.toFixed(2)),
        switchOffBorderVsBtn: Number(offBorderVsBtn.toFixed(2)),
        switchOffThumbVsTrack: Number(offThumbVsTrack.toFixed(2)),
        switchOnTrackVsBtn: Number(onTrackVsBtn.toFixed(2)),
        switchOnBorderVsBtn: Number(onBorderVsBtn.toFixed(2)),
        switchOnThumbVsTrack: Number(onThumbVsTrack.toFixed(2)),
        trackDrsIconVsBadge: Number(drsRatio.toFixed(2)),
        trackCellNumberVsCircle: Number(stdCellRatio.toFixed(2)),
      };

      report.themes[theme] = themeReport;
    }

    assert.deepEqual(page.errors, [], `Runtime page errors: ${page.errors.join('; ')}`);
    await writeFile(join(page.artifacts, 'controls-a11y-report.json'), JSON.stringify(report, null, 2), 'utf8');
    console.log('PASS WCAG 2.2 controls check (2.5.8, 2.4.7, 1.4.11) in light & dark themes');
    console.log(JSON.stringify(report.themes, null, 2));
  } finally {
    await page.close();
  }
}

runCheck().catch((error) => {
  console.error('FAIL WCAG 2.2 controls check:', error);
  process.exitCode = 1;
});
