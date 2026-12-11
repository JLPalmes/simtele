'use strict';

const { mkdirSync, readFileSync, writeFileSync, unlinkSync } = require('node:fs');
const { randomBytes, scryptSync } = require('node:crypto');
const { join } = require('node:path');
const { homedir } = require('node:os');
const { start } = require('./server.cjs');

const aliases = { docente: 'docente', 'alumno-a': 'alumno', 'alumno-b': 'alumno' };

function openLocalData(folder) {
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const accountsPath = join(folder, 'cuentas.json');
  const statePath = join(folder, 'entregas.json');
  try {
    return { config: JSON.parse(readFileSync(accountsPath, 'utf8')), statePath };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const passwords = Object.fromEntries(Object.keys(aliases).map(alias => [alias, randomBytes(12).toString('base64url')]));
  const config = Object.fromEntries(Object.entries(aliases).map(([alias, role]) => {
    const salt = randomBytes(16).toString('hex');
    return [alias, { role, salt, hash: scryptSync(passwords[alias], salt, 64).toString('hex') }];
  }));
  writeFileSync(accountsPath, JSON.stringify(config, null, 2), { mode: 0o600, flag: 'wx' });
  return { config, statePath, passwords, accountsPath };
}

function launch(folder, port = 8787) {
  const local = openLocalData(folder);
  const server = start({ config: local.config, statePath: local.statePath });
  server.once('error', error => {
    if (local.passwords) unlinkSync(local.accountsPath);
    console.error(error.code === 'EADDRINUSE' ?
      'SIMTELE no pudo iniciar: el puerto local está ocupado. Cierra la otra ventana de SIMTELE y vuelve a abrirlo.' :
      'SIMTELE no pudo iniciar: '+error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    if (local.passwords) {
      console.log('Cuentas de prueba. Guarda estas claves ahora. Solo se muestran en este primer inicio.');
      for (const [alias, password] of Object.entries(local.passwords)) console.log(alias+'    '+password);
      console.log('');
    }
    console.log('SIMTELE Aula abierto en http://127.0.0.1:'+server.address().port);
    console.log('Mantén abierta esta ventana mientras dure la prueba. Ciérrala al terminar.');
  });
  return server;
}

if (require.main === module) {
  const root = process.platform === 'win32' ? process.env.LOCALAPPDATA : join(homedir(), 'Library', 'Application Support');
  if (!root) throw new Error('No se encontró la carpeta de datos del usuario.');
  launch(join(root, 'SIMTELE-Aula'));
}
module.exports = { openLocalData };
