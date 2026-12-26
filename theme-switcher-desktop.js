/* Radar Fundos — Etapa 2 / R1. Seletor e persistência exclusivamente desktop. */
(() => {
  'use strict';

  const root = document.documentElement;
  const KEY = 'radar-desktop-appearance-v1';
  const ATTR = 'data-desktop-theme';
  const DEFAULT = 'private-dark';
  const TOUCH_LANDSCAPE = '(pointer: coarse) and (orientation: landscape) and (max-width: 1024px) and (max-height: 600px)';
  const desktopMedia = matchMedia('(min-width: 821px) and (not (' + TOUCH_LANDSCAPE + '))');
  const switcherMedia = matchMedia('(min-width: 901px) and (not (' + TOUCH_LANDSCAPE + '))');
  const sideMedia = matchMedia('(min-width: 1180px)');

  // Adicionar futuros temas aqui, depois de validar seus tokens no CSS.
  const THEMES = Object.freeze([
    { id: DEFAULT, name: 'Private Ouro', group: 'dark', colors: ['#0A0E17', '#172033', '#E5A93C'] },
    { id: 'caixa-dark', name: 'CAIXA Noturno', group: 'dark', colors: ['#071030', '#003BFF', '#FF7A00'] },
    { id: 'caixa-light', name: 'CAIXA Digital Claro', group: 'light', colors: ['#FFFFFF', '#003BFF', '#FF7300'] }
  ]);
  const GROUPS = [{ id: 'dark', label: 'MODO ESCURO' }, { id: 'light', label: 'MODO CLARO' }];
  const valid = value => THEMES.some(theme => theme.id === value) ? value : DEFAULT;
  const buttonId = 'radarDesktopAppearanceButton';
  const popoverId = 'radarDesktopAppearancePopover';
  const palette = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.55 1.55 0 0 1 1.1-2.6h2A3 3 0 0 0 21 12a9 9 0 0 0-9-9Z"/><circle cx="7.5" cy="10" r=".7" fill="currentColor" stroke="none"/><circle cx="10.5" cy="6.8" r=".7" fill="currentColor" stroke="none"/><circle cx="15" cy="7.5" r=".7" fill="currentColor" stroke="none"/><circle cx="17.6" cy="10.6" r=".7" fill="currentColor" stroke="none"/></svg>';
  const check = '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 10 4 4 8-8"/></svg>';

  let preference = valid(root.getAttribute(ATTR));
  let previousDesktop;
  let previousTheme;
  let button = null, popover = null, mountObserver = null, sidebarObserver = null;
  let open = false;
  let sidebarCollapsed = false;

  function readPreference() {
    try { preference = valid(window.localStorage.getItem(KEY)); } catch (_) { /* A escolha continua válida nesta sessão. */ }
    return preference;
  }
  function writePreference(value) {
    preference = valid(value);
    try { window.localStorage.setItem(KEY, preference); } catch (_) { /* Sem persistência, sem quebrar a interface. */ }
  }
  function isDesktop() { return desktopMedia.matches; } // Mesma condição de __desktopD06Active().
  function canShow() {
    return switcherMedia.matches && root.hasAttribute('data-d06-desktop') &&
      !root.hasAttribute('data-mobile-foundation-v932860');
  }
  function activeTheme() { return valid(root.getAttribute(ATTR)); }

  function applyTheme() {
    const desktop = isDesktop();
    const next = desktop ? preference : DEFAULT;
    if (next === DEFAULT) {
      if (root.hasAttribute(ATTR)) root.removeAttribute(ATTR);
    } else if (root.getAttribute(ATTR) !== next) root.setAttribute(ATTR, next);
    updateItems();
    if (desktop !== previousDesktop || next !== previousTheme) {
      previousDesktop = desktop;
      previousTheme = next;
      window.dispatchEvent(new CustomEvent('radar:desktop-theme-change', {
        detail: { theme: next, isDesktop: desktop }
      }));
    }
  }

  function updateItems() {
    if (!popover) return;
    const current = activeTheme();
    for (const item of popover.querySelectorAll('[data-dsw-theme]')) {
      item.setAttribute('aria-pressed', String(item.dataset.dswTheme === current));
    }
  }
  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function buildPopover() {
    const dialog = make('div', 'dsw-popover');
    dialog.id = popoverId;
    dialog.hidden = true;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-labelledby', 'radarDesktopAppearanceTitle');
    dialog.setAttribute('aria-describedby', 'radarDesktopAppearanceSubtitle');
    const header = make('header', 'dsw-header');
    const copy = make('div', 'dsw-heading');
    const title = make('h2', 'dsw-title', 'Personalizar aparência');
    title.id = 'radarDesktopAppearanceTitle';
    const subtitle = make('p', 'dsw-subtitle', 'Escolha o tema do desktop');
    subtitle.id = 'radarDesktopAppearanceSubtitle';
    const closeButton = make('button', 'dsw-close', '×');
    closeButton.type = 'button'; closeButton.setAttribute('aria-label', 'Fechar aparência');
    closeButton.addEventListener('click', () => closePopover(true));
    copy.append(title, subtitle); header.append(copy, closeButton); dialog.append(header);
    for (const group of GROUPS) {
      const section = make('section', 'dsw-group');
      const heading = make('h3', 'dsw-group-title', group.label);
      heading.id = 'radarDesktopAppearanceGroup-' + group.id;
      section.setAttribute('aria-labelledby', heading.id);
      section.append(heading);
      for (const theme of THEMES.filter(entry => entry.group === group.id)) {
        const item = make('button', 'dsw-option');
        item.type = 'button';
        item.dataset.dswTheme = theme.id;
        item.setAttribute('aria-pressed', 'false');
        const swatches = make('span', 'dsw-swatches');
        swatches.setAttribute('aria-hidden', 'true');
        for (const color of theme.colors) {
          const swatch = make('span', 'dsw-swatch');
          swatch.style.setProperty('--dsw-swatch', color);
          swatches.append(swatch);
        }
        const name = make('span', 'dsw-name', theme.name);
        const badge = make('span', 'dsw-current');
        badge.setAttribute('aria-hidden', 'true');
        badge.innerHTML = check + '<span>Atual</span>';
        item.append(swatches, name, badge);
        item.addEventListener('click', () => {
          if (!canShow()) return;
          writePreference(theme.id);
          applyTheme(); // Mantém o popover aberto para conferir a mudança ao vivo.
        });
        section.append(item);
      }
      dialog.append(section);
    }
    return dialog;
  }

  function positionPopover() {
    if (!button || !popover) return;
    const anchor = button.getBoundingClientRect();
    const nav = document.getElementById('desktopAnchorNavV131').getBoundingClientRect();
    const margin = 12, gap = 10;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    popover.style.maxHeight = '';
    popover.style.left = '0px'; popover.style.top = '0px';
    const size = popover.getBoundingClientRect();
    let left, top;
    if (sideMedia.matches) {
      left = nav.right + gap;
      top = anchor.bottom - size.height;
    } else {
      left = anchor.right - size.width;
      top = Math.max(anchor.bottom, nav.bottom) + gap;
      // Mantém a abertura abaixo do botão mesmo em uma janela baixa.
      popover.style.maxHeight = Math.max(0, vh - top - margin) + 'px';
    }
    left = Math.max(margin, Math.min(left, vw - size.width - margin));
    top = Math.max(margin, sideMedia.matches ? Math.min(top, vh - size.height - margin) : top);
    popover.style.left = Math.round(left) + 'px';
    popover.style.top = Math.round(top) + 'px';
  }

  function openPopover() {
    if (!canShow() || !button || !popover || open) return;
    open = true;
    button.setAttribute('aria-expanded', 'true');
    popover.hidden = false;
    positionPopover();
    updateItems();
    (popover.querySelector('[aria-pressed="true"]') || popover.querySelector('.dsw-close')).focus({ preventScroll: true });
    sidebarCollapsed = root.classList.contains('v932838-sidebar-collapsed');
    // A mudança da classe por outros controles também fecha o popover.
    sidebarObserver = new MutationObserver(() => {
      if (root.classList.contains('v932838-sidebar-collapsed') !== sidebarCollapsed) closePopover(false);
    });
    sidebarObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
  }
  function closePopover(returnFocus = false) {
    if (!open) return;
    open = false;
    sidebarObserver?.disconnect(); sidebarObserver = null;
    if (popover) popover.hidden = true;
    if (button) {
      button.setAttribute('aria-expanded', 'false');
      if (returnFocus && canShow()) button.focus({ preventScroll: true });
    }
  }

  function mount() {
    if (!canShow()) return false;
    const about = document.getElementById('d05AboutLink');
    const nav = document.getElementById('desktopAnchorNavV131');
    if (!about?.parentElement || !nav?.contains(about) || !document.body) return false;
    if (!button && (document.getElementById(buttonId) || document.getElementById(popoverId))) return true;
    if (!button) {
      button = make('button', 'dsw-trigger');
      button.id = buttonId;
      button.type = 'button'; button.title = 'Aparência';
      button.setAttribute('aria-label', 'Aparência');
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', popoverId);
      button.innerHTML = palette + '<span class="dsw-trigger-label">Aparência</span>';
      button.addEventListener('click', () => open ? closePopover(false) : openPopover());
      popover = buildPopover();
      document.body.append(popover);
    }
    // Inserção idempotente: mesmo pai do Sobre, imediatamente antes dele.
    if (button.nextElementSibling !== about) about.before(button);
    updateItems();
    return true;
  }
  function stopMountObserver() { mountObserver?.disconnect(); mountObserver = null; }
  function ensureMount() {
    if (!switcherMedia.matches) return;
    if (mount()) { stopMountObserver(); return; }
    if (mountObserver) return;
    mountObserver = new MutationObserver(() => {
      if (!switcherMedia.matches || mount()) stopMountObserver();
    });
    // Aguarda D05/D06 e a eventual retirada do marcador mobile legado.
    mountObserver.observe(root, { attributes: true, attributeFilter: ['data-d06-desktop', 'data-mobile-foundation-v932860'] });
    const nav = document.getElementById('desktopAnchorNavV131');
    mountObserver.observe(nav || document.body || root, { childList: true, subtree: true });
  }
  function unmount() {
    closePopover(false); stopMountObserver();
    button?.remove(); popover?.remove(); button = popover = null;
  }

  function syncViewport() {
    closePopover(false);
    readPreference();
    applyTheme();
    if (switcherMedia.matches) ensureMount(); else unmount();
  }

  // Somente nossos controles; nunca intercepta eventos normais do mobile.
  document.addEventListener('pointerdown', event => {
    if (open && !button?.contains(event.target) && !popover?.contains(event.target)) closePopover(false);
  }, true);
  document.addEventListener('click', event => {
    if (open && event.target.closest?.('#sidebarToggleV932838')) closePopover(false);
  }, true);
  document.addEventListener('keydown', event => {
    if (open && event.key === 'Escape') {
      event.preventDefault(); event.stopPropagation(); closePopover(true);
    }
  }, true);
  window.addEventListener('resize', () => closePopover(false), { passive: true });
  desktopMedia.addEventListener('change', syncViewport);
  switcherMedia.addEventListener('change', syncViewport);
  // Sincroniza mudanças da preferência em outra aba, sem tocar nas chaves mobile.
  window.addEventListener('storage', event => {
    if (event.key !== KEY && event.key !== null) return;
    readPreference(); applyTheme();
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncViewport, { once: true });
  } else syncViewport();
})();
