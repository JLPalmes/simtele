'use strict';

const { app, Menu, dialog } = require('electron');
const { openStudent } = require('./alumno.cjs');

const profile = app.commandLine.getSwitchValue('user-data-dir');
if (profile) app.setPath('userData', profile);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let studentWindow;
  app.on('second-instance', () => studentWindow?.focus());
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    studentWindow = await openStudent();
  }).catch(error => {
    dialog.showErrorBox('SIMTELE Alumno', error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}
