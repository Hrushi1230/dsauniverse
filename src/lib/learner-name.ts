export interface LearnerName {
  full: string;
  first: string;
  initials: string;
}

/** What to call the learner. Falls back to "Learner" until they give a name. */
export function learnerName(fullName: string | null | undefined): LearnerName {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { full: "Learner", first: "Learner", initials: "L" };
  return {
    full: words.join(" "),
    first: words[0]!,
    initials: words
      .slice(0, 2)
      .map((w) => Array.from(w)[0]!)
      .join("")
      .toUpperCase(),
  };
}
