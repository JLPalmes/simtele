'use strict';

const { app, BrowserWindow } = require('electron');
const { randomBytes, scryptSync } = require('node:crypto');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { once } = require('node:events');
const { start } = require('../aula/server.cjs');

let server;
let teacherWindow;
let studentWindow;
let origin;
const accounts = Object.fromEntries(['docente', 'alumno-a'].map(alias => {
  const role = alias === 'docente' ? 'docente' : 'alumno';
  const password = randomBytes(24).toString('base64url');
  const salt = randomBytes(16).toString('hex');
  return [alias, { role, password, salt, hash: scryptSync(password, salt, 64).toString('hex') }];
}));

async function createWindow(alias, path) {
  const window = new BrowserWindow({
    title: alias === 'docente' ? 'SIMTELE Docente' : 'SIMTELE · Consola del alumno',
    width: 1280,
    height: 900,
    show: false,
    autoHideMenuBar: true,
    webPreferences: { partition: 'simtele-' + alias, sandbox: true }
  });
  const contents = window.webContents;
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event, url) => {
    const target = new URL(url);
    if (target.origin !== origin || target.pathname === '/demostracion') event.preventDefault();
    if (target.origin === origin && target.pathname === '/demostracion' && alias === 'docente') {
      openStudent(target.searchParams.get('id')).catch(showError);
    }
  });
  try {
    const login = await fetch(origin + '/login', {
      method: 'POST',
      redirect: 'manual',
      body: new URLSearchParams({ alias, password: accounts[alias].password })
    });
    const cookie = login.headers.get('set-cookie')?.match(/^simtele=([a-f0-9]{64});/);
    if (login.status !== 303 || !cookie) throw new Error('No se pudo abrir el puesto de ' + alias + '.');
    await contents.session.cookies.set({ url: origin, name: 'simtele', value: cookie[1], httpOnly: true, sameSite: 'strict' });
    await window.loadURL(origin + path);
    window.show();
    return window;
  } catch (error) {
    window.destroy();
    throw error;
  }
}

let openingStudent = false;
async function openStudent(id) {
  if (!/^[a-f0-9]{32}$/.test(id) || openingStudent) return;
  const path = '/console?id=' + id;
  openingStudent = true;
  try {
    if (studentWindow && !studentWindow.isDestroyed()) {
      if (studentWindow.webContents.getURL() !== origin + path) await studentWindow.loadURL(origin + path);
      studentWindow.focus();
      return;
    }
    studentWindow = await createWindow('alumno-a', path);
    studentWindow.webContents.on('did-navigate', (_event, url) => {
      if (url === origin + '/' && teacherWindow && !teacherWindow.isDestroyed()) teacherWindow.reload();
    });
    studentWindow.on('closed', () => {
      studentWindow = null;
      if (teacherWindow && !teacherWindow.isDestroyed()) teacherWindow.reload();
    });
  } finally {
    openingStudent = false;
  }
}

function showError(error) {
  require('electron').dialog.showErrorBox('SIMTELE Docente', error.message);
}

const profile = app.commandLine.getSwitchValue('user-data-dir');
if (profile) app.setPath('userData', profile);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => teacherWindow?.focus());
  app.whenReady().then(async () => {
    const folder = app.getPath('userData');
    mkdirSync(folder, { recursive: true });
    server = start({ config: accounts, statePath: join(folder, 'entregas.json'), desktop: true });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    origin = 'http://127.0.0.1:' + server.address().port;
    teacherWindow = await createWindow('docente', '/');
    teacherWindow.on('close', () => studentWindow?.destroy());
  }).catch(error => {
    showError(error);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => server?.close());
}
