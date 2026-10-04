'use strict';
// Vortex Probe — throwaway diagnostics extension for the nivalis-nights project.
// Part A (automatic, read-only): records API facts at startup into probe-report.json.
// Part B (manual, sandboxed): registers a fake game "vortexprobe" whose install folder is
//   C:\Claude\nivalis-nights\probe\fake-game, and a "Run probe test" button that installs four
//   test archives into it, deploys, and records where the files ended up.
// It never touches real games. Remove by deleting %APPDATA%\Vortex\plugins\vortex-probe.

const path = require('path');
const nodeFs = require('fs');

const PROBE_ROOT = 'C:\\Claude\\nivalis-nights\\probe';
const FAKE_GAME = path.join(PROBE_ROOT, 'fake-game');
const TEST_MODS = path.join(PROBE_ROOT, 'test-mods');
const REPORT = path.join(PROBE_ROOT, 'results', 'probe-report.json');

const GAME_ID = 'vortexprobe';
const REGISTERED_TYPE = 'probe-registered';
const UNREGISTERED_TYPE = 'probe-unregistered';

const report = {
  probeVersion: '0.0.1',
  loadedAt: new Date().toISOString(),
  initCalls: [],
  sections: {},
  installerCalls: [],
};

function save() {
  try {
    nodeFs.mkdirSync(path.dirname(REPORT), { recursive: true });
    nodeFs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  } catch (err) {
    // nowhere else to report to
  }
}

function errText(err) {
  return String((err && (err.stack || err.message)) || err);
}

async function section(name, fn) {
  try {
    report.sections[name] = await fn();
  } catch (err) {
    report.sections[name] = { error: errText(err) };
  }
  save();
}

// ---------- Part A: API facts ----------

function probeRequire() {
  const out = {};
  let unscoped;
  let scoped;
  try {
    unscoped = require('vortex-api');
    out.unscoped = typeof unscoped;
  } catch (err) {
    out.unscoped = 'THROWS: ' + err.message;
  }
  try {
    scoped = require('@nexusmods/vortex-api');
    out.scoped = typeof scoped;
  } catch (err) {
    out.scoped = 'THROWS: ' + err.message;
  }
  out.sameObject = unscoped !== undefined && unscoped === scoped;
  return out;
}

function probeUtil(vapi) {
  const util = vapi.util || {};
  const names = [
    'declareInstallers', 'makeInstallerFromSpec', 'compileStopPatterns', 'normalizeStoreQuery',
    'GameStoreHelper', 'SevenZip', 'opn', 'UserCanceled', 'ProcessCanceled', 'DataInvalid',
    'getSafe', 'renderModName',
  ];
  const out = {};
  for (const n of names) {
    out[n] = typeof util[n];
  }
  out.topLevel = Object.keys(vapi).sort();
  return out;
}

async function probeRuntime(api) {
  const state = api.getState();
  return {
    appVersion: state && state.app ? state.app.appVersion : undefined,
    processType: process.type,
    versions: { electron: process.versions.electron, node: process.versions.node, chrome: process.versions.chrome },
    apiExt: Object.keys(api.ext || {}).sort(),
    apiFunctions: Object.keys(api).filter((k) => typeof api[k] === 'function').sort(),
  };
}

async function probeStores(vapi) {
  const helper = vapi.util.GameStoreHelper;
  const stores = helper.storeIds().map((s) => ({ id: s.id, name: s.name, priority: s.priority }));
  // Native-promise interop check on a Bluebird-returning API.
  const isBluebird = typeof helper.isGameStoreInstalled('steam').tap === 'function';
  return { stores, gameStoreHelperReturnsBluebird: isBluebird };
}

function probeContext(context) {
  const names = [
    'registerGame', 'registerInstaller', 'registerModType', 'registerLoadOrder', 'registerHealthCheck',
    'registerMerge', 'requireVersion', 'requireExtension', 'once', 'onceMain', 'optional',
  ];
  const out = {};
  for (const n of names) {
    out[n] = typeof context[n];
  }
  return out;
}

// ---------- Part B: sandbox game + installers ----------

function hasFile(files, base) {
  return files.some((f) => path.basename(f).toLowerCase() === base);
}

function recordCall(installerId, phase, files, gameId) {
  report.installerCalls.push({
    t: Date.now(), installerId, phase, gameId, files: files.filter((f) => !/[\\/]$/.test(f)),
  });
  save();
}

// Two installers that both accept the "order" archive. Registered 40 first, then 30:
// if lower-number-first is true, probe-order-30 is tested first and wins.
function makeOrderInstaller(id) {
  return {
    test: (files, gameId) => {
      recordCall(id, 'test', files, gameId);
      const supported = gameId === GAME_ID && hasFile(files, 'order-test.txt');
      return Promise.resolve({ supported, requiredFiles: [] });
    },
    install: (files) => {
      recordCall(id, 'install', files, GAME_ID);
      return Promise.resolve({
        instructions: [{ type: 'copy', source: 'order-test.txt', destination: `order-winner-${id}.txt` }],
      });
    },
  };
}

function markerTest(files, gameId) {
  recordCall('probe-marker-35', 'test', files, gameId);
  const supported = gameId === GAME_ID
    && (hasFile(files, 'default.txt') || hasFile(files, 'registered.txt') || hasFile(files, 'unregistered.txt'));
  return Promise.resolve({ supported, requiredFiles: [] });
}

function markerInstall(files) {
  recordCall('probe-marker-35', 'install', files, GAME_ID);
  const data = files.filter((f) => !/[\\/]$/.test(f));
  const instructions = data.map((f) => ({ type: 'copy', source: f, destination: path.basename(f) }));
  if (hasFile(files, 'registered.txt')) {
    instructions.push({ type: 'setmodtype', value: REGISTERED_TYPE });
  } else if (hasFile(files, 'unregistered.txt')) {
    instructions.push({ type: 'setmodtype', value: UNREGISTERED_TYPE });
  }
  return Promise.resolve({ instructions });
}

function walk(dir, base = dir, out = []) {
  if (!nodeFs.existsSync(dir)) {
    return out;
  }
  for (const entry of nodeFs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, base, out);
    } else {
      out.push(path.relative(base, full));
    }
  }
  return out;
}

function emitInstall(api, archivePath) {
  return new Promise((resolve) => {
    api.events.emit('start-install', archivePath, (err, modId) => {
      resolve(err ? { error: errText(err) } : { modId });
    });
  });
}

function emitDeploy(api, profileId) {
  return new Promise((resolve) => {
    api.events.emit('deploy-mods', (err) => resolve(err ? errText(err) : null), profileId, undefined, { manual: true });
  });
}

async function runInstallTest(context) {
  const api = context.api;
  const { actions, selectors } = require('vortex-api');
  const result = { startedAt: new Date().toISOString(), installs: {} };
  report.sections.installTest = result;
  report.installerCalls = [];
  save();
  try {
    const profile = selectors.activeProfile(api.getState());
    if (!profile || profile.gameId !== GAME_ID) {
      throw new Error('Activate the "Vortex Probe" game first (active profile is ' + (profile && profile.gameId) + ')');
    }
    result.fakeGameFilesBefore = walk(FAKE_GAME);

    for (const archive of ['probe-default.zip', 'probe-registered.zip', 'probe-unregistered.zip', 'probe-order.zip']) {
      result.installs[archive] = await emitInstall(api, path.join(TEST_MODS, archive));
      save();
    }

    for (const r of Object.values(result.installs)) {
      if (r.modId) {
        api.store.dispatch(actions.setModEnabled(profile.id, r.modId, true));
      }
    }

    result.deployError = await emitDeploy(api, profile.id);

    const mods = (api.getState().persistent.mods[GAME_ID]) || {};
    const modState = (api.getState().persistent.profiles[profile.id] || {}).modState || {};
    result.mods = Object.keys(mods).map((id) => ({
      id,
      type: mods[id].type,
      enabled: !!(modState[id] && modState[id].enabled),
      installationPath: mods[id].installationPath,
    }));
    result.fakeGameFilesAfter = walk(FAKE_GAME);
    result.expectations = {
      'default.txt in Mods/': result.fakeGameFilesAfter.includes(path.join('Mods', 'default.txt')),
      'registered.txt in registered/': result.fakeGameFilesAfter.includes(path.join('registered', 'registered.txt')),
      'unregistered.txt deployed anywhere': result.fakeGameFilesAfter.some((f) => path.basename(f) === 'unregistered.txt'),
      'order winner': result.fakeGameFilesAfter.filter((f) => path.basename(f).startsWith('order-winner-')),
    };
    result.finishedAt = new Date().toISOString();
    api.sendNotification({ type: 'success', message: 'Probe test finished — see probe-report.json', displayMS: 8000 });
  } catch (err) {
    result.error = errText(err);
    api.sendNotification({ type: 'error', message: 'Probe test failed: ' + err.message });
  }
  save();
}

// ---------- entry point ----------

function main(context) {
  report.initCalls.push({ t: new Date().toISOString(), processType: process.type, pid: process.pid });
  report.sections.require = probeRequire();
  report.sections.contextDuringInit = probeContext(context);
  save();

  context.registerGame({
    id: GAME_ID,
    name: 'Vortex Probe (dev test)',
    mergeMods: true,
    queryPath: () => FAKE_GAME,
    queryModPath: () => 'Mods',
    executable: () => 'probe-game.exe',
    requiredFiles: ['probe-game.exe'],
    setup: async () => {
      nodeFs.mkdirSync(path.join(FAKE_GAME, 'Mods'), { recursive: true });
      nodeFs.mkdirSync(path.join(FAKE_GAME, 'registered'), { recursive: true });
    },
    details: {},
  });

  context.registerModType(REGISTERED_TYPE, 100, (gameId) => gameId === GAME_ID,
    () => path.join(FAKE_GAME, 'registered'),
    () => Promise.resolve(false),
    { name: 'Probe registered type', mergeMods: true });

  const order40 = makeOrderInstaller('probe-order-40');
  const order30 = makeOrderInstaller('probe-order-30');
  context.registerInstaller('probe-order-40', 40, order40.test, order40.install);
  context.registerInstaller('probe-order-30', 30, order30.test, order30.install);
  context.registerInstaller('probe-marker-35', 35, markerTest, markerInstall);

  const visible = () => {
    const { selectors } = require('vortex-api');
    return selectors.activeGameId(context.api.getState()) === GAME_ID;
  };
  context.registerAction('mod-icons', 300, 'smart', {}, 'Run probe test', () => { runInstallTest(context); }, visible);
  context.registerAction('global-icons', 300, 'smart', {}, 'Run probe test', () => { runInstallTest(context); }, visible);

  context.once(async () => {
    const vapi = require('vortex-api');
    await section('util', async () => probeUtil(vapi));
    await section('runtime', async () => probeRuntime(context.api));
    await section('stores', async () => probeStores(vapi));
    context.api.events.on('gamemode-activated', (gameId) => {
      report.lastGamemodeActivated = { gameId, t: new Date().toISOString() };
      save();
    });
  });

  return true;
}

module.exports = { default: main };
