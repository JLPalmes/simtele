'use strict';

const { build } = require('../package.json');

module.exports = {
  ...build,
  appId: 'es.jlpalmes.simtele.alumno',
  productName: 'SIMTELE Alumno',
  extraMetadata: { name: 'simtele-alumno', productName: 'SIMTELE Alumno', main: 'escritorio/alumno-main.cjs' },
  directories: { output: 'dist/alumno' },
  files: ['LICENSE', 'escritorio/alumno-main.cjs', 'escritorio/alumno.cjs'],
  nsis: {
    ...build.nsis,
    artifactName: 'SIMTELE-Alumno-${version}-Windows-x64.exe'
  }
};
