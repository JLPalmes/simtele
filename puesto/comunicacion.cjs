'use strict';
// Análisis docente de texto. No modifica la nota, la ficha ni la simulación.
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const list=x=>Array.isArray(x)?x:[];
const guia='Orientaciones para contrastar con el diálogo guardado. Sin puntuación automática. El texto no permite medir pausas ni interrupciones de voz.';
const destinos=[
  [/\b112\b|emergencias/,'112'],
  [/unidad movil|um-02/,'UM-02'],
  [/bomberos/,'Bomberos'],
  [/servicio tecnico|tecnicos/,'Servicio técnico'],
  [/\b(?:hija|hijo|madre|padre|hermana|hermano|contacto|elena)\b/,'Contacto']
];
function gestion(a,s,objetivo,q){
  if(!Number.isInteger(a.id)||!Number.isInteger(a.p))return null;
  if(objetivo==='Contacto'){
    const vinculo=q.match(/\b(hija|hijo|madre|padre|hermana|hermano|elena)\b/)?.[1];
    const c=list(s.calls).find(c=>{
      if(!c||c.p!==a.p||c.contact==null||!(c.returnTo===a.id||c.familyCase===a.id))return false;
      const ficha=s.people?.[a.p]?.contacts?.[c.contact];
      // El borrador omite las fichas del banco que no han cambiado.
      const contactos=s.people?.[a.p]==null&&a.p>=12?require('./banco.json').people[a.p-12]?.contacts:null;
      const rol=ficha?.role||contactos?.find(([,nombre])=>nombre===c.person)?.[0];
      const nombre=norm(c.person||ficha?.name).split(' ')[0];
      if(vinculo&&vinculo!==nombre&&norm(rol).split(' ')[0]!==vinculo)return false;
      return ['Aviso','Solicitar desplazamiento'].includes(c.source)&&c.spoken&&!c.ringing&&
        list(c.chat).some(par=>par?.[0]===c.person&&par[1]);
    });
    return c&&[c.code,c.source,c.person].join(' · ');
  }
  const j=list(s.jobs).find(j=>j&&j.p===a.p&&j.call===a.id&&j.kind===objetivo);
  return j&&[j.kind,j.state].join(' · ');
}
function acompana(q){
  // Conservar un ofrecimiento válido aunque otra frase describa un problema de audio.
  return q.split(/[.!?,;]+/).some(parte=>{
    const frase=parte.trim();
    if(/\b(?:no|nunca|tampoco|ni)\b/.test(frase))return /^(?:no hay prisa|no tenga prisa|no hace falta que se de prisa)$/.test(frase);
    return /\b(?:sin prisas?|tomese (?:su |el )?tiempo|a su ritmo|cuando pueda|puedo esperar|(?:me quedo|estoy|sigo|continuo|voy a seguir|seguire) (?:aqui |al habla |en linea |hablando )?con usted|(?:le|la|lo) (?:sigo escuchando|estoy escuchando|escucho)|entiendo (?:su (?:miedo|preocupacion|angustia)|como se siente)|comprendo (?:su (?:miedo|preocupacion|angustia)|como se siente)|puede hablar (?:despacio|con calma))\b/.test(frase)
      && !/escucho (?:mal|fatal|a ratos|muy bajo)|dejo de escuchar|sin escuchar/.test(frase);
  });
}
function presenta(q){
  const inicio=q.split('¿')[0];
  const identidad=/\b(?:soy|me llamo|le habla|mi nombre es)\s+(?!(?:de|del|la central|el servicio|teleasistencia)\b)[a-z]/;
  return identidad.test(inicio)&&/\b(?:tele\s*asistencia|central)\b/.test(inicio)&&!/\bno (?:soy|me llamo|le habla)|no (?:es|somos) (?:la )?central/.test(inicio);
}
function evaluar(a,s){
  if(!a||a.automatic||a.contact!=null||a.tech)return [];
  const notas=[],promesas=new Map();
  let previa,ultimo,numero=0;
  for(const par of list(a.chat)){
    if(!Array.isArray(par)||typeof par[1]!=='string')continue;
    const [actor,texto]=par,q=norm(texto);
    if(actor!=='Puesto 04'){
      previa=actor===a.person||actor==='Canal'?{q,texto}:null;
      continue;
    }
    const turno=++numero;
    function anotar(tipo,tema,pauta,contexto){
      const nota={tipo,tema,pauta,turno,texto,contexto};
      notas.push(nota);
      return nota;
    }
    const disculpa=/\b(perdon|perdone|disculpe|rectifico|me equivoque|me he equivocado|lo siento|me corrijo)\b/.test(q);
    const apoyo=acompana(q);
    const presion=/(?:dese prisa|espabile|no tengo (?:tiempo|todo el dia)|vaya al grano|termine ya|(?:hable|conteste|responda) mas rapido|^(?:a ver,? )?mas rapido|deje de llorar|no exagere|no es para tanto)/.test(q)&&!/(?:no se de prisa|no hace falta que se de prisa|no hace falta.*(?:rapido|prisa)|no tengo tiempo que perder)/.test(q);
    if(turno===1&&presenta(q))
      anotar('Acertado','Presentación','Se identifica y menciona el servicio.');
    if(disculpa&&ultimo&&turno-ultimo.turno<=2&&!presion&&
       (ultimo.tema!=='Seguridad sin confirmar'||/rectifico|me corrijo|no puedo (?:asegurar|garantizar|confirmar)/.test(q))){
      ultimo.revision={turno,texto};
      ultimo=null;
    }
    if(presion){
      const pide=previa&&/espere|momento|despacio|no puedo tan|una (?:cosa|pregunta) cada vez/.test(previa.q);
      ultimo=anotar('Revisar',pide?'Petición de pausa':'Presión o minimización',pide?'Comprueba cómo respondió a la petición de tiempo.':'Valora si la expresión dificulta que la persona explique lo ocurrido.',previa?.texto);
    }else if(previa&&/(?:deme|necesito) un momento|una (?:cosa|pregunta) cada vez|mas despacio/.test(previa.q)&&!apoyo&&(q.match(/\?/g)||[]).length>1){
      ultimo=anotar('Revisar','Ritmo de la conversación','Tras pedir tiempo o preguntas breves, la persona recibe varias preguntas juntas.',previa.texto);
    }else if(apoyo){
      anotar('Acertado','Escucha y acompañamiento','Ofrece espacio para responder o expresa disponibilidad.',previa?.texto);
    }
    if(/(?:seguro que no (?:es|pasa)|no le va a pasar nada|no es nada|todo (?:va a |le )?sal(?:dra|ir) bien|le garantizo que|en (?:\d+|cinco|diez|dos) minutos (?:estaran|llegara|llegan))/.test(q)&&!/[?¿]|no (?:puedo |le )?garantiz/.test(q))
      ultimo=anotar('Revisar','Seguridad sin confirmar','Comprueba si había base para garantizar el resultado o el plazo. Explica las gestiones confirmadas.');
    if(/\b(?:quien es usted|como se llama usted|digame su nombre|cual es su nombre)\b/.test(q)&&a.incoming&&
       !/ESC-8-0[58]/.test(a.profile||'')&&!a.other&&!/vecina|conviviente|soy su/.test(previa?.q||''))
      anotar('Contrastar','Identificación por terminal','El terminal abre el expediente. Comprueba si había dudas sobre quién estaba hablando.');
    if((q.match(/\?/g)||[]).length>=2||/\b(?:se ha caido|no le duele|esta bien|no necesita ayuda).*(?:verdad|cierto)\?/.test(q))
      anotar('Revisar','Forma de preguntar','Valora si conviene separar las preguntas o permitir que la persona responda sin sugerirle la respuesta.');
    if(previa&&!disculpa&&!/\b(?:no esta|no ha|no puede|si no)\b/.test(q)){
      const conflicto=[
        [/estoy sol[ao]|nadie conmigo/,/esta acompanad[ao]|su hija esta (?:ahi|con usted)/],
        [/no (?:puedo|consigo) (?:levantar|incorpor)|sigo en el suelo/,/ya esta de pie|ya se ha levantado/],
        [/me duele|sigo con dolor/,/ya no le duele|no tiene dolor/],
        [/pulsador.*(?:mojo|mojado)|mojo el pulsador/,/se mojo el terminal/]
      ].some(([dicho,interpretado])=>dicho.test(previa.q)&&interpretado.test(q));
      if(conflicto)ultimo=anotar('Contrastar','Interpretación del relato','Compara ambas intervenciones. Distingue una comprobación de una afirmación que contradice a la persona.',previa.texto);
    }
    const patronPromesa=/\b(?:voy a|vamos a|me (?:encargo|ocupo) de|nos encargamos de) (?:avisar|llamar|contactar|movilizar|enviar)|\b(?:avisare|llamare|contactare|movilizare|enviare|avisaremos|llamaremos)\b/;
    const promesa=patronPromesa.test(q);
    if(promesa&&!/(?:^¿|^si |\bsi (?:hace|es|fuera|fuese|puedo)|\bno (?:voy|vamos|llamare|avisare|contactare|movilizare|enviare|avisaremos|llamaremos|me encargo|me ocupo|nos encargamos)|haria|podria)/.test(q)){
      const accion=q.slice(q.search(patronPromesa));
      for(const [patron,destino] of destinos){
        if(!patron.test(accion))continue;
        const clave=destino==='Contacto'?accion.match(patron)[0]:destino;
        if(!promesas.has(clave))promesas.set(clave,{destino,q:accion,nota:anotar('Pendiente','Compromiso · '+destino,'')});
      }
    }
    previa=null;
  }
  for(const {destino,q,nota} of promesas.values()){
    const registro=gestion(a,s,destino,q);
    if(registro){
      nota.tipo='Contrastar';
      nota.pauta='Gestión vinculada · '+registro+'. Comprueba el resultado. Una solicitud no acredita una llegada.';
    }else if(a.end!=null||s.finished){
      nota.tipo='Revisar';
      nota.pauta='Sin gestión vinculada en esta comunicación. Comprueba otras llamadas, el relevo y posibles rectificaciones antes de valorar el cumplimiento.';
    }else nota.pauta='Comunicación en curso. Aún no consta una gestión vinculada.';
  }
  return notas;
}
function lineas(a,s){
  return evaluar(a,s).map(n=>[
    n.tipo+' · '+n.tema,
    n.contexto&&'Interlocutor · «'+n.contexto+'»',
    'Alumno · intervención '+n.turno+' · «'+n.texto+'»',
    n.revision&&'Disculpa o rectificación posterior · intervención '+n.revision.turno+' · «'+n.revision.texto+'»',
    n.pauta
  ].filter(Boolean).join('\n'));
}
module.exports={guia,evaluar,lineas};
