import { useCallback, useEffect, useRef, useState } from 'react';

export type BatchStep = 'prepare' | 'preview' | 'results';
export type SingleStep = 'input' | 'results';
export type Route =
  | { screen: 'methods' }
  | { screen: 'batch'; step: BatchStep }
  | { screen: 'single'; step: SingleStep };

const DASHBOARD: Route = { screen: 'methods' };
const STATE_KEY = 'sentinelNavigation';

type HistoryPort = Pick<History, 'state' | 'pushState' | 'replaceState' | 'go'>;

function sameRoute(a: Route, b: Route): boolean {
  return a.screen === b.screen &&
    (a.screen === 'methods' || (b.screen !== 'methods' && a.step === b.step));
}

// Keep route data in memory alongside browser entries. A fresh page load starts
// at the dashboard because uploaded files and form values do not survive reloads.
export function createNavigationController(
  history: HistoryPort,
  session: string,
  onChange: (route: Route) => void,
) {
  let entries: Route[] = [DASHBOARD];
  let index = 0;
  let pending = false;
  const write = (replace: boolean) => {
    const previous = history.state;
    const state = {
      ...(previous && typeof previous === 'object' ? previous : {}),
      [STATE_KEY]: { session, index },
    };
    if (replace) history.replaceState(state, '');
    else history.pushState(state, '');
  };
  write(true);

  return {
    navigate(route: Route, from?: Route) {
      if (pending || (from && !sameRoute(entries[index], from)) || sameRoute(entries[index], route)) return;
      entries = [...entries.slice(0, index + 1), route];
      index++;
      write(false);
      onChange(route);
    },
    returnTo(route: Route) {
      if (pending || sameRoute(entries[index], route)) return;
      for (let target = index - 1; target >= 0; target--) {
        if (sameRoute(entries[target], route)) {
          pending = true;
          history.go(target - index);
          return;
        }
      }
      entries[index] = route;
      write(true);
      onChange(route);
    },
    pop(state: unknown) {
      pending = false;
      const marker = state && typeof state === 'object' && STATE_KEY in state
        ? state[STATE_KEY] as { session?: unknown; index?: unknown } | null
        : null;
      if (marker?.session === session && typeof marker.index === 'number' &&
          Number.isInteger(marker.index) && entries[marker.index]) {
        index = marker.index;
        onChange(entries[index]);
      } else {
        // Older entries from a previous page load have no live workspace data.
        entries = [DASHBOARD];
        index = 0;
        write(true);
        onChange(DASHBOARD);
      }
    },
  };
}

export function useAppNavigation() {
  const [route, setRoute] = useState<Route>(DASHBOARD);
  const controller = useRef<ReturnType<typeof createNavigationController> | null>(null);

  useEffect(() => {
    controller.current ??= createNavigationController(
      window.history, Math.random().toString(36).slice(2), setRoute,
    );
    const onPop = (event: PopStateEvent) => controller.current?.pop(event.state);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: Route, from?: Route) => controller.current?.navigate(next, from), []);
  const returnTo = useCallback((next: Route) => controller.current?.returnTo(next), []);
  return { route, navigate, returnTo };
}
