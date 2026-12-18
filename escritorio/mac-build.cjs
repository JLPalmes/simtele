'use strict';

const edition = process.env.EDITION;
if (!['Docente','Alumno'].includes(edition)) throw Error('Indica la edición de SIMTELE.');
const base = edition==='Alumno' ? require('./alumno-build.cjs') : require('../package.json').build;

module.exports = {
  ...base,
  directories: {output:'dist/mac-'+edition},
  mac: {
    category:'public.app-category.education',
    identity:null,
    extendInfo:{
      CFBundleDevelopmentRegion:'es',
      CFBundleLocalizations:['es'],
      NSMicrophoneUsageDescription:'SIMTELE utiliza el micrófono para las prácticas de voz del aula.',
      NSLocalNetworkUsageDescription:'SIMTELE conecta los puestos Docente y Alumno en la red local del aula.',
      NSAudioCaptureUsageDescription:'SIMTELE utiliza el audio en las prácticas de voz del aula.'
    }
  }
};
