'use strict';

const { app, Menu, dialog } = require('electron');
const { openStudent } = require('./alumno.cjs');

const {join}=require('node:path');
const {mkdirSync}=require('node:fs');
const profile = app.commandLine.getSwitchValue('user-data-dir');
if (profile) app.setPath('userData', profile);
else if(app.getVersion().includes('-beta')){
  const folder=join(app.getPath('appData'),'SIMTELE 3 Alumno Beta');
  mkdirSync(folder,{recursive:true});
  app.setPath('userData',folder);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let studentWindow;
  app.on('second-instance', () => studentWindow?.focus());
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(process.platform==='darwin'
      ? Menu.buildFromTemplate(require('./menu-mac.cjs').menuMac('SIMTELE 3 Alumno'))
      : null);
    studentWindow = await openStudent();
  }).catch(error => {
    console.error(error.code || 'Error de inicio');
    dialog.showErrorBox('SIMTELE Alumno', 'No se pudo abrir la pantalla de acceso. Cierra la aplicación y vuelve a abrirla. Si el problema continúa, reinstala SIMTELE Alumno.');
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}
