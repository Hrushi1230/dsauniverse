import { create } from "zustand";

/**
 * Whether the app sidebar is open as a drawer on screens narrower than `lg`.
 *
 * Not persisted: it is per-visit UI state. On `lg` and wider the sidebar is
 * always shown, so this flag has no visible effect there.
 */
interface NavState {
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
}

export const useNavStore = create<NavState>((set) => ({
  drawerOpen: false,
  setDrawerOpen: (open) => set({ drawerOpen: open }),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),
}));
