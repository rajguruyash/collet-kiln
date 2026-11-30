// Reads the eases and durations from tokens.css at runtime and registers them as GSAP CustomEases.
// Holds no values of its own: tokens.css (Lily) is the one source.
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);
const NAMES = ['settle', 'weight', 'detent'];
let read = null;

function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
const seconds = (v) => (v.endsWith('ms') ? parseFloat(v) / 1000 : parseFloat(v)) || 0;

/** { settle, weight, detent } durations in seconds and the stagger, read fresh (reduced motion sets them to 0). */
export function timing() {
  return {
    settle: seconds(css('--dur-settle')), weight: seconds(css('--dur-weight')), detent: seconds(css('--dur-detent')),
    stagger: seconds(css('--stagger')),
  };
}

/** Registers "settle", "weight", "detent" once from the --ease-* cubic-beziers. Returns the ease names. */
export function eases() {
  if (read) return read;
  read = {};
  NAMES.forEach((name) => {
    const m = /cubic-bezier\(([^)]+)\)/.exec(css(`--ease-${name}`));
    if (m) { CustomEase.create(name, m[1].replace(/\s+/g, '')); read[name] = name; } else read[name] = 'none';
  });
  return read;
}
