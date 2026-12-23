'use strict'
const {fork}=require('node:child_process')
const {join}=require('node:path')
const {existsSync}=require('node:fs')

// Proceso aislado por puesto. Nunca reenviar el audio al aula.
function servicio(dir,modelos){
  let proceso,id=0
  const peticiones=new Map()
  function cerrar(){
    proceso?.kill()
    proceso=null
    for(const p of peticiones.values())p(null)
    peticiones.clear()
  }
  function ejecutar(accion,datos){
    if(!proceso){
      const hijo=fork(join(dir,'proceso.cjs'),[modelos],{
        env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},windowsHide:true})
      proceso=hijo
      hijo.on('message',m=>peticiones.get(m.id)?.(m.error?null:m.valor))
      for(const evento of ['error','exit'])hijo.once(evento,()=>{if(proceso===hijo)cerrar()})
    }
    return new Promise(resolve=>{
      const clave=++id
      const timer=setTimeout(cerrar,45000)
      peticiones.set(clave,v=>{clearTimeout(timer);peticiones.delete(clave);resolve(v)})
      proceso.send({id:clave,accion,datos})
    })
  }
  async function atender(req,res){
    try{
      const accion=req.url.slice('/voz-local/'.length)
      if(req.method!=='POST'||req.headers.origin!=='http://127.0.0.1:'+req.socket.localPort||
        !['estado','detectar','escuchar','hablar'].includes(accion))return res.writeHead(403).end()
      if(!existsSync(join(modelos,'silero_vad.onnx'))||peticiones.size>=4)return res.writeHead(503).end()
      if(accion==='estado')return res.end('true')
      const limite=accion==='hablar'?4096:accion==='detectar'?65536:16000*4*26
      const bytes=Number(req.headers['content-length'])
      if(!Number.isInteger(bytes)||bytes<=0||bytes>limite)return res.writeHead(413).end()
      const partes=[]
      for await(const parte of req)partes.push(parte)
      const b=Buffer.concat(partes)
      let datos
      if(accion==='hablar'){
        datos=JSON.parse(b.toString())
        if(typeof datos.texto!=='string'||datos.texto.length>650||![0,1,2].includes(datos.voz))throw Error()
      }else{
        if(b.length%4)throw Error()
        datos=b.toString('base64')
      }
      const valor=await ejecutar(accion,datos)
      if(valor==null)return res.writeHead(503).end()
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify(valor))
    }catch{res.writeHead(400).end()}
  }
  return {atender,cerrar}
}
module.exports={servicio}
