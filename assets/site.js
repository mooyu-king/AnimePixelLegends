'use strict';

const siteUrl = 'https://animepixellegends.codes/';
const siteHost = new URL(siteUrl).hostname;

const updatesBar = document.querySelector('[data-updates]');
if (updatesBar) {
  const toggle = updatesBar.querySelector('[data-updates-toggle]');
  const viewport = updatesBar.querySelector('.updates-window');
  const track = updatesBar.querySelector('.updates-track');

  toggle.addEventListener('click', () => {
    const paused = updatesBar.toggleAttribute('data-updates-paused');
    const label = paused ? 'Resume code updates' : 'Pause code updates';
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  });

  function resetFocusOffset() {
    viewport.scrollLeft = 0;
    track.style.left = '';
  }

  viewport.addEventListener('focusin', ({ target }) => {
    if (!target.matches('a:focus-visible')) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== target) return;
      resetFocusOffset();
      const windowBounds = viewport.getBoundingClientRect();
      const linkBounds = target.getBoundingClientRect();
      const lastLeft = Math.max(windowBounds.left, windowBounds.right - linkBounds.width);
      const visibleLeft = Math.min(Math.max(linkBounds.left, windowBounds.left), lastLeft);
      track.style.left = `${visibleLeft - linkBounds.left}px`;
    });
  });

  viewport.addEventListener('focusout', ({ relatedTarget }) => {
    if (!viewport.contains(relatedTarget)) resetFocusOffset();
  });

  toggle.hidden = false;
  updatesBar.setAttribute('data-updates-ready', '');
}

function track(event, props) {
  if (location.hostname !== siteHost) return;
  try {
    window.plausible?.(event, props ? { props } : undefined);
  } catch {
    // Analytics is independent of clipboard and installation actions.
  }
}

async function copyText(text) {
  // Invoke within the click handler so browsers requiring a user gesture can copy.
  if (!navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const announcement = document.querySelector('#copy-announcement');
const copyError = document.querySelector('#copy-error');
let latestAttempt = 0;

for (const button of document.querySelectorAll('[data-copy]')) {
  let reset;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const attempt = ++latestAttempt;
    const code = button.dataset.copy;
    const copied = await copyText(code);
    track('Code Copy', { result: copied ? 'copied' : 'manual' });
    if (attempt !== latestAttempt) return;

    clearTimeout(reset);
    const label = button.querySelector('span');
    function restoreCopy() {
      label.textContent = 'Copy';
      button.classList.remove('is-copied');
      button.setAttribute('aria-label', `Copy ${code}`);
    }
    copyError.hidden = copied;
    if (!copied) {
      restoreCopy();
      const row = button.closest('.code-row');
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(row.querySelector('code'));
        selection.removeAllRanges();
        selection.addRange(range);
      }
      copyError.textContent = `Browser copy is unavailable. Select and copy ${code} manually.`;
      row.append(copyError);
      announcement.textContent = copyError.textContent;
      return;
    }

    label.textContent = 'Copied';
    button.classList.add('is-copied');
    button.setAttribute('aria-label', `Copied ${code}`);
    announcement.textContent = `${code} copied. Paste it in Roblox to redeem.`;
    reset = setTimeout(restoreCopy, 2300);
  });
}

const veloPanel = document.querySelector('[data-velo-claims]');
if (veloPanel) {
  const key = `claimed:${veloPanel.dataset.veloClaims}`;
  const boxes = [...veloPanel.querySelectorAll('input[data-coins]')];
  const result = veloPanel.querySelector('output');
  const note = veloPanel.querySelector('[data-storage-note]');
  // A changed payout or a new listing for the same spelling needs a fresh claim.
  const version = box => `${box.dataset.listed}/${box.dataset.coins}`;
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    // Storage can be blocked or contain an unreadable value. Start with no claims.
  }
  function updateClaims() {
    const selected = boxes.filter(box => box.checked);
    if (result) {
      const sum = selected.reduce((total, box) => total + Number(box.dataset.coins), 0);
      result.textContent = `${sum.toLocaleString('en-US')} Coins`;
    }
    try {
      if (selected.length) {
        localStorage.setItem(key, JSON.stringify(Object.fromEntries(selected.map(box => [box.value, version(box)]))));
      } else {
        localStorage.removeItem(key);
      }
      if (note) note.textContent = 'Checkmarks stay in this browser.';
    } catch {
      if (note) note.textContent = 'Storage unavailable. Changes last until you leave.';
    }
  }
  for (const box of boxes) {
    box.checked = saved[box.value] === version(box);
    box.closest('label').hidden = false;
    box.addEventListener('change', updateClaims);
  }
  if (result) {
    veloPanel.querySelector('[data-clear-claims]').addEventListener('click', () => {
      for (const box of boxes) box.checked = false;
      updateClaims();
    });
    veloPanel.querySelector('.velo-total').hidden = false;
  }
  updateClaims();
}

const cashPanel = document.querySelector('[data-thrift-cash]');
if (cashPanel) {
  const fields = [...cashPanel.querySelectorAll('input')];
  const result = cashPanel.querySelector('output');
  const format = new Intl.NumberFormat('en-US');
  const choice = cashPanel.querySelector('select');
  function updateCash() {
    const values = fields.map((field) => {
      const text = field.value.trim();
      const valid = !text || /^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})$/.test(text);
      field.setAttribute('aria-invalid', String(!valid));
      return valid ? Number(text.replaceAll(',', '')) : NaN;
    });
    const [before, price] = values;
    const balance = before + Number(choice.value) - price;
    result.textContent = values.some(Number.isNaN) ? 'Use whole numbers from 0 to 999,999,999.'
      : balance < 0 ? `Short by ${format.format(-balance)} Cash` : `${format.format(balance)} Cash left`;
  }
  cashPanel.addEventListener('input', updateCash);
  cashPanel.querySelector('button').addEventListener('click', () => {
    for (const field of fields) field.value = '';
    choice.value = cashPanel.dataset.thriftCash;
    updateCash();
    fields[0].focus();
  });
  updateCash();
  cashPanel.hidden = false;
}

for (const link of document.querySelectorAll('[data-open-game]')) {
  link.addEventListener('click', () => track('Open Roblox'));
}

for (const spoiler of document.querySelectorAll('[data-area-clue]')) {
  spoiler.addEventListener('toggle', () => {
    if (spoiler.open) track('Area 51 Clue Open', { clue: spoiler.dataset.areaClue });
  });
}

const installTrigger = document.querySelector('[data-install]');
const dialog = document.querySelector('#install-dialog');
const installHelp = document.querySelector('#install-help');
const installNative = document.querySelector('[data-install-native]');
const siteCopy = document.querySelector('[data-copy-site]');
const installFallback = document.querySelector('.install-fallback');
const dialogFeedback = document.querySelector('.dialog-feedback');
let installPrompt;

function installed() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function updateInstallHelp() {
  installNative.hidden = installed() || !installPrompt;
  if (installed()) {
    installHelp.textContent = 'You are using the installed guide. You can copy the link to return in another browser.';
  } else if (installPrompt) {
    installHelp.textContent = 'Add the guide to your device for quick access to the latest code list.';
  } else if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    installHelp.textContent = 'In Safari, open Share and choose Add to Home Screen. You can also copy the site link to save it.';
  } else {
    installHelp.textContent = 'Open your browser menu and look for Install or Add to Home Screen. You can also bookmark the page.';
  }
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  if (dialog?.open) updateInstallHelp();
  track('PWA Install Available');
});

window.addEventListener('appinstalled', () => {
  installPrompt = undefined;
  if (dialog?.open) updateInstallHelp();
  track('PWA Installed');
});

if (dialog && typeof dialog.showModal === 'function') {
  installTrigger.hidden = false;
  installTrigger.addEventListener('click', () => {
    track('PWA Install Click');
    if (!installPrompt || installed()) track('PWA Install Help');
    updateInstallHelp();
    dialogFeedback.textContent = '';
    installFallback.hidden = true;
    if (!dialog.open) dialog.showModal();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  installNative.addEventListener('click', async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = undefined;
    installNative.hidden = true;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      track('PWA Install Result', { outcome: choice.outcome });
      dialogFeedback.textContent = choice.outcome === 'accepted' ? 'Installation accepted.' : 'You can install the guide later.';
    } catch {
      track('PWA Install Result', { outcome: 'unavailable' });
      dialogFeedback.textContent = 'Use the browser menu to install or bookmark this guide.';
    }
    updateInstallHelp();
  });
  siteCopy.addEventListener('click', async () => {
    if (await copyText(installFallback.querySelector('input').value)) {
      installFallback.hidden = true;
      dialogFeedback.textContent = 'Site link copied.';
      track('PWA Link Copied');
    } else {
      installFallback.hidden = false;
      const input = installFallback.querySelector('input');
      input.focus();
      input.select();
      dialogFeedback.textContent = 'Copy the selected link manually.';
    }
  });
}

if (window.isSecureContext && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => track('PWA Service Worker Error'));
}

window.addEventListener('load', () => {
  if (!installed()) return;
  track('PWA Page View');
  try {
    if (sessionStorage.getItem('pwa-session')) return;
    sessionStorage.setItem('pwa-session', '1');
    track('PWA Session');
  } catch {
    // Session storage can be disabled independently of installation.
  }
});
