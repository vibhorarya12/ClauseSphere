"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toErrorInfo } from "@/services/demo/demoApi";
import {
  createSession,
  parseUtc,
  restoreOrCreateSession,
} from "@/services/demo/demoService";
import type { SessionInfo } from "@/services/demo/demoTypes";

export type SessionStatus = "initializing" | "ready" | "expired" | "error";

interface SessionState {
  status: "initializing" | "ready" | "error";
  info: SessionInfo | null;
  error: string | null;
}

const RECOVERY_COOLDOWN_MS = 15_000;

/**
 * One in-flight session request is shared by everything that asks for it.
 * This stops React Strict Mode's double effect, or a burst of 401s, from
 * creating duplicate guest sessions.
 */
let pending: Promise<SessionInfo> | null = null;

function shared(factory: () => Promise<SessionInfo>): Promise<SessionInfo> {
  if (pending) return pending;
  const request = factory();
  pending = request;
  const clear = () => {
    if (pending === request) pending = null;
  };
  request.then(clear, clear);
  return request;
}

export interface DemoSession {
  status: SessionStatus;
  error: string | null;
  expiresAt: string | null;
  secondsLeft: number | null;
  /** Changes whenever a different session starts, so workspace state resets. */
  generation: number;
  /** Start a brand-new guest session and clear the old UI state. */
  restart: () => void;
  /** Retry restoring/creating the session after an initialisation failure. */
  retry: () => void;
  /** Called by operations that received a 401. Re-initialises at most once. */
  recover: () => void;
}

export function useDemoSession(): DemoSession {
  const [state, setState] = useState<SessionState>({
    status: "initializing",
    info: null,
    error: null,
  });
  const [generation, setGeneration] = useState(0);
  const [now, setNow] = useState<number | null>(null);
  const mounted = useRef(false);
  const lastRecovery = useRef(0);
  const expiryRef = useRef<number | null>(null);

  const attach = useCallback(
    (request: Promise<SessionInfo>, newGeneration: boolean) => {
      request
        .then((info) => {
          if (!mounted.current) return;
          setState({ status: "ready", info, error: null });
          if (newGeneration) setGeneration((value) => value + 1);
        })
        .catch((error: unknown) => {
          if (!mounted.current) return;
          setState({
            status: "error",
            info: null,
            error: toErrorInfo(error).message,
          });
        });
    },
    [],
  );

  useEffect(() => {
    mounted.current = true;
    attach(shared(restoreOrCreateSession), false);
    return () => {
      mounted.current = false;
    };
  }, [attach]);

  const expiresAt = state.info?.expiresAt ?? null;
  const expiresMs = expiresAt ? parseUtc(expiresAt) : null;
  useEffect(() => {
    expiryRef.current = expiresMs;
  }, [expiresMs]);

  /* Countdown driven by the backend-provided expires_at. */
  useEffect(() => {
    if (expiresMs === null) return;
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(tick);
    };
  }, [expiresMs]);

  const secondsLeft =
    expiresMs === null || now === null
      ? null
      : Math.max(0, Math.floor((expiresMs - now) / 1000));

  const restart = useCallback(() => {
    setState({ status: "initializing", info: null, error: null });
    attach(shared(createSession), true);
  }, [attach]);

  const retry = useCallback(() => {
    setState({ status: "initializing", info: null, error: null });
    attach(shared(restoreOrCreateSession), true);
  }, [attach]);

  const recover = useCallback(() => {
    const expiry = expiryRef.current;
    if (expiry !== null && expiry <= Date.now()) return; // expiry screen handles it
    const nowMs = Date.now();
    if (nowMs - lastRecovery.current < RECOVERY_COOLDOWN_MS) {
      setState({
        status: "error",
        info: null,
        error:
          "We couldn't restore your demo session. Start a new session to continue.",
      });
      return;
    }
    lastRecovery.current = nowMs;
    setState({ status: "initializing", info: null, error: null });
    attach(shared(restoreOrCreateSession), true);
  }, [attach]);

  const status: SessionStatus =
    state.status === "ready" && secondsLeft === 0 ? "expired" : state.status;

  return {
    status,
    error: state.error,
    expiresAt,
    secondsLeft,
    generation,
    restart,
    retry,
    recover,
  };
}
