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

    copyError.hidden = copied;
    if (!copied) {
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

    clearTimeout(reset);
    const label = button.querySelector('span');
    label.textContent = 'Copied';
    button.classList.add('is-copied');
    button.setAttribute('aria-label', `Copied ${code}`);
    announcement.textContent = `${code} copied. Paste it in Roblox to redeem.`;
    reset = setTimeout(() => {
      label.textContent = 'Copy';
      button.classList.remove('is-copied');
      button.setAttribute('aria-label', `Copy ${code}`);
    }, 2300);
  });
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
    if (await copyText(siteUrl)) {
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
