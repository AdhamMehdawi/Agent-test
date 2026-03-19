// ============================================================
// Module 4: Instant Prototyping Engine
// Screen stitching, auto-navigation, device preview
// ============================================================

import { PrototypeLink, Screen } from '@/types';
import { v4 as uuid } from 'uuid';

export interface PrototypeState {
  screens: Screen[];
  links: PrototypeLink[];
  currentScreenId: string;
  history: string[];
  historyIndex: number;
}

export function createPrototype(
  screens: Screen[],
  links: PrototypeLink[],
  startScreenId?: string
): PrototypeState {
  if (screens.length === 0) throw new Error('No screens to prototype');

  return {
    screens,
    links,
    currentScreenId: startScreenId || screens[0].id,
    history: [startScreenId || screens[0].id],
    historyIndex: 0,
  };
}

export function navigatePrototype(
  state: PrototypeState,
  targetScreenId: string
): PrototypeState {
  const newHistory = state.history.slice(0, state.historyIndex + 1);
  newHistory.push(targetScreenId);

  return {
    ...state,
    currentScreenId: targetScreenId,
    history: newHistory,
    historyIndex: newHistory.length - 1,
  };
}

export function goBack(state: PrototypeState): PrototypeState {
  if (state.historyIndex <= 0) return state;
  const newIndex = state.historyIndex - 1;
  return {
    ...state,
    currentScreenId: state.history[newIndex],
    historyIndex: newIndex,
  };
}

export function goForward(state: PrototypeState): PrototypeState {
  if (state.historyIndex >= state.history.length - 1) return state;
  const newIndex = state.historyIndex + 1;
  return {
    ...state,
    currentScreenId: state.history[newIndex],
    historyIndex: newIndex,
  };
}

export function findLinkForElement(
  links: PrototypeLink[],
  sourceScreenId: string,
  clickedSelector: string
): PrototypeLink | null {
  return links.find(
    l => l.sourceScreenId === sourceScreenId && l.triggerSelector === clickedSelector
  ) || null;
}

export function createLink(
  projectId: string,
  sourceScreenId: string,
  targetScreenId: string,
  triggerSelector: string,
  transition: 'slide' | 'fade' | 'none' = 'slide'
): PrototypeLink {
  return {
    id: uuid(),
    projectId,
    sourceScreenId,
    targetScreenId,
    triggerSelector,
    transitionType: transition,
  };
}

// Inject prototype navigation script into HTML for iframe preview
export function injectPrototypeScript(
  html: string,
  links: PrototypeLink[],
  screenId: string
): string {
  const screenLinks = links.filter(l => l.sourceScreenId === screenId);

  const script = `
<script>
(function() {
  const links = ${JSON.stringify(screenLinks)};

  // Handle data-link attributes
  document.querySelectorAll('[data-link]').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', function(e) {
      e.preventDefault();
      const linkName = this.getAttribute('data-link');
      window.parent.postMessage({
        type: 'prototype-navigate',
        linkName: linkName,
        elementText: this.textContent.trim(),
        elementTag: this.tagName.toLowerCase()
      }, '*');
    });
  });

  // Handle linked selectors
  links.forEach(link => {
    const els = document.querySelectorAll(link.triggerSelector);
    els.forEach(el => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', function(e) {
        e.preventDefault();
        window.parent.postMessage({
          type: 'prototype-navigate-to',
          targetScreenId: link.targetScreenId,
          transition: link.transitionType
        }, '*');
      });
    });
  });

  // Handle unmapped clicks on interactive elements
  document.addEventListener('click', function(e) {
    const el = e.target;
    const isInteractive = el.tagName === 'BUTTON' || el.tagName === 'A' ||
      el.getAttribute('role') === 'button' || el.hasAttribute('data-link');

    if (isInteractive && !el._hasPrototypeLink) {
      window.parent.postMessage({
        type: 'prototype-unmapped-click',
        elementText: el.textContent.trim(),
        elementTag: el.tagName.toLowerCase(),
        elementSelector: getSelector(el)
      }, '*');
    }
  });

  function getSelector(el) {
    if (el.id) return '#' + el.id;
    if (el.className) return el.tagName.toLowerCase() + '.' + el.className.split(' ').join('.');
    return el.tagName.toLowerCase();
  }
})();
</script>`;

  // Insert script before closing body tag
  return html.replace('</body>', script + '\n</body>');
}

// Device frame configurations
export const DEVICE_FRAMES = {
  'iphone-15': { width: 393, height: 852, name: 'iPhone 15', scale: 1 },
  'iphone-15-pro-max': { width: 430, height: 932, name: 'iPhone 15 Pro Max', scale: 1 },
  'pixel-8': { width: 412, height: 915, name: 'Pixel 8', scale: 1 },
  'ipad-air': { width: 820, height: 1180, name: 'iPad Air', scale: 0.75 },
  'ipad-pro': { width: 1024, height: 1366, name: 'iPad Pro', scale: 0.65 },
  desktop: { width: 1440, height: 900, name: 'Desktop', scale: 0.8 },
  'desktop-hd': { width: 1920, height: 1080, name: 'Desktop HD', scale: 0.6 },
} as const;

export type DeviceType = keyof typeof DEVICE_FRAMES;

// Auto-detect navigation targets from HTML
export function extractNavigationTargets(html: string): Array<{ selector: string; label: string; suggestedTarget: string }> {
  const targets: Array<{ selector: string; label: string; suggestedTarget: string }> = [];

  // Find data-link attributes
  const dataLinkRegex = /data-link="([^"]+)"[^>]*>([^<]*)</g;
  let match;
  while ((match = dataLinkRegex.exec(html))) {
    targets.push({
      selector: `[data-link="${match[1]}"]`,
      label: match[2].trim() || match[1],
      suggestedTarget: match[1],
    });
  }

  // Find buttons and links with text
  const buttonRegex = /<(?:button|a)[^>]*>([^<]+)<\/(?:button|a)>/gi;
  while ((match = buttonRegex.exec(html))) {
    const text = match[1].trim();
    if (text && text.length > 1 && text.length < 50) {
      targets.push({
        selector: `button, a`,
        label: text,
        suggestedTarget: text.toLowerCase().replace(/\s+/g, '-'),
      });
    }
  }

  return targets;
}
