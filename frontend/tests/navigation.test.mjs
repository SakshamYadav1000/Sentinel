import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  logLevel: 'error',
  appType: 'custom',
});
after(() => server.close());

const { createNavigationController } = await server.ssrLoadModule('/src/navigation.ts');

function setup() {
  const states = [null];
  let position = 0;
  let route = { screen: 'methods' };
  const history = {
    get state() { return states[position]; },
    replaceState(state) { states[position] = state; },
    pushState(state) { states.splice(position + 1); states.push(state); position++; },
    go(delta) { position += delta; assert.ok(position >= 0 && position < states.length); },
  };
  const navigation = createNavigationController(history, 'test-session', (next) => { route = next; });
  const move = (delta) => { history.go(delta); navigation.pop(history.state); };
  return { navigation, history, states, move, get route() { return route; } };
}

test('dashboard to Batch and Single supports browser Back and Forward', () => {
  for (const screen of ['batch', 'single']) {
    const app = setup();
    const target = { screen, step: screen === 'batch' ? 'prepare' : 'input' };
    app.navigation.navigate(target);
    app.move(-1);
    assert.deepEqual(app.route, { screen: 'methods' });
    app.move(1);
    assert.deepEqual(app.route, target);
  }
});

test('Batch results returns to preview and Forward restores results', () => {
  const app = setup();
  const prepare = { screen: 'batch', step: 'prepare' };
  const preview = { screen: 'batch', step: 'preview' };
  const results = { screen: 'batch', step: 'results' };
  app.navigation.navigate(prepare);
  app.navigation.navigate(preview, prepare);
  app.navigation.navigate(results, preview);
  app.move(-1);
  assert.deepEqual(app.route, preview);
  app.move(1);
  assert.deepEqual(app.route, results);
  app.move(-2);
  assert.deepEqual(app.route, prepare);
});

test('direct entry initializes the dashboard without adding an entry', () => {
  const app = setup();
  assert.equal(app.states.length, 1);
  assert.deepEqual(app.route, { screen: 'methods' });
  assert.equal(app.history.state.sentinelNavigation.index, 0);
});

test('internal return uses the existing entry and new navigation replaces the forward branch', () => {
  const app = setup();
  app.navigation.navigate({ screen: 'batch', step: 'prepare' });
  app.navigation.navigate({ screen: 'batch', step: 'preview' });
  app.navigation.returnTo({ screen: 'methods' });
  app.navigation.pop(app.history.state);
  assert.deepEqual(app.route, { screen: 'methods' });
  assert.equal(app.states.length, 3);
  app.navigation.navigate({ screen: 'single', step: 'input' });
  assert.equal(app.states.length, 2);
  app.navigation.navigate({ screen: 'single', step: 'input' });
  assert.equal(app.states.length, 2);
});

test('late analysis completion cannot navigate away from the current screen', () => {
  const app = setup();
  app.navigation.navigate({ screen: 'batch', step: 'prepare' });
  app.navigation.navigate({ screen: 'batch', step: 'preview' });
  app.move(-1);
  app.navigation.navigate({ screen: 'batch', step: 'results' }, { screen: 'batch', step: 'preview' });
  assert.deepEqual(app.route, { screen: 'batch', step: 'prepare' });
});

test('stale entries from a previous page load fall back to the dashboard', () => {
  const app = setup();
  app.navigation.navigate({ screen: 'batch', step: 'prepare' });
  app.navigation.pop({ sentinelNavigation: { session: 'old-session', index: 2 } });
  assert.deepEqual(app.route, { screen: 'methods' });
});
