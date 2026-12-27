import { useHydrated } from "@/hooks/useHydrated";
import { learnerName, type LearnerName } from "@/lib/learner-name";
import { usePrefsStore } from "@/stores/prefsStore";

/** The learner's saved name, or "Learner" before hydration and when none is set. */
export function useLearnerName(): LearnerName {
  const hydrated = useHydrated();
  const fullName = usePrefsStore((s) => s.profile.fullName);
  return learnerName(hydrated ? fullName : "");
}
