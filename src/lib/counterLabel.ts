/** "edgesRelaxed" -> "edges relaxed"; names that already have spaces pass through. */
export function counterLabel(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
}
