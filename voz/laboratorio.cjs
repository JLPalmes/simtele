'use strict'
const {motor}=require('./motor.cjs')
const fs=require('node:fs')
const {join}=require('node:path')
const dir=join(__dirname,'../dist/voz')
const frases=['Buenos días, le llamo de teleasistencia. ¿Qué ha pasado?', 'No se levante todavía.', '¿Dónde le duele?', '¿Está sola?', 'He avisado a la ambulancia.', 'Me quedo aquí con usted.', 'Su hija Elena llegará a las cinco.', 'No he llamado al ciento doce.', '¿Qué le preocupa más ahora mismo?', '¿Puede abrir la puerta?']
const size=process.argv[2]||'base'
const m=motor(dir,size)
const datos=[]
if(m.detectar(new Float32Array(32000),true))throw Error('Silencio reconocido')
for(const [i,text] of frases.entries()){
  const voz=i%3===2?'davefx':'sharvard'
  const t=Date.now(),a=m.hablar(text,voz,i%3===1?1:0)
  const pcm=Float32Array.from({length:Math.floor(a.samples.length*16000/a.sampleRate)},(_,j)=>a.samples[Math.floor(j*a.sampleRate/16000)])
  const t1=Date.now(),vozDetectada=m.detectar(pcm,true)
  const transcripcion=m.escuchar(pcm)
  const fila={text,voz,vozDetectada,transcripcion,tts:t1-t,asr:Date.now()-t1,memoriaMB:Math.round(process.memoryUsage().rss/1048576)}
  datos.push(fila)
  console.log(fila)
  fs.writeFileSync(join(dir,'../laboratorio-'+size+'.json'),JSON.stringify(datos,null,2))
}
