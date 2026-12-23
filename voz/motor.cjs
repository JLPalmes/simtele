'use strict'
const {join}=require('node:path')
const sherpa=require('sherpa-onnx-node')
const sampleRate=16000
function motor(dir,tamano='base',numThreads=2){
  const cpu={provider:'cpu',numThreads,debug:0}
  const ruta=join(dir,'sherpa-onnx-whisper-'+tamano,tamano)
  let asr,vad
  const voces=new Map()
  function hablar(text,voz='sharvard',sid=0,speed=1){
    const nombre='es_ES-'+voz+'-medium'
    const base=join(dir,'vits-piper-'+nombre+'-int8')
    if(!voces.has(voz)){
      const vits={model:join(base,nombre+'.onnx'),tokens:join(base,'tokens.txt'),dataDir:join(base,'espeak-ng-data')}
      voces.set(voz,new sherpa.OfflineTts({model:{...cpu,vits}}))
    }
    return voces.get(voz).generate({text,sid,speed,enableExternalBuffer:false})
  }
  function escuchar(samples){
    const whisper={encoder:ruta+'-encoder.int8.onnx',decoder:ruta+'-decoder.int8.onnx',language:'es',task:'transcribe'}
    asr??=new sherpa.OfflineRecognizer({featConfig:{sampleRate,featureDim:80},
      modelConfig:{...cpu,whisper,tokens:ruta+'-tokens.txt',modelType:'whisper'}})
    const stream=asr.createStream()
    stream.acceptWaveform({samples,sampleRate})
    asr.decode(stream)
    return asr.getResult(stream).text.trim()
  }
  function detectar(samples,fin=false){
    vad??=new sherpa.Vad({sileroVad:{model:join(dir,'silero_vad.onnx'),threshold:0.5,
      minSilenceDuration:0.65,minSpeechDuration:0.18,maxSpeechDuration:24,windowSize:512},
      sampleRate,numThreads:1,provider:'cpu'},30)
    for(let i=0;i<samples.length;i+=512)vad.acceptWaveform(samples.subarray(i,i+512))
    if(fin)vad.flush()
    const hayVoz=!vad.isEmpty()
    if(fin||hayVoz){vad.clear();vad.reset()}
    return hayVoz
  }
  return {hablar,escuchar,detectar}
}
module.exports={motor}
