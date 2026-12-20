"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { describeError, type ErrorInfo } from "@/services/api/apiClient";

export type ActionState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: ErrorInfo };

/** Runs one request at a time; a newer run or unmount discards older results. */
export function useAction<A extends unknown[], T>(fn: (...args: A) => Promise<T>) {
  const [state, setState] = useState<ActionState<T>>({ status: "idle" });
  const fnRef = useRef(fn);
  const seq = useRef(0);

  useEffect(() => {
    fnRef.current = fn;
  });
  useEffect(
    () => () => {
      seq.current += 1;
    },
    [],
  );

  const run = useCallback(async (...args: A) => {
    const id = ++seq.current;
    setState({ status: "loading" });
    try {
      const data = await fnRef.current(...args);
      if (seq.current === id) setState({ status: "success", data });
    } catch (error) {
      if (seq.current === id) setState({ status: "error", error: describeError(error) });
    }
  }, []);

  const reset = useCallback(() => {
    seq.current += 1;
    setState({ status: "idle" });
  }, []);

  return { state, run, reset };
}
