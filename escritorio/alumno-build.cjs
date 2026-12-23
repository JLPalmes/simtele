'use strict';

const { build } = require('../package.json');

module.exports = {
  ...build,
  appId: 'es.jlpalmes.simtele3.alumno',
  productName: 'SIMTELE 3 Alumno',
  extraMetadata: { name: 'simtele3-alumno', productName: 'SIMTELE 3 Alumno', main: 'escritorio/alumno-main.cjs' },
  directories: { output: 'dist/alumno' },
  files: ['LICENSE', 'escritorio/alumno-main.cjs', 'escritorio/menu-mac.cjs', 'escritorio/acceso-alumno.html', 'escritorio/alumno.cjs','escritorio/voz.cjs'],
  extraResources:[
    {from:'voz',to:'voz',filter:['motor.cjs','proceso.cjs']},
    ...['sherpa-onnx-node','sherpa-onnx-'+(process.platform==='win32'?'win':process.platform)+'-'+process.arch].map(nombre=>({from:'voz/node_modules/'+nombre,to:'voz/node_modules/'+nombre,filter:['**/*']})),
    {from:'dist/voz',to:'modelos',filter:['silero_vad.onnx','sherpa-onnx-whisper-base/*.int8.onnx','sherpa-onnx-whisper-base/base-tokens.txt','vits-piper-es_ES-*-int8/**/*']}
  ],
  nsis: {
    ...build.nsis,
    artifactName: 'SIMTELE-Alumno-${version}-Windows-x64.exe'
  }
};
