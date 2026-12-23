'use strict'
const {motor}=require('./motor.cjs')
const m=motor(process.argv[2])
process.on('message',({id,accion,datos})=>{
  try{
    let valor
    if(accion==='hablar'){
      const {texto,voz}=datos
      const {samples,sampleRate}=m.hablar(texto,voz===2?'davefx':'sharvard',voz===1?1:0)
      valor={audio:Buffer.from(samples.buffer,samples.byteOffset,samples.byteLength).toString('base64'),sampleRate}
    }else{
      const b=Buffer.from(datos,'base64')
      const audio=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))
      if(accion==='detectar')valor=m.detectar(audio)
      if(accion==='escuchar'){
        m.detectar(new Float32Array(512),true)
        valor=m.detectar(audio,true)?m.escuchar(audio):''
      }
    }
    process.send({id,valor})
  }catch{process.send({id,error:true})}
})
