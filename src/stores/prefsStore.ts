import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CodeLanguage = 'js' | 'ts' | 'py';

export interface PrefsState {
  language: CodeLanguage;
  playbackSpeed: number;
  narrationOn: boolean;
  soundOn: boolean;
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
  setLanguage: (language: CodeLanguage) => void;
  setPlaybackSpeed: (playbackSpeed: number) => void;
  setNarrationOn: (narrationOn: boolean) => void;
  setSoundOn: (soundOn: boolean) => void;
  setReducedMotion: (reducedMotion: boolean) => void;
  setSidebarCollapsed: (sidebarCollapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      language: 'js',
      playbackSpeed: 1,
      narrationOn: true,
      soundOn: true,
      reducedMotion: false,
      sidebarCollapsed: false,
      setLanguage: (language) => set({ language }),
      setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
      setNarrationOn: (narrationOn) => set({ narrationOn }),
      setSoundOn: (soundOn) => set({ soundOn }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    {
      name: 'algora-prefs',
    },
  ),
);
