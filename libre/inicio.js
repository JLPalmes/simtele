'use strict'
const catalogo=/*CATALOGO*/, plantilla=/*PUESTO*/
const $=id=>document.getElementById(id)
const porId=new Map(catalogo.map(c=>[c.id,c]))
const prefijo='simtele.libre2.v1.',formato='simtele-libre-2',version='2.0.0'
const perfiles=new Map(), originales=new Map(), pendientes=new Set()
const uid=()=>crypto.randomUUID()
const fecha=t=>new Date(t).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})
const vista=i=>i.guiada?'Guiada':'Autónoma'
const nombre=i=>porId.get(i.caso).title.replace('Puesto 2 · ','')
const orden=(a,b)=>b.fecha-a.fecha
const lista=()=>perfil.intentos.slice().sort(orden)
let perfil,activo,marco,token,restauracion,categoria='Todos',problema=''
function aviso(m=''){
 $('aviso').textContent=[problema,pendientes.size?'Sin guardado permanente. Exporta los perfiles pendientes antes de cerrar.':'',m].filter(Boolean).join(' ')
}
function guardar(p){
 const key=prefijo+p.id
 try{
  if(localStorage.getItem(key)!==(originales.get(p.id)??null))throw Error('conflicto')
  const texto=JSON.stringify(p)
  localStorage.setItem(key,texto)
  originales.set(p.id,texto)
  pendientes.delete(p.id)
  return true
 }catch(e){
  pendientes.add(p.id)
  if(e.message==='conflicto')problema='Otra pestaña modificó el perfil. Exporta este intento antes de recargar.'
  return false
 }
}
function comprobar(condicion,mensaje='Copia incompleta o dañada. El perfil actual sigue intacto.'){
 if(!condicion)throw Error(mensaje)
}
const objeto=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
function validarEstado(s,i){
 const c=porId.get(i.caso)
 comprobar(c&&objeto(s)&&s.variant===c.variant&&(s.bankId||null)===c.profile&&s.mode===vista(i))
 comprobar(Number.isFinite(s.t)&&s.t>=0&&[1,3,6,15,30].includes(s.speed))
 for(const key of ['people','tasks','queue','calls','log','events','jobs','issues','flags','news','notes','delayed','team'])comprobar(Array.isArray(s[key]))
 comprobar(s.people.length===112&&s.people.every((p,k)=>(k>=12&&p===null)||(objeto(p)&&p.id===k&&Array.isArray(p.contacts)&&typeof p.name==='string')))
 const persona=k=>Number.isInteger(k)&&k>=0&&k<s.people.length
 comprobar(s.p==null||persona(s.p))
 for(const x of [...s.calls,...s.tasks,...s.jobs,...s.queue])comprobar(objeto(x)&&persona(x.p))
 for(const [k,a] of s.calls.entries()){
  comprobar(a.id===k&&Array.isArray(a.chat)&&a.chat.every(t=>Array.isArray(t)&&t.length===2&&t.every(v=>typeof v==='string')))
  if(a.task!=null)comprobar(Number.isInteger(a.task)&&!!s.tasks[a.task])
 }
 for(const j of s.jobs)comprobar(Number.isInteger(j.call)&&!!s.calls[j.call])
 comprobar(!s.teacherPaused)
}
function validar(p){
 comprobar(objeto(p)&&typeof p.alias==='string'&&p.alias.trim()&&p.alias.length<=36&&Array.isArray(p.intentos))
 for(const i of p.intentos){
  comprobar(objeto(i)&&typeof i.guiada==='boolean'&&Number.isSafeInteger(i.fecha)&&i.fecha>0&&i.fecha<8640000000000000)
  validarEstado(i.state,i)
  if(i.state.reflexiones!=null)comprobar(Array.isArray(i.state.reflexiones)&&i.state.reflexiones.length===4&&i.state.reflexiones.every(x=>typeof x==='string'&&x.length<=1200))
  if(i.resultado){
   comprobar(i.state.finished&&objeto(i.resultado)&&['riesgos','otros','intervenciones'].every(k=>Number.isSafeInteger(i.resultado[k])&&i.resultado[k]>=0))
  }
 }
}
function leer(texto){
 return JSON.parse(texto,(k,v)=>{
  comprobar(!['__proto__','prototype','constructor'].includes(k))
  return v
 })
}
async function huella(datos){
 const bytes=new TextEncoder().encode(JSON.stringify(datos))
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
}
async function exportar(){
 try{
  const origen=perfil,instante=Date.now()
  const datos=JSON.parse(JSON.stringify({alias:perfil.alias,intentos:perfil.intentos}))
  const copia={formato,esquema:1,version,fecha:new Date().toISOString(),datos,huella:await huella(datos)}
  const blob=new Blob([JSON.stringify(copia)],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='SIMTELE-Libre2-'+datos.alias.replace(/[^a-z0-9_-]/gi,'_')+'-'+Date.now()+'.json'
  a.click()
  origen.exportada=instante
  guardar(origen)
  estadoCopia();aviso('Comprueba que se ha descargado el archivo JSON.')
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{alert('No se pudo generar la copia. Mantén abierta la práctica.')}
}
async function importar(file){
 if(!file)return
 try{
  comprobar(file.size<=32*1024*1024,'La copia supera los 32 MB. Conserva el archivo original.')
  const c=leer(await file.text())
  comprobar(c?.format!=='simtele-prototipo','Esta copia pertenece a la serie 1. Ábrela con la versión original.')
  comprobar(c?.formato===formato&&c.esquema===1&&[version,'2.0.0-rc.4','2.0.0-rc.3','2.0.0-rc.2','2.0.0-rc.1','2.0.0-pl.16','2.0.0-pl.15','2.0.0-beta.1'].includes(c.version),'Formato o versión incompatible. Selecciona una copia de la Beta 1, PL-15, PL-16, RC1, RC2, RC3, RC4 o 2.0.0.')
  comprobar(c.huella===await huella(c.datos),'La copia está dañada o se ha modificado. No se ha restaurado.')
  validar(c.datos)
  alta(c.datos)
 }catch(e){aviso(e instanceof SyntaxError?'El archivo no contiene una copia JSON válida.':e.message)}
}
function alta(datos=null){
 restauracion=datos
 $('titulo').textContent=datos?'Restaurar en un perfil nuevo':'Nuevo perfil'
 $('nota').textContent=datos?datos.intentos.length+' intentos de '+datos.alias+'. Los perfiles actuales se conservarán.':'Usa un alias sin datos personales. No es una cuenta protegida.'
 $('aceptar').textContent=datos?'Restaurar perfil':'Crear perfil'
 $('alias').value=datos?datos.alias.slice(0,27)+' · copia':''
 $('error').textContent=''
 $('dialogo').showModal()
 $('alias').focus()
}
$('alta').onsubmit=e=>{
 e.preventDefault()
 const alias=$('alias').value.trim().normalize('NFC')
 if(!alias||Array.from(perfiles.values()).some(p=>p.alias.toLowerCase()===alias.toLowerCase())){
  $('error').textContent='Escribe un alias diferente.';return
 }
 const nuevo={id:uid(),alias,intentos:restauracion?.intentos||[]}
 guardar(nuevo)
 perfiles.set(nuevo.id,nuevo)
 $('dialogo').close()
 elegir(nuevo.id)
 aviso(restauracion?'Copia abierta en un perfil independiente.':'')
}
function elegir(id){
 perfil=perfiles.get(id)
 $('perfil').replaceChildren(...Array.from(perfiles.values(),p=>new Option(p.alias,p.id)))
 $('perfil').value=id
 try{localStorage.setItem('simtele.libre2.activo',id)}catch{}
 $('filtro').replaceChildren()
 refrescar()
}
function cargar(){
 let elegido
 try{
  elegido=localStorage.getItem('simtele.libre2.activo')
  for(const key of Object.keys(localStorage).filter(k=>k.startsWith(prefijo))){
   try{
    const texto=localStorage.getItem(key),p=leer(texto)
    validar(p)
    comprobar(key===prefijo+p.id)
    perfiles.set(p.id,p);originales.set(p.id,texto)
   }catch{problema='Se encontró un perfil ilegible. Se ha conservado sin modificar.'}
  }
 }catch{problema='El navegador bloquea el almacenamiento local.'}
 if(!perfiles.size){
  const p={id:uid(),alias:'Práctica personal',intentos:[]}
  perfiles.set(p.id,p);guardar(p)
 }
 elegir(perfiles.has(elegido)?elegido:perfiles.keys().next().value)
}
function nodo(tag,texto){
 const n=document.createElement(tag);n.textContent=texto;return n
}
function fila(i){
 const a=document.createElement('article'),titulo=nodo('b',nombre(i))
 const boton=nodo('button',i.resultado?'Ver resultado':'Continuar')
 boton.className='push';boton.onclick=()=>abrir(i)
 const linea=nodo('div','');linea.className='line'
 linea.append(nodo('small',vista(i)+' · '+fecha(i.fecha)),boton)
 a.append(titulo,linea)
 if(i.resultado){
  const r=i.resultado
  a.append(nodo('small',r.intervenciones+' intervenciones · '+r.riesgos+' riesgos · '+r.otros+' aspectos para revisar'))
 }
 return a
}
const grupo=i=>i.caso+'-'+vista(i)
function historial(){
 const items=lista().filter(i=>i.resultado&&(!$('filtro').value||grupo(i)===$('filtro').value))
 $('historia').replaceChildren(...items.map(fila))
 const actual=items[0],anterior=items.slice(1).find(i=>grupo(i)===grupo(actual))
 let msg='Revisa el turno, abre Autoevaluación y guarda tu primer resultado.'
 if(actual){
  msg=nombre(actual)+' · '+vista(actual)+'. '
  if(anterior){
   const a=anterior.resultado,b=actual.resultado
   if(a.criterio!==b.criterio)msg+='Los criterios han cambiado. Revisa las evidencias de ambos intentos antes de comparar sus resultados.'
   else msg+='Penúltimo → último intento. Riesgos '+a.riesgos+' → '+b.riesgos+' · Otros aspectos '+a.otros+' → '+b.otros+' · Intervenciones '+a.intervenciones+' → '+b.intervenciones+'. Compara las evidencias y el trabajo realizado. No es una nota.'
  }else msg+='Repite este ejercicio en la misma modalidad para comparar resultados.'
 }
 $('progreso').textContent=msg
}
function refrescar(){
 const items=lista(),curso=items.filter(i=>!i.resultado)
 $('cantidad').textContent=curso.length
 $('lista').replaceChildren(...curso.map(fila))
 if(!curso.length)$('lista').append(nodo('p','Aquí podrás retomar los intentos que dejes a medias.'))
 const filtro=$('filtro'),prev=filtro.value
 const opciones=new Map(items.filter(i=>i.resultado).map(i=>[grupo(i),nombre(i)+' · '+vista(i)]))
 filtro.replaceChildren(new Option('Todos los resultados',''),...Array.from(opciones,([k,v])=>new Option(v,k)))
 if(opciones.has(prev))filtro.value=prev
 historial();aviso();estadoCopia();buscar();progresoIndividual(items)
}
function estadoCopia(){
 const ultimo=perfil.exportada||0
 const cambios=perfil.intentos.filter(i=>i.fecha>ultimo)
 const recordar=cambios.length&&(cambios.length>=5||Date.now()-ultimo>=7*86400000)
 const falta=pendientes.has(perfil.id)
 $('guardado').classList.toggle('warn',!!(falta||recordar))
 $('guardado').textContent=(falta?'Sin guardado permanente. Exporta antes de cerrar.':'Guardado en este navegador.')+
  (ultimo?' Última exportación solicitada el '+fecha(ultimo)+'.':' Sin exportaciones en este navegador.')+
  (recordar?' Conviene hacer una copia ahora.':'')
}
const areas=[...new Set(catalogo.flatMap(c=>c.areas))]
for(const [id,opciones] of Object.entries({nivel:['Inicial','Intermedia','Avanzada'],area:areas,situacion:['Pendiente','En curso','Realizado']})){
 $(id).replaceChildren(new Option('Todas las opciones',''),...opciones.map(x=>new Option(x,x)))
 $(id).onchange=buscar
}
function progresoIndividual(items){
 const hechos=items.filter(i=>i.resultado)
 const total=new Set(hechos.map(i=>i.caso)).size
 $('recuento').textContent=total+' de '+catalogo.length+' ejercicios realizados · '+(catalogo.length-total)+' por completar. Las rectificaciones se muestran en cada informe.'
 $('competencias').replaceChildren()
 for(const area of areas){
  const serie=hechos.map(i=>i.resultado.evidencias?.[area]).filter(x=>['Acierto','Revisar','Rectificado'].includes(x)).slice(0,3)
  const revisar=serie.filter(x=>x==='Revisar').length
  const nivel=serie.length<2?'Sin datos suficientes':revisar>=2?'Necesita refuerzo':serie.every(x=>x==='Acierto')?'Consolidada':'En progreso'
  const li=nodo('li','')
  li.append(nodo('b',area),nodo('span',nivel),nodo('small',serie.reverse().join(' → ')))
  if(nivel!=='Consolidada'){
   const prioridad={'Presentación':'ESC-4-01','Escucha activa':'ESC-3-01','Recogida de información':'ESC-1-01','Valoración de alarmas':'ESC-4-02','Movilización de recursos':'ESC-1-02','Objetivo de agenda':'ESC-6-03','Registro de actuaciones':'ESC-4-03','Cierre':'ESC-6-02'}
   const sugerido=catalogo.find(c=>c.profile===prioridad[area])||catalogo.find(c=>c.areas.includes(area))
   const b=nodo('button','Practicar · '+sugerido.title.replace('Puesto 2 · ',''))
   b.onclick=()=>{
    $('tipos').firstChild.click()
    $('buscar').value=$('nivel').value=$('situacion').value=''
    $('area').value=area;buscar();$('caso').value=sugerido.id;$('caso').focus()
   }
   li.append(b)
  }
  $('competencias').append(li)
 }
}
function buscar(){
 const normal=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const q=normal($('buscar').value.trim())
 const estado=c=>{
  const intentos=perfil.intentos.filter(i=>i.caso===c.id)
  return intentos.some(i=>!i.resultado)?'En curso':intentos.length?'Realizado':'Pendiente'
 }
 const filas=catalogo.filter(c=>(!$('nivel').value||$('nivel').value===c.nivel)&&(!$('area').value||c.areas.includes($('area').value))&&(!$('situacion').value||estado(c)===$('situacion').value)).filter(c=>(categoria==='Todos'||categoria===c.tipo)&&normal(c.title+' '+c.id).includes(q))
 const id=$('caso').value
 $('coincidencias').textContent=filas.length+' ejercicios disponibles'
 $('caso').replaceChildren(...filas.map(c=>new Option(c.title+' · '+estado(c)+' · '+c.nivel,c.id)))
 if(filas.some(c=>c.id===id))$('caso').value=id
 if(!filas.length)$('caso').add(new Option('No hay coincidencias',''))
 $('empezar').disabled=!filas.length
}
for(const tipo of ['Todos','Turnos','Alarmas','Agendas']){
 const b=nodo('button',tipo+' · '+catalogo.filter(c=>tipo==='Todos'||tipo===c.tipo).length)
 b.setAttribute('aria-pressed',tipo===categoria)
 b.onclick=()=>{
  categoria=tipo
  for(const t of $('tipos').children)t.setAttribute('aria-pressed',t===b)
  buscar()
 }
 $('tipos').append(b)
}
$('buscar').oninput=buscar
$('modo').onchange=()=>$('pista').textContent=document.querySelector('[value=guiada]').checked?'Recibe indicaciones durante la práctica.':'Gestiona el turno por tu cuenta y revisa tus decisiones al final.'
$('modo').onchange()
$('perfil').onchange=e=>elegir(e.target.value)
$('filtro').onchange=historial
$('nuevo').onclick=()=>alta()
$('cancelar').onclick=()=>$('dialogo').close()
$('exportar').onclick=exportar
$('importar').onclick=()=>$('archivo').click()
$('archivo').onchange=e=>{importar(e.target.files[0]);e.target.value=''}
$('empezar').onclick=()=>abrir({caso:$('caso').value,guiada:document.querySelector('[value=guiada]').checked,fecha:Date.now()})
function abrir(i){
 if(!Number.isInteger(i.estilo)||i.estilo<0||i.estilo>5)i.estilo=perfil.intentos.filter(x=>x!==i&&x.caso===i.caso).length%6
 activo=i
 token=uid()
 const opciones={...porId.get(i.caso),libre:true,anterior:!!i.resultado&&i.resultado.criterio!==16,estilo:i.estilo,guided:i.guiada,token,archivado:!!i.resultado}
 if(i.state)opciones.draft={state:i.state}
 $('inicio').hidden=true
 $('sesion').hidden=false
 $('actual').textContent=perfil.alias+' · '+nombre(i)+' · '+vista(i)
 $('estado').textContent='Abriendo…'
 marco=document.createElement('iframe')
 marco.title='Puesto de práctica'
 marco.setAttribute('sandbox','allow-scripts allow-downloads allow-forms')
 marco.srcdoc=plantilla.replace('/*DATOS*/',()=>JSON.stringify(opciones).replaceAll('<','\\u003c'))
 $('sesion').append(marco)
}
function mandar(tipo,texto=''){marco.contentWindow.postMessage({token,tipo,texto},'*')}
function salir(){
 marco.remove();marco=null;activo=null;token=null
 $('sesion').hidden=true
 $('inicio').hidden=false
 refrescar()
 $('empezar').focus({preventScroll:true})
}
$('salir').onclick=()=>activo.resultado?salir():mandar('salir')
$('copia').onclick=()=>activo.resultado?exportar():mandar('copia')
addEventListener('message',e=>{
 if(!marco||e.source!==marco.contentWindow||e.data?.token!==token)return
 const {tipo,state,resultado}=e.data
 if(tipo==='pendiente'){
  if(confirm('Hay un formulario sin confirmar. ¿Quieres salir sin completarlo?'))mandar('confirmado')
  return
 }
 if(tipo==='error'){
  salir();aviso('No se pudo abrir esta práctica. El intento anterior se conserva.');return
 }
 if(activo.resultado){$('estado').textContent='Resultado guardado';return}
 if(!['guardar','archivar','copia','salir'].includes(tipo))return
 try{
  const snapshot=leer(state)
  validarEstado(snapshot,activo)
  if(tipo==='archivar'){
   comprobar(snapshot.finished&&resultado)
   activo.resultado=resultado
  }
  if(!activo.state)perfil.intentos.push(activo)
  activo.state=snapshot;activo.fecha=Date.now()
  const ok=guardar(perfil)
  $('estado').textContent=ok?'Guardado local':'Sin guardado · Exporta una copia'
  $('estado').classList.toggle('warn',!ok)
  mandar('estado',ok?'Práctica libre':'Sin guardado')
  if(tipo==='copia')exportar()
  if(tipo==='salir'||tipo==='archivar'){
   salir()
   if(tipo==='archivar')aviso('Resultado añadido al historial.')
  }
 }catch{
  $('estado').textContent='Error al guardar. Se conserva el último estado válido.'
  $('estado').classList.add('warn')
  if(tipo==='salir'&&confirm('No se ha podido guardar el último cambio. ¿Salir sin ese cambio?'))salir()
 }
})
addEventListener('beforeunload',event=>{
 if(pendientes.size||activo&&!activo.resultado){event.preventDefault();event.returnValue=true}
})
cargar()
