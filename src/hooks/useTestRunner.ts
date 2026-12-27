import { useCallback, useEffect, useRef, useState } from "react";
import type { Problem, ProblemTest } from "@/content/types";
import {
  entryName,
  stripTypes,
  summarize,
  toResults,
  workerSource,
  type RunSummary,
  type RunnerLang,
  type TestResult,
} from "@/lib/runner";

export type RunnerStatus = "idle" | "running" | "done";

export interface RunnerState {
  status: RunnerStatus;
  results: TestResult[];
  summary: RunSummary | null;
  error: string | null;
}

const TIMEOUT_MS = 3000;

const idleResults = (tests: ProblemTest[]): TestResult[] => toResults(tests, []);

/**
 * Executes user code against a problem's tests inside a throwaway Web Worker
 * with a hard timeout, so an infinite loop can never freeze the page.
 *
 * The problem says how: `io` builds node arguments, `judge` how to call and compare,
 * and the starter code names the function or class to grade.
 */
export function useTestRunner(problem: Problem) {
  const { tests, io, judge } = problem;
  const wanted = entryName(problem.starterCode.js);
  const [state, setState] = useState<RunnerState>({
    status: "idle",
    results: idleResults(tests),
    summary: null,
    error: null,
  });
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const reset = useCallback(() => {
    cleanup();
    setState({ status: "idle", results: idleResults(tests), summary: null, error: null });
  }, [cleanup, tests]);

  const run = useCallback(
    (code: string, lang: RunnerLang, subset?: ProblemTest[]): Promise<RunnerState> => {
      const selected = subset ?? tests;
      const fail = (error: string): Promise<RunnerState> => {
        const next: RunnerState = {
          status: "done",
          results: idleResults(selected),
          summary: null,
          error,
        };
        setState(next);
        return Promise.resolve(next);
      };

      if (lang === "py") {
        return fail(
          "Python can't be run here yet. Switch to JavaScript or TypeScript to run the tests.",
        );
      }
      if (typeof window === "undefined" || typeof Worker === "undefined") {
        return fail("The test runner is unavailable in this environment.");
      }

      let js: string;
      try {
        js = lang === "ts" ? stripTypes(code) : code;
      } catch {
        return fail("Could not parse your TypeScript. Try the JavaScript tab.");
      }
      const entry = entryName(js, wanted);
      if (!entry)
        return fail(`Nothing to run: keep ${wanted ?? "the function"} from the starter code.`);

      cleanup();
      setState({ status: "running", results: idleResults(selected), summary: null, error: null });

      return new Promise<RunnerState>((resolve) => {
        const url = URL.createObjectURL(
          new Blob([workerSource(js, entry, io, judge)], { type: "text/javascript" }),
        );
        const worker = new Worker(url);
        workerRef.current = worker;

        const finish = (next: RunnerState): void => {
          URL.revokeObjectURL(url);
          cleanup();
          setState(next);
          resolve(next);
        };

        worker.onmessage = (event: MessageEvent) => {
          const data = event.data as
            | { kind: "compile-error"; message: string }
            | { kind: "done"; results: Parameters<typeof toResults>[1] };
          if (data.kind === "compile-error") {
            finish({
              status: "done",
              results: idleResults(selected),
              summary: null,
              error: data.message,
            });
            return;
          }
          const results = toResults(selected, data.results, judge);
          finish({ status: "done", results, summary: summarize(results), error: null });
        };

        worker.onerror = (event) => {
          finish({
            status: "done",
            results: idleResults(selected),
            summary: null,
            error: event.message || "Your code threw before any test ran.",
          });
        };

        timerRef.current = setTimeout(() => {
          finish({
            status: "done",
            results: idleResults(selected),
            summary: null,
            error: `Timed out after ${TIMEOUT_MS / 1000}s — check for an infinite loop.`,
          });
        }, TIMEOUT_MS);

        worker.postMessage({ tests: selected });
      });
    },
    [cleanup, tests, io, judge, wanted],
  );

  return { ...state, run, reset };
}
