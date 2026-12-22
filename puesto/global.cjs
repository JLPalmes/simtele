'use strict';
// Un hallazgo conserva todas sus evidencias. La clave solo existe dentro de
// una intervención y nunca se comparte entre dos alarmas del mismo titular.
const areas=['Comunicación','Protocolos','Decisiones','Documentación','Continuidad asistencial'];
const dimension={
  Recepción:1,Exploración:1,Comprobación:1,Bienestar:1,Valoración:2,Decisiones:2,
  Movilización:2,Acceso:4,Continuidad:4,Seguimiento:4,Agenda:4,
  Comunicación:0,Documentación:3,Cierre:3
};
function balance(final){
  const puntos=new Map(),evidencias=areas.map(()=>new Set()),correcciones=new Set();
  function observar(area,texto){
    const i=dimension[area];
    if(i!=null&&texto)evidencias[i].add(texto);
  }
  function anotar(area,clave,texto,riesgo=false){
    const indice=dimension[area]??1;
    const id=indice+'/'+clave;
    if(!puntos.has(id))puntos.set(id,{area:areas[indice],critico:false,datos:new Set()});
    const p=puntos.get(id);
    p.critico ||= Boolean(final&&riesgo);
    p.datos.add(texto);
  }
  function cerrar(){
    const puntosOrdenados=[...puntos.values()].map(({area,critico,datos})=>({area,critico,datos:[...datos]}));
    return {puntos:puntosOrdenados,correcciones:[...correcciones],evidencias:evidencias.map(e=>[...e])};
  }
  return {observar,anotar,corregir:txt=>correcciones.add(txt),cerrar};
}
function globalTurno(grupos,final){
  const filas=areas.map(area=>({area,observadas:[],puntos:[]}));
  const rectificaciones=[],criticos=[];
  for(const g of grupos){
    const id=g.titulo.split(' · ')[0];
    const b=g.balance;
    for(const [i,datos] of b.evidencias.entries())if(datos.length)filas[i].observadas.push(id+' · '+datos[0]);
    for(const p of b.puntos){
      const linea=id+' · '+p.datos.join(' / ');
      const destino=filas.find(f=>f.area===p.area);
      destino.puntos.push({critico:p.critico,linea});
      if(p.critico)criticos.push(linea);
    }
    for(const texto of b.correcciones)rectificaciones.push(id+' · '+texto);
  }
  const total=filas.reduce((n,f)=>n+f.puntos.length,0);
  const titulo=final?'Evaluación global del turno':'Evaluación provisional del turno';
  const resumen=final?'Riesgos críticos para contrastar · '+criticos.length+' · Otros aspectos para revisar · '+(total-criticos.length)+'.':
    'Práctica en curso. Las actuaciones pendientes pueden completarse.';
  const guia='Cada hallazgo se cuenta una vez por actuación. La revisión crítica señala riesgo expresado sin respuesta asistencial confirmada. Las rectificaciones y los intentos impedidos se revisan aparte. El docente decide la valoración con la rúbrica.';
  const lineas=filas.map(f=>{
    const revisar=f.puntos.filter(p=>!p.critico).map(p=>p.linea);
    const n=f.puntos.length-revisar.length;
    return {area:f.area,filas:[...(n?['Riesgos ya señalados arriba · '+n]:[]),...revisar,
      ...f.observadas.map(e=>'Evidencia · '+e),
      ...(!f.puntos.length&&!f.observadas.length?['Sin evidencia suficiente para valorar.']:[])]};
  });
  return {titulo,resumen,guia,criticos,lineas,rectificaciones};
}
function secciones(v){
  return [{area:v.titulo,filas:[v.resumen,v.guia]},
    ...(v.criticos.length?[{area:'Riesgos críticos para contrastar',filas:v.criticos}]:[]),
    ...v.lineas,...(v.rectificaciones.length?[{area:'Rectificaciones',filas:v.rectificaciones}]:[])];
}
module.exports={balance,globalTurno,secciones};
