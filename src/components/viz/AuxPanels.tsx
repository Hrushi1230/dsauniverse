import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { AuxPanel, CellState } from "@/engine/types";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FILL: Record<CellState, string> = {
  idle: "var(--viz-idle)",
  active: "var(--viz-active)",
  visited: "var(--viz-visited)",
  frontier: "var(--viz-frontier)",
  found: "var(--viz-found)",
  excluded: "var(--viz-excluded)",
  compare: "var(--viz-compare)",
  sorted: "var(--viz-sorted)",
};

const INK: Record<CellState, string> = {
  idle: "var(--viz-idle-ink)",
  active: "var(--viz-active-ink)",
  visited: "var(--viz-visited-ink)",
  frontier: "var(--viz-frontier-ink)",
  found: "var(--viz-found-ink)",
  excluded: "var(--viz-excluded-ink)",
  compare: "var(--viz-compare-ink)",
  sorted: "var(--viz-sorted-ink)",
};

function PanelShell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <section className="rounded-lg border border-hairline bg-card p-3">
      <h3 className="t-mono-label mb-2">{label}</h3>
      {children}
    </section>
  );
}

function itemStyle(state: CellState | undefined): React.CSSProperties {
  const s = state ?? "idle";
  return { backgroundColor: FILL[s], color: INK[s] };
}

export interface AuxPanelsProps {
  aux: AuxPanel[] | undefined;
  className?: string;
}

export function AuxPanels({ aux, className }: AuxPanelsProps): React.ReactElement | null {
  const reduced = useReducedMotion() ?? false;
  const transition = reduced ? { duration: 0 } : { duration: 0.35, ease: EASE };

  if (!aux || aux.length === 0) return null;

  return (
    <div className={cn("grid gap-3", className)}>
      {aux.map((panel, panelIndex) => {
        if (panel.kind === "stack") {
          return (
            <PanelShell key={`${panel.kind}-${panelIndex}`} label={panel.label}>
              <ul className="flex flex-col-reverse gap-1" aria-label={panel.label}>
                <AnimatePresence initial={false}>
                  {panel.items.map((item, i) => (
                    <motion.li
                      key={item.id}
                      layout={!reduced}
                      initial={reduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      transition={transition}
                      style={itemStyle(item.state)}
                      className="flex items-center justify-between rounded-md px-2 py-1 font-mono text-xs"
                    >
                      <span>{item.label}</span>
                      {i === panel.items.length - 1 ? (
                        <span className="ml-2 text-[10px] uppercase opacity-80">top</span>
                      ) : null}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              {panel.items.length === 0 ? (
                <p className="font-mono text-xs text-slate">empty</p>
              ) : null}
            </PanelShell>
          );
        }

        if (panel.kind === "queue") {
          return (
            <PanelShell key={`${panel.kind}-${panelIndex}`} label={panel.label}>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] uppercase text-slate">front</span>
                <ul className="flex flex-1 items-center gap-1 overflow-x-auto" aria-label={panel.label}>
                  <AnimatePresence initial={false}>
                    {panel.items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout={!reduced}
                        initial={reduced ? false : { opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, x: -8 }}
                        transition={transition}
                        style={itemStyle(item.state)}
                        className="rounded-md px-2 py-1 font-mono text-xs"
                      >
                        {item.label}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {panel.items.length === 0 ? (
                    <li className="font-mono text-xs text-slate">empty</li>
                  ) : null}
                </ul>
                <span className="font-mono text-[10px] uppercase text-slate">back</span>
              </div>
            </PanelShell>
          );
        }

        if (panel.kind === "keyvalue") {
          return (
            <PanelShell key={`${panel.kind}-${panelIndex}`} label={panel.label}>
              <table className="w-full border-collapse font-mono text-xs">
                <tbody>
                  {panel.rows.map((row) => (
                    <tr
                      key={row.k}
                      style={
                        row.highlight
                          ? { backgroundColor: FILL.visited, color: INK.visited }
                          : undefined
                      }
                      className="border-b border-hairline last:border-0"
                    >
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        {row.k}
                      </th>
                      <td className="py-1 text-right tabular-nums">{row.v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </PanelShell>
          );
        }

        return (
          <PanelShell key={`${panel.kind}-${panelIndex}`} label={panel.label}>
            <LogList lines={panel.lines} />
          </PanelShell>
        );
      })}
    </div>
  );
}

function LogList({ lines }: { lines: string[] }): React.ReactElement {
  return (
    <ol
      className="flex max-h-32 flex-col gap-0.5 overflow-y-auto font-mono text-xs text-slate"
      tabIndex={0}
      aria-label="Log"
    >
      {lines.map((line, i) => (
        <li
          key={`${i}-${line}`}
          ref={i === lines.length - 1 ? scrollIntoLast : undefined}
          className={i === lines.length - 1 ? "text-ink" : undefined}
        >
          {line}
        </li>
      ))}
      {lines.length === 0 ? <li>no entries yet</li> : null}
    </ol>
  );
}

/** Ref callback keeps the newest line in view without an effect-driven timer. */
function scrollIntoLast(node: HTMLLIElement | null): void {
  if (!node) return;
  const parent = node.parentElement;
  if (parent) parent.scrollTop = parent.scrollHeight;
}

export default AuxPanels;
