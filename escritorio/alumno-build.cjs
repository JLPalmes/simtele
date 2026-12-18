'use strict';

const { build } = require('../package.json');

module.exports = {
  ...build,
  appId: 'es.jlpalmes.simtele2.alumno',
  productName: 'SIMTELE 2 Alumno',
  extraMetadata: { name: 'simtele-alumno', productName: 'SIMTELE 2 Alumno', main: 'escritorio/alumno-main.cjs' },
  directories: { output: 'dist/alumno' },
  files: ['LICENSE', 'escritorio/alumno-main.cjs', 'escritorio/menu-mac.cjs', 'escritorio/acceso-alumno.html', 'escritorio/alumno.cjs'],
  nsis: {
    ...build.nsis,
    artifactName: 'SIMTELE-Alumno-${version}-Windows-x64.exe'
  }
};
