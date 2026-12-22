import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Window settings stay local to this machine even when a profile roams.
export function display(base, workArea) {
  const path = join(base, 'window.json');
  let saved = {};
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'));
    if (parsed && typeof parsed === 'object') saved = parsed;
  } catch {
    /* First run, changed monitor, or interrupted shutdown. */
  }
  const size = (value, limit, fallback, min) =>
    Math.max(min, Math.min(limit, Number.isSafeInteger(value) && value >= min ? value : fallback));
  const w = workArea.width,
    h = workArea.height;
  let width = size(saved.width, w, Math.max(1024, Math.round(w * 0.9)), 960);
  let height = size(saved.height, h - 32, Math.max(640, Math.round(h * 0.9)), 590);
  return {
    options: { width, height, minWidth: 960, minHeight: 590, fullscreen: saved.fullscreen === true },
    bind(window) {
      window.on('resize', () => {
        if (!window.isFullScreen() && !window.isMaximized() && !window.isMinimized()) {
          [width, height] = window.getContentSize();
        }
      });
      window.on('close', () => {
        try {
          writeFileSync(path, JSON.stringify({ width, height, fullscreen: window.isFullScreen() }), {
            mode: 0o600,
          });
        } catch {
          /* A UI preference must never prevent exit or a game save. */
        }
      });
    },
  };
}
