// El servicio solo existe en el puente local de Alumno 3.
globalThis.vozLocal=(()=>{
 let inicioEspera=0
 function espera(activa){
   if(activa&&!inicioEspera){
     trackReal()
     inicioEspera=performance.now()
   }else if(!activa&&inicioEspera){
     const ahora=performance.now()
     if(turno)turno.esperaVozMs=(turno.esperaVozMs||0)+ahora-inicioEspera
     inicioEspera=0
     lastReal=ahora
   }
 }
 let disponible=false,contexto,entrada,salida,grabacion,turno,modo=false,ocupado=false
 let mensaje='Micrófono apagado',secuencia=0,voz=0,activada=false
 async function local(accion,body){
   const r=await fetch('/voz-local/'+accion,{method:'POST',body,signal:AbortSignal.timeout(46000)})
   if(!r.ok)throw Error('Voz local no disponible')
   return r.json()
 }
 if(!aula.libre&&location.hostname==='127.0.0.1'&&navigator.mediaDevices?.getUserMedia){
   local('estado').then(ok=>{disponible=ok===true;actualizar()}).catch(()=>{})
 }
 function vigente(){return live()===turno&&!s.finished&&!s.paused&&!s.teacherPaused&&!document.hidden}
 function estado(texto){mensaje=texto;actualizar()}
 function cortar(){
   espera(false)
   secuencia++
   grabacion?.disconnect()
   grabacion=null
   entrada?.getTracks().forEach(t=>t.stop())
   entrada=null
   salida?.stop()
   salida=null
   ocupado=false
 }
 function actualizar(){
   if(!disponible)return
   if(turno&&(!vigente()||dlg.open)){cortar();turno=null;mensaje='Micrófono apagado'}
   const form=$('#talk')
   if(!form)return
   if(!$('#voz3')){
     form.insertAdjacentHTML('afterend','<div id="voz3"><button type="button" id="micro3"></button> <select aria-label="Fin de intervención" id="modo3"><option>Manual</option><option>Al detectar silencio</option></select> <select aria-label="Voz de la persona" id="timbre3"><option>Voz 1</option><option>Voz 2</option><option>Voz 3</option></select> <button type="button" id="oir3">Escuchar</button> <button type="button" id="parar3">Parar</button> <span role="status" id="estado3"></span></div>')
     $('#modo3').selectedIndex=Number(modo)
     $('#modo3').onchange=e=>{modo=!!e.target.selectedIndex}
     $('#timbre3').selectedIndex=voz
     $('#timbre3').onchange=e=>{voz=e.target.selectedIndex}
     $('#micro3').onclick=()=>grabacion?terminar():iniciar()
     $('#oir3').onclick=()=>reproducir(live())
     $('#parar3').onclick=()=>{cortar();activada=false;estado('Voz detenida')}
   }
   $('#micro3').textContent=grabacion?'Transcribir':'Hablar'
   $('#micro3').disabled=ocupado||writing
   $('#modo3').disabled=!!grabacion||ocupado
   $('#oir3').disabled=!!grabacion||ocupado||writing
   $('#estado3').textContent=mensaje
 }
 async function audio(){
   contexto??=new AudioContext({sampleRate:16000})
   await contexto.resume()
 }
 let bloques=[],pendientes=[],procesando=false
 async function detectar(token){
   if(procesando||!modo)return
   procesando=true
   try{
     while(token===secuencia&&grabacion&&pendientes.length){
       if(await local('detectar',pendientes.shift())&&token===secuencia&&grabacion){terminar();break}
     }
   }catch{if(token===secuencia)estado('Pulse Transcribir para terminar')}
   finally{procesando=false}
 }
 async function iniciar(){
   cortar()
   turno=live()
   const token=secuencia
   ocupado=true
   estado('Preparando micrófono…')
   try{
     await audio()
     const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false})
     if(token!==secuencia||!vigente()){stream.getTracks().forEach(t=>t.stop());return}
     entrada=stream
     bloques=[];pendientes=[]
     grabacion=contexto.createScriptProcessor(4096,1,1)
     contexto.createMediaStreamSource(stream).connect(grabacion)
     grabacion.onaudioprocess=e=>{
       if(token!==secuencia||!grabacion)return
       const b=e.inputBuffer.getChannelData(0).slice()
       bloques.push(b)
       if(modo){pendientes.push(b);detectar(token)}
       if(bloques.length>=94)terminar()
     }
     grabacion.connect(contexto.destination)
     ocupado=false;activada=true;estado('Escuchando…')
   }catch{if(token===secuencia){cortar();estado('Compruebe el micrófono y su permiso')}}
 }
 async function terminar(){
   const datos=new Float32Array(bloques.length*4096)
   bloques.forEach((b,i)=>datos.set(b,i*4096))
   cortar()
   const token=secuencia
   if(!datos.length)return estado('No se ha detectado voz')
   ocupado=true;espera(true);estado('Transcribiendo…')
   try{
     const texto=await local('escuchar',datos)
     if(token!==secuencia)return
     if(!vigente()){cortar();return}
     ocupado=false
     espera(false)
     if(!texto)return estado('No se ha detectado voz')
     turno.dictados=(turno.dictados||0)+1
     turno.audioSegundos=(turno.audioSegundos||0)+datos.length/16000
     s.input=[s.input,texto].filter(Boolean).join(' ')
     $('#speech').value=s.input
     $('#speech').focus()
     estado('Revise el texto y pulse Enviar')
     save()
   }catch{if(token===secuencia){cortar();estado('No se pudo transcribir. Puede escribir.')}}
 }
 async function reproducir(a){
   const [autor,texto]=a?.chat.at(-1)||[]
   if(!disponible||a!==live()||autor!==a.person||!texto||texto.startsWith('['))return
   cortar();turno=a
   const token=secuencia
   ocupado=true;espera(true);estado('Preparando voz…')
   try{
     await audio()
     const r=await local('hablar',JSON.stringify({texto,voz}))
     if(token!==secuencia)return
     if(!vigente()){cortar();return}
     const pcm=new Float32Array(Uint8Array.from(atob(r.audio),c=>c.charCodeAt(0)).buffer)
     const buffer=contexto.createBuffer(1,pcm.length,r.sampleRate)
     buffer.copyToChannel(pcm,0)
     salida=contexto.createBufferSource()
     salida.buffer=buffer;salida.connect(contexto.destination)
     salida.onended=()=>{if(token===secuencia){salida=null;estado('Micrófono apagado')}}
     espera(false);salida.start();ocupado=false;estado('Reproduciendo…')
   }catch{if(token===secuencia){cortar();estado('Voz no disponible. Consulte el texto.')}}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cortar();mensaje='Micrófono apagado'}})
 window.addEventListener('pagehide',cortar)
 return {actualizar,esperando:()=>!!inicioEspera,antes(){if(disponible){cortar();mensaje='Micrófono apagado'}},respuesta(a){if(activada)reproducir(a)}}
})()
