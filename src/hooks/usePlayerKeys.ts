import { useEffect } from 'react';
import { usePlayerStoreApi } from '@/stores/playerStore';
import { usePrefsStore } from '@/stores/prefsStore';

const SPEEDS: Record<string, number> = {
  '1': 0.5,
  '2': 1,
  '3': 1.5,
  '4': 2,
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return target.isContentEditable;
}

/**
 * Global keyboard shortcuts for the algorithm player.
 * Ignores events originating from form fields / contenteditable regions and
 * never calls preventDefault on keys it does not handle.
 */
export function usePlayerKeys(enabled: boolean = true): void {
  const storeApi = usePlayerStoreApi();

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;

      const player = storeApi.getState();
      const prefs = usePrefsStore.getState();
      let handled = true;

      switch (event.key) {
        case ' ':
        case 'Spacebar':
          player.toggle();
          break;
        case 'ArrowRight':
          if (event.shiftKey) player.stepToNextMilestone();
          else player.next();
          break;
        case 'ArrowLeft':
          if (event.shiftKey) player.stepToPrevMilestone();
          else player.prev();
          break;
        case 'Home':
          player.first();
          break;
        case 'End':
          player.last();
          break;
        case 'r':
        case 'R':
          player.reset();
          break;
        default: {
          const speed = SPEEDS[event.key];
          if (speed !== undefined && !event.shiftKey) prefs.setPlaybackSpeed(speed);
          else handled = false;
        }
      }

      if (handled) event.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, storeApi]);
}

export default usePlayerKeys;
