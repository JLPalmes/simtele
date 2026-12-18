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
    Menu.setApplicationMenu(process.platform==='darwin'
      ? Menu.buildFromTemplate(require('./menu-mac.cjs').menuMac('SIMTELE 2 Alumno'))
      : null);
    studentWindow = await openStudent();
  }).catch(error => {
    console.error(error.code || 'Error de inicio');
    dialog.showErrorBox('SIMTELE Alumno', 'No se pudo abrir la pantalla de acceso. Cierra la aplicación y vuelve a abrirla. Si el problema continúa, reinstala SIMTELE Alumno.');
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}
