/**
 * Pages whose design exists but whose feature does not. Each one redirects to
 * the nearest page that works, so no visitor is shown a sign-in, an invoice or a
 * customer quote that is not real. When a feature is built, delete its entry
 * here and the `beforeLoad` line in its route.
 */
export const UNBUILT_PAGES = {
  "/login": "/dashboard",
  "/forgot-password": "/auth",
  "/reset-password": "/auth",
  "/verify-email": "/auth",
  "/settings/billing": "/settings",
  "/campus": "/pricing",
  "/blog": "/explore",
  "/onboarding/goals": "/paths",
  "/onboarding/assessment": "/paths",
  "/onboarding/path": "/paths",
} as const;
