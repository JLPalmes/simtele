'use strict';

const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const { randomBytes, scryptSync } = require('node:crypto');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { once } = require('node:events');
const { start } = require('../aula/server.cjs');
const { allowMicrophone } = require('./alumno.cjs');

let server;
let teacherWindow;
let origin;
const password = randomBytes(24).toString('base64url');
const salt = randomBytes(16).toString('hex');
const accounts = { docente: { role:'docente', salt, hash:scryptSync(password,salt,64).toString('hex') } };

async function createWindow() {
  const window = new BrowserWindow({
    title: 'SIMTELE Docente',
    width: 1280,
    height: 900,
    show: false,
    autoHideMenuBar: false,
    webPreferences: { partition: 'simtele-docente', sandbox: true }
  });
  const contents = window.webContents;
  allowMicrophone(contents,origin);
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', event => {
    if(event.url===origin+'/instalar-ollama'){
      event.preventDefault();
      shell.openExternal('https://ollama.com/download/windows').catch(showError);
      return;
    }
    if (new URL(event.url).origin !== origin) event.preventDefault();
  });
  try {
    const login = await fetch(origin + '/login', {
      method: 'POST',
      redirect: 'manual',
      body: new URLSearchParams({ alias:'docente', password })
    });
    const cookie = login.headers.get('set-cookie')?.match(/^simtele=([a-f0-9]{64});/);
    if (login.status !== 303 || !cookie) throw new Error('No se pudo abrir el puesto docente.');
    await contents.session.cookies.set({ url: origin, name: 'simtele', value: cookie[1], httpOnly: true, sameSite: 'strict' });
    await window.loadURL(origin);
    window.show();
    return window;
  } catch (error) {
    window.destroy();
    throw error;
  }
}

const backupFilters=[{name:'Copia de SIMTELE',extensions:['json']}];

async function exportClassroom(){
  const {canceled,filePath}=await dialog.showSaveDialog(teacherWindow,{
    title:'Exportar copia del aula',defaultPath:'SIMTELE-Aula.json',filters:backupFilters
  });
  if(!canceled&&filePath)server.exportBackup(filePath);
}

async function restoreClassroom(){
  const {canceled,filePaths}=await dialog.showOpenDialog(teacherWindow,{
    title:'Restaurar copia del aula',properties:['openFile'],filters:backupFilters
  });
  if(canceled||!filePaths[0])return;
  const file=filePaths[0];
  const count=server.inspectBackup(file).length;
  const {response}=await dialog.showMessageBox(teacherWindow,{
    type:'warning',title:'Restaurar copia',message:'La copia contiene '+count+' asignaciones.',
    detail:'Se sustituirán las prácticas del aula. Se conservará una copia del estado actual en la carpeta de datos de SIMTELE.',
    buttons:['Cancelar','Restaurar copia'],defaultId:0,cancelId:0
  });
  if(response!==1)return;
  const safety=join(app.getPath('userData'),'SIMTELE-Antes-de-restaurar-'+randomBytes(8).toString('hex')+'.json');
  server.restoreBackup(file,safety);
  await teacherWindow.loadURL(origin);
  await dialog.showMessageBox(teacherWindow,{type:'info',message:'Copia restaurada',detail:'Copia anterior: '+safety});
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
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:'Aula',submenu:[
        {label:'Mostrar puesto docente',click:()=>teacherWindow?.focus()},
        {label:'Exportar copia del aula…',click:()=>exportClassroom().catch(showError)},
        {label:'Restaurar copia del aula…',click:()=>restoreClassroom().catch(showError)},
        {type:'separator'},{label:'Salir',role:'quit'}
      ]}
    ]));
    const folder = app.getPath('userData');
    mkdirSync(folder, { recursive: true });
    server = start({ config: accounts, statePath: join(folder, 'entregas.json'), desktop: true });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    origin = 'http://127.0.0.1:' + server.address().port;
    teacherWindow = await createWindow();
  }).catch(error => {
    showError(error);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => server?.close());
}
