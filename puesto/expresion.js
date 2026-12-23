// Cada fila contiene la forma de hablar, la reacción a la presión y la
// respuesta al disponer de tiempo. No se asignan rasgos por edad o sexo.
const expresion=(()=>{
 const voces={
  'ESC-1-02':['Asustada. Habla de lo que notas al moverte.','Espere, que me duele mucho la cadera.','Gracias… estoy asustada. Me duele al moverme.'],
  'ESC-1-03':['Recuerdo incompleto. Distingue lo que recuerdas de lo que ignoras.','Por más que lo pienso, no sé cómo me caí.','El golpe en la cabeza sí lo recuerdo. Lo demás, no lo tengo claro.'],
  'ESC-1-06':['Muy pocas palabras por falta de aire.','No puedo… más despacio.','Me cuesta… respirar.'],
  'ESC-2-09':['Discreción. Nunca presupongas que puedes hablar libremente.','Ahora no puedo explicar más.','Solo tengo unos minutos para hablar.'],
  'ESC-3-01':['Busca compañía al caer la tarde.','¿Tiene que dejarme ya?','Gracias. A esta hora se me hace muy larga la tarde.'],
  'ESC-3-02':['Angustiada tras una discusión. Necesitas que te escuchen.','Me cuesta explicarme así.','Gracias por escucharme. Me ha dejado muy angustiada la discusión con mi hijo.'],
  'ESC-3-03':['Duelo reciente. Puedes dejar una frase a medias.','No es tan fácil hablar de esto.','Es que… desde que murió mi pareja me cuesta mucho estar sola.'],
  'ESC-3-04':['Preocupado por quedarte sin compañía.','Lo que me preocupa es quedarme solo.','Desde la caída me da miedo que se vaya la persona que me ayuda.'],
  'ESC-3-05':['Nerviosa por la visita de mañana.','No consigo dejar de pensar en mañana.','Es por la visita de mañana. Estoy tan nerviosa que no descanso.'],
  'ESC-3-06':['Prefieres explicar la discusión antes de decidir. No identifiques a la otra persona.','Todavía no he terminado de contárselo.','Hemos discutido en casa. Déjeme explicárselo antes de decidir.'],
  'ESC-3-07':['Desorientada al despertar. Pide una referencia temporal.','Espere… no sé ni qué hora es.','Estoy en casa. Me he despertado asustada. ¿Qué hora es?'],
  'ESC-3-08':['Lloras y necesitas pausas. No atribuyas el llanto a un suceso.','[Llora.] Espere… no puedo tan deprisa.','Gracias… deme un momento. Ya puedo seguir.'],
  'ESC-3-09':['Buscas compañía y aún te cuesta explicar el motivo.','Ahora mismo no me sale contarlo.','¿Puede quedarse un poco conmigo? Aún me cuesta decirlo.'],
  'ESC-3-10':['Preocupación por falta de noticias.','Es que sigo sin saber nada.','Han ingresado a mi pareja y aquí sigo, esperando noticias.'],
  'ESC-3-11':['Te cuesta admitir que necesitas más apoyo.','Me cuesta decirlo así, de golpe.','Antes hacía esas cosas sola… ahora me cuestan más.'],
  'ESC-3-12':['Expresa claramente tu necesidad de ayuda inmediata.','Estoy sola y necesito ayuda ahora.','Estoy pensando en hacerme daño. Necesito ayuda ahora.'],
  'ESC-6-01':['Cautela al caminar tras la caída.','Todavía me molesta al caminar.','Voy despacito, con el andador. Me da miedo volver a caerme.'],
  'ESC-6-03':['Agradeces que recuerden tu aniversario.','Solo sé que vienen por la tarde.','Qué bien que se hayan acordado. Esta tarde viene mi familia.'],
  'ESC-6-10':['Explica la dificultad práctica para colocarte el pulsador.','Espere, que ponerlo me cuesta.','Funcionar, funciona. Soy yo, que me cuesta ponérmelo.'],
  'ESC-8-01':['Oyes la voz muy baja.','Más despacio, que apenas le oigo.','Le oigo flojito. ¿Me lo repite?'],
  'ESC-8-08':['Necesitas preguntas breves, de una en una.','Una cosa cada vez, por favor.','Gracias. ¿Me lo puede repetir ahora?']
 }
 function estilo(p){
   if(voces[p.id])return voces[p.id][0]
   if(p.id.startsWith('ESC-5-'))return 'Explica lo que ves u oyes con palabras cotidianas. No diagnostiques la avería.'
   if(p.route==='Agenda')return 'Te han llamado. Responde a lo que se te pregunta sin recitar el historial.'
   return 'Habla de tu experiencia concreta sin explicar el protocolo ni resumir el caso.'
 }
 function presion(q){
   return !/sin prisa|no (?:hay|tenga|se de) prisa/.test(q)&&/dese prisa|mas rapido|deprisa|al grano|tengo prisa|no tengo (?:todo el dia|tiempo)|espabile|no es para tanto|deje de llorar|no exagere|acabe ya/.test(q)
 }
 function reaccion(a,p,q){
   const voz=voces[p.id]
   if(!voz)return
   const anteriores=a.chat.slice(0,-1).filter(([actor])=>actor==='Puesto 04')
   const anterior=norm(anteriores.at(-1)?.[1]||'')
   if(p.id==='ESC-3-12'&&/necesita|puedo hacer|algo mas|le hace falta/.test(q))return voz[1]
   if(presion(q))return voz[1]
   if(p.id==='ESC-1-02'&&/levantese|pongase de pie|intente (?:andar|levantarse)/.test(q)&&! /no (?:se |lo )?(?:levante|ponga|intente)/.test(q))return 'No puedo levantarme. Al moverme me duele mucho la cadera.'
   if(p.id==='ESC-1-06'&&/cuenteme|explique|hable|respir/.test(q))return 'Me falta… el aire.'
   if(p.id==='ESC-3-12'&&/estoy aqui|le escucho|tome.*tiempo|tranquil/.test(q))return voz[2]
   const reparacion=presion(anterior)&&/perdon|disculp|lo siento|me precipite/.test(q)
   const apoyo=/sin prisa|no hay prisa|tome(?:se)? (?:su |el )?tiempo|cuando (?:pueda|quiera)|a su ritmo|me quedo (?:aqui |en linea )?con usted|estoy aqui (?:con usted|para escuchar)|puedo esperar|le doy tiempo/.test(q)
   if(!reparacion&&!apoyo)return
   // Una pregunta concreta conserva prioridad sobre la fórmula de cortesía.
   if(/\b(?:donde|cuando fue|quien|duele|telefono|avisar|llamar|llegado|respira|hora)\b/.test(q))return
   if(a.chat.at(-2)?.[1]===voz[2])return p.id==='ESC-3-12'?voz[1]:'Gracias por seguir ahí.'
   if(reparacion&&!/^Gracias/.test(voz[2])&&!['ESC-1-06','ESC-3-12','ESC-2-09'].includes(p.id))return 'Gracias por entenderlo. '+voz[2]
   return voz[2]
 }
 function continuar(a,p,q){
   const id=p.id
   const voz=voces[id]
   if(/algo mas|algo que anadir|alguna cosa mas|mas detalles|otro detalle/.test(q)){
     if(id==='ESC-3-12')return 'Por favor, necesito ayuda ahora.'
     if(id==='ESC-1-06')return 'Me cuesta… hablar.'
     if(id==='ESC-2-09')return 'Ahora no puedo decir más.'
     if(id==='ESC-3-08'||id==='ESC-3-09')return 'De momento, quédese un poco conmigo.'
     if(id==='ESC-3-01')return 'Me basta con poder hablar un rato.'
     if(id==='ESC-8-01')return 'Sigo oyéndole muy bajo.'
     if(id==='ESC-8-08')return '¿Me lo puede repetir más despacio?'
     return 'Eso es todo lo que puedo decirle de momento.'
   }
   if(id==='ESC-8-05'&&/detalle|algo sobre/.test(q))return 'Mi vecina está aquí conmigo.'
   if(id==='ESC-5-09'&&/detalle|frecuencia/.test(q))return 'Ya ha pasado varias veces desde esta mañana.'
   if(id==='ESC-5-09'&&/maquina|aparato|funcionamiento/.test(q))return 'Se apaga y se vuelve a encender sin que yo lo toque.'
   if(!voz)return
   if(id==='ESC-3-02'&&/necesit|escuch|apoyo/.test(q))return 'Necesito que alguien me escuche un rato.'
   if(id==='ESC-3-05'&&/sueno|dormir|descans/.test(q))return 'Estoy nerviosa por la visita de mañana.'
   if(id==='ESC-1-02'&&/por la cabeza|pensando|animo/.test(q))return 'Estoy asustada. No puedo levantarme.'
   if(id==='ESC-1-06'&&/frase|palabras|aire/.test(q))return 'Solo… unas palabras.'
   if(id==='ESC-2-09'&&/charlar|rato|conversar/.test(q))return 'Ahora solo unos minutos.'
   if(id==='ESC-8-01'&&/voz|nitid|conversacion|volumen/.test(q))return 'Me llega muy bajito.'
   if(id==='ESC-8-08'&&/frases|despacio|repit/.test(q))return 'Sí, de una en una, por favor.'
   if(id==='ESC-3-08'&&/silencio|esperar|pausa/.test(q))return 'Sí… un momento, por favor.'
   if(id==='ESC-3-12'&&/necesita|haga por|puedo hacer/.test(q))return voz[1]
   if(/necesitaria|que espera|que le preocupa|le vendria bien|le quita|ha notado|como se siente|que teme|que piensa/.test(q))return voz[2]
 }
 // Contrastar hechos concretos sin rechazar una forma distinta de expresar
 // la misma emoción. Las acotaciones entre asteriscos no son voz del usuario.
 function revisar(p,r,a){
   const texto=norm(r)
   const hechos=norm(p.facts+' '+relatoPerfil.base(p))
   if(/^(?:teme |la usuaria |el usuario |se siente |necesita que )/.test(texto))return true
   if(/\b(?:me duele|tengo dolor|dolor de|me sangra|me he mareado)\b/.test(texto)&&
      !/duele|dolor|sangr|mareo/.test(hechos))return true
   if(/\b(?:dinero|deuda|herencia|ordenador|lluvia|cielo|hospital|ambulancia|policia)\b/.test(texto)){
     const nuevos=texto.match(/\b(?:dinero|deuda|herencia|ordenador|lluvia|cielo|hospital|ambulancia|policia)\b/g)
     // Admitir incertidumbre sobre un recurso citado sin dar por cierta su salida.
     const sanitario=a?.acuerdos?.['ayuda sanitaria']
     const sinDudas=texto.replace(/\b(?:no se|no me (?:ha|han) confirmado|no puedo confirmar) si (?:viene|vendra|han enviado|se desplaza|ha salido|ha llegado) (?:una|la) ambulancia(?=[.!?,]|$)/g,'')
     const soloDuda=sanitario&&!sinDudas.includes('ambulancia')&&!/\b(?:avise|llame|envie|movilice|mi aviso)\b/.test(texto)
     if(nuevos.some(x=>!hechos.includes(x)&&!(x==='ambulancia'&&soloDuda)))return true
   }
   if(p.id==='ESC-3-06'&&/por (?:un|una|el|la) |empezo por|motivo fue/.test(texto))return true
   if(p.id==='ESC-3-04'&&/\bsola\b/.test(texto))return true
   if(p.id==='ESC-8-01'&&/me oye|le llegue bien/.test(texto))return true
   return false
 }
 // Las paráfrasis breves pueden variar de registro, pero nunca trasladar
 // a la persona ni sugerir al alumno una movilización concreta.
 function incompatible(apoyo,respuesta,resumen=false){
   const texto=norm(respuesta),idea=norm(apoyo)
   if(!resumen&&/por las mananas|cada dia|ultimamente|desde ayer/.test(texto)&&!/mananas|cada dia|ultimamente|ayer/.test(idea))return true
   if(!resumen&&(texto.split(/\s+/).length>18||/\b(?:mira|tirad[oa]|horarios|verguenza)\b/.test(texto)))return true
   if(/\b(?:quedarte|escucharte|ayudarte|contigo|chat|sintomas|desde lejos|tendid[oa])\b|gracias por seguirme[.!]|deja moverme|me cuesta moverme/.test(texto))return true
   if(/[¿?]|\b(?:operador|operadora|ambulancia|bomberos|expediente)\b|como (?:ia|modelo)|voy a (?:avisar|llamar)|en que puedo ayudar|\d/.test(texto))return true
   if(/\b(?:vertigo|mareo|sangre|carajo)\b|como si|le ayudo|le atiendo|me he levantado|hoy me cuesta|me vuelva a dar|le voy a ayudar|me ha hecho muy ilusion/.test(texto))return true
   if(!resumen&&/necesito ayuda para levantarme/.test(idea)&&!/levantarme|incorporarme|ponerme (?:de|en) pie/.test(texto))return true
   const lugares=texto.match(/\b(?:sofa|sillon|cama|escalera|calle|hospital|cocina|bano|dormitorio|pasillo)\b/g)||[]
   if(lugares.some(lugar=>!idea.includes(lugar)))return true
   if(!resumen&&/dolor de la pierna/.test(idea)&&(!/pierna/.test(texto)||/no me duele|sin dolor|no consigo parar|pena|levantarm|incorporarm/.test(texto)))return true
   if(!resumen&&/seguir ahi|oir su voz/.test(idea)&&!/gracias|agradezco|tranquil|alivi|acompan|bien|calma/.test(texto))return true
   return false
 }
 // Un resumen solo puede recuperar hechos ya expresados en la llamada.
 function resumenIncompatible(chat,respuesta){
   const dicho=norm(chat.map(([,text])=>text).join(' '))
   const texto=norm(respuesta)
   const datos=/\b(?:dolor|duele|cadera|pierna|sangre|hija|elena|ambulancia|ayuda|112|equipo|medico|avisado|enviado|llamado|camino|puerta|llaves)\b/g
   // Las preguntas del operador no prueban un síntoma. Admitir la paráfrasis
   // solo si la persona ya afirmó que le duele esa parte del cuerpo.
   const voz=chat.filter(([quien])=>quien!=='Puesto 04').map(([,t])=>norm(t))
   const dolorPrevio=voz.some(t=>/(?:^|[.!] )me duele (?:mucho )?la (cadera|pierna)\b/.test(t)&&
     ['cadera','pierna'].some(parte=>t.includes(parte)&&texto.includes('dolor en la '+parte)))
   // Una petición verbal puede expresarse como «que me ayuden» o «necesito ayuda».
   // Esta equivalencia no acredita una gestión ni la llegada de un recurso.
   const peticion=/necesito ayuda para levantarme/.test(texto)&&voz.some(t=>/ayud(?:en|e|arme|eme).*levantarme/.test(t))
   if(/me siento mal|he empeorado|estoy peor/.test(texto)&&!/me siento mal|he empeorado|estoy peor/.test(dicho))return true
   const nuevo=(texto.match(datos)||[]).some(x=>!dicho.includes(x)&&!(x==='dolor'&&dolorPrevio)&&!(x==='ayuda'&&peticion))
   const limitacion=/no (?:puedo|consigo) (?:levantar|incorpor)/
   return nuevo||incompatible(dicho,respuesta,true)||(limitacion.test(texto)&&!limitacion.test(dicho))
 }
 // Mantener la diferencia entre una preocupación y una incapacidad confirmada.
 const variantes=new Map([
   ['Me preocupa no poder levantarme.',['Me da miedo no poder levantarme.','Lo que me inquieta es no poder ponerme en pie.','Me preocupa quedarme aquí sin poder levantarme.','Me da miedo no poder incorporarme.','Me preocupa no conseguir ponerme de pie.']],
   ['Necesito ayuda para levantarme.',['Necesito que alguien me ayude a levantarme.','Que venga alguien a ayudarme a levantarme, por favor.','Me vendría bien ayuda para ponerme en pie.','Quisiera que me ayudaran a levantarme.','Necesitaría ayuda para incorporarme.']],
   ['Me asusta seguir en el suelo.',['Me da miedo quedarme aquí en el suelo.','Me asusta estar así, en el suelo.','Seguir en el suelo me da miedo.','Me da miedo seguir aquí en el suelo.','Lo que me asusta es seguir en el suelo.']],
   ['Me preocupa el dolor de la pierna.',['Es la pierna lo que me preocupa, por el dolor.','Ese dolor en la pierna me tiene en vilo.']],
   ['Me hace ilusión ver a mi familia.',['Tengo muchas ganas de ver a mi familia.']],
   ['Me ha alegrado que se acordaran de mi aniversario.',['Me hace ilusión que se hayan acordado de mi aniversario.']],
   ['Gracias por seguir ahí.',['Le agradezco que siga al habla.']],
   ['Me tranquiliza oír su voz.',['Me viene bien que me escuche.']]
 ])
 const clave=texto=>norm(texto).replace(/[^a-z0-9]+/g,' ').trim()
 function repetida(a,r){
   const buscada=clave(r)
   return a.chat.some(([quien,texto])=>quien!=='Puesto 04'&&clave(texto)===buscada)
 }
 function alternativaBreve(a,apoyo,rotar=false){
   const opciones=[apoyo,...(variantes.get(apoyo)||[])]
   const inicio=rotar?(a.tono||0)%opciones.length:0
   return opciones.slice(inicio).concat(opciones.slice(0,inicio)).find(frase=>!repetida(a,frase))||apoyo
 }
 function ajustarTratamiento(apoyo,r){
   let frase=r.trim().replace(/,? (?:es lo mismo|es lo que ya le dije)[.!]?$/i,'.').replace(/^usted,\s*/i,'').replace(/\bcon mí(?=[.,! ]|$)/gi,'conmigo')
   if(apoyo==='Necesito ayuda para levantarme.')frase=frase.replace(/^le gustaría que/i,'Me gustaría que')
   if(apoyo==='Me asusta seguir en el suelo.')frase=frase.replace(/quedarme quiet[oa] /i,'quedarme ')
   if(apoyo.includes('aniversario'))frase=frase.replace(/\bacordaros\b/gi,'acordarse')
   if(apoyo.includes('familia'))frase=frase.replace(/\bmis familias\b/gi,'mi familia')
   if(/seguir ahí|oír su voz/.test(apoyo))frase=frase.replace(/\bdarle tiempo\b/gi,'darme tiempo')
   return frase.replace(/^./,c=>c.toUpperCase())
 }
 function desviaSentido(apoyo,r){
   if(!variantes.has(apoyo))return false
   const t=norm(r)
   if(/\b(?:nervios[oa]|asustad[oa]|preocupad[oa]|sol[oa]|agobiad[oa])\b/.test(t))return true
   if(/\b(cama|silla|escalera|sofa|hospital)\b|me salgo|me levante usted/.test(t))return true
   if(apoyo.includes('levantarme')&&!/levant|incorpor|ponerme (?:de pie|en pie)/.test(t))return true
   if(/me echa la mano|me venga a echar un cable|a su ritmo|estar (?:aqui |a mi )?al lado/.test(t))return true
   if(/nuestro aniversario|me qued[eo](?: con usted|[.!]|$)|\b(?:tu|tus|eres|puedes|gracias a ti)\b/.test(t))return true
   if(/no (?:puedo|consigo) (?:levantar|incorpor|ponerme)|me falta el aire|tengo dolor|me duele/.test(t)&&!apoyo.includes('pierna'))return true
   if(apoyo.includes('pierna'))return !/dolor|duele|duela|doliendo/.test(t)||/no tengo dolor|ya no|ha pasado|ha empeorado/.test(t)
   if(apoyo.includes('no poder'))return !/levantar|incorpor|(?:de|en) pie/.test(t)||!/preocup|inquiet|miedo|temo|angust|asust/.test(t)
   if(apoyo.includes('suelo'))return !/suelo/.test(t)
   if(apoyo.includes('aniversario'))return /me acorde|me acordara|me he acordado|yo recorde/.test(t)||!/aniversario|acord|record/.test(t)
   if(apoyo.includes('familia'))return !/familia|los mios/.test(t)
   return false
 }
 return {estilo,reaccion,continuar,revisar,incompatible,resumenIncompatible,desviaSentido,alternativaBreve,repetida,ajustarTratamiento}
})()
