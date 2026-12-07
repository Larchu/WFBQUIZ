import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActiveReaction, LiveGameState, SoundEffectKind } from '../shared/types';

export function getOrCreateClientId(): string {
  if (typeof window === 'undefined') return 'ssr_client';
  const key = 'wfb_client_id';
  let id = window.localStorage.getItem(key);
  if (!id || id.length < 8) {
    id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

interface UseShowSocketOptions {
  role: 'play' | 'beamer' | 'admin' | 'home';
  isPreview?: boolean;
  adminToken?: string | null;
  onFx?: (kind: SoundEffectKind, meta: Record<string, unknown>) => void;
  onReaction?: (reaction: ActiveReaction) => void;
  onRegistered?: () => void;
  onAuthResult?: (ok: boolean) => void;
}

export function useShowSocket(options: UseShowSocketOptions) {
  const { role, adminToken } = options;
  const [state, setState] = useState<LiveGameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const attemptRef = useRef(0);
  const clientIdRef = useRef<string>(getOrCreateClientId());
  const callbacksRef = useRef(options);
  callbacksRef.current = options;

  const send = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  // Re-send admin auth whenever token changes while connected
  useEffect(() => {
    if (role === 'admin' && adminToken && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'admin:auth', token: adminToken }));
    }
  }, [role, adminToken]);

  useEffect(() => {
    let active = true;

    // Fetch initial snapshot over HTTP for zero-wait first paint
    fetch('/api/state')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LiveGameState | null) => {
        if (!active || !data) return;
        setState((prev) => prev ?? data);
        setClockOffsetMs(data.serverTime - Date.now());
      })
      .catch(() => {
        // Offline / retry via WS
      });

    const connect = () => {
      if (!active) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) {
          ws.close();
          return;
        }
        attemptRef.current = 0;
        setConnected(true);
        ws.send(
          JSON.stringify({
            type: 'client:hello',
            role: role === 'home' ? 'play' : role,
            isPreview: Boolean(callbacksRef.current.isPreview),
            clientId: clientIdRef.current,
          })
        );
        if (role === 'admin' && callbacksRef.current.adminToken) {
          ws.send(
            JSON.stringify({
              type: 'admin:auth',
              token: callbacksRef.current.adminToken,
            })
          );
        }
        if (pingTimerRef.current) window.clearInterval(pingTimerRef.current);
        pingTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20000);
      };

      ws.onmessage = (event) => {
        if (!active) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        if (msg.type === 'state:sync' && msg.state) {
          const next = msg.state as LiveGameState;
          setState(next);
          setClockOffsetMs(next.serverTime - Date.now());
        } else if (msg.type === 'pong' && typeof msg.serverTime === 'number') {
          setClockOffsetMs(msg.serverTime - Date.now());
        } else if (msg.type === 'fx:trigger' && typeof msg.kind === 'string') {
          callbacksRef.current.onFx?.(
            msg.kind as SoundEffectKind,
            (msg.meta as Record<string, unknown>) ?? {}
          );
        } else if (msg.type === 'reaction:burst' && msg.reaction) {
          callbacksRef.current.onReaction?.(msg.reaction as ActiveReaction);
        } else if (msg.type === 'player:registered') {
          callbacksRef.current.onRegistered?.();
        } else if (msg.type === 'admin:authResult') {
          callbacksRef.current.onAuthResult?.(Boolean(msg.ok));
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setConnected(false);
        if (pingTimerRef.current) {
          window.clearInterval(pingTimerRef.current);
          pingTimerRef.current = null;
        }
        const delay = Math.min(5000, 400 * Math.pow(1.6, attemptRef.current));
        attemptRef.current += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // Handled by onclose reconnect
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (pingTimerRef.current) window.clearInterval(pingTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [role]);

  return {
    state,
    connected,
    clockOffsetMs,
    clientId: clientIdRef.current,
    send,
  };
}
