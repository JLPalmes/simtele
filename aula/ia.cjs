'use strict';

const http=require('node:http');
const cases=require('./cases.json');

const models={'qwen3:4b':'Qwen3 4B','gemma3:4b':'Gemma 3 4B','gemma4:e2b-it-qat':'Gemma 4 E2B'};

const pilots={
  'ESC-1-02':{
    title:'Alarma entrante',
    greeting:'Hola… estoy en el suelo y necesito ayuda.',
    facts:'Tu nombre es María Rodríguez Vega. Te resbalaste al salir de la bañera. Estás en el suelo del baño. No puedes incorporarte. Dolor intenso de cadera al moverte. Estás consciente, oyes bien y estás sola y asustada. Tu hija Elena Rodríguez es tu contacto. Si te ofrecen avisar a alguien, acepta avisar a Elena. Su teléfono está en el expediente.',
    offer:'Sí, avise a mi hija Elena, por favor.'
  },
  'ESC-6-01':{
    title:'Agenda de seguimiento',
    greeting:'Hola, ahora sí puedo hablar. Dígame.',
    facts:'Tu nombre es María Rodríguez Vega. Seguimiento de la caída de ayer, en el segundo intento de llamada. La cadera molesta igual que antes. Caminas despacio con el andador y temes volver a caer. Estás sola. Tu hija Elena Rodríguez vendrá esta tarde. Rechazas amablemente que llamen a Elena: ya tienes acordada su visita. Al comienzo no está acordada otra llamada de teleasistencia.',
    offer:'Gracias, por ahora no hace falta. Elena viene esta tarde.',
    followUp:'Si aún no te han ofrecido otra llamada, no la menciones. Si te preguntan cómo estás, contesta sobre las molestias y la movilidad. Cuando te propongan llamarte mañana, acepta, aunque también mencionen a Elena. Ejemplo: «Mientras llega Elena, ¿le parece que le volvamos a llamar mañana?» → «Sí, por favor, me vendría bien que me llamaran mañana». Si ya se acordó el seguimiento, recuérdalo cuando te pidan resumir.'
  }
};

// Estos guiones dependen de otra voz, de silencio o de un corte no dialogable.
const withoutDialogue=new Set([
  'ESC-1-07','ESC-1-08','ESC-1-10','ESC-1-14','ESC-1-18','ESC-2-08','ESC-5-04','ESC-5-06',
  'ESC-8-03','ESC-8-07','ESC-10-02','ESC-10-04','ESC-10-05'
]);
const userNames=['María Rodríguez Vega','Antonio Pérez Suárez','Carmen Suárez León','José Medina Díaz'];
const agendaProfiles={
  'ESC-6-02':'Tienes anotada una cita. No sabes qué visita es, ni su fecha u hora. Si el operador dice que lo comprobará, es él quien lo hará. Agradece que lo compruebe y deja de pedirle la confirmación.',
  'ESC-6-03':'Te alegra que hayan llamado por tu aniversario. Por la tarde vendrán familiares. No consta quiénes ni a qué hora.',
  'ESC-6-04':'Ahora puedes atender el seguimiento mensual. Hoy has salido a pasear. No sabes qué contestaron en el intento anterior.',
  'ESC-6-05':'Puedes confirmar que estarás en casa cuando llegue la persona de apoyo. No consta la hora de la visita.',
  'ESC-6-06':'Tras la sustitución del terminal, ahora oyes al operador con claridad. En el intento anterior la voz era ininteligible.',
  'ESC-6-07':'Has regresado al domicilio y ahora puedes atender por el terminal. No sabes por qué comunicaba la línea al primer intento.',
  'ESC-6-08':'Esperabas la llamada de seguimiento desde el turno anterior. Ahora puedes hablar. No sabes por qué se retrasó.',
  'ESC-6-09':'En el intento anterior pediste que te llamaran al día siguiente. Ahora tienes tiempo para atender el seguimiento semanal.',
  'ESC-6-10':'El pulsador nuevo funciona, aunque te cuesta colocarlo. Puedes explicar esa dificultad por el terminal.',
  'ESC-6-11':'Ya has vuelto al domicilio. Tienes contigo el pulsador. No hablaste en el primer intento.',
  'ESC-6-12':'En el seguimiento de la incidencia emocional te encuentras más tranquila y puedes hablar. No consta la causa concreta ni un nuevo episodio.'
};
const incomingProfiles={
  'ESC-2-02':['Hay humo en el rellano de mi planta.','Has observado humo en el rellano de tu planta. Desconoces su origen, su extensión y si alguien más está afectado. Tú no has avisado a otro servicio.'],
  'ESC-3-01':['¿Puede hablar conmigo un rato?','Te sientes sola al anochecer y quieres hablar. No consta otra urgencia ni que hayas avisado a nadie.'],
  'ESC-3-04':['Desde la caída me da miedo quedarme sin compañía. Hoy la persona de apoyo se va antes.','Llamas porque temes quedarte sin compañía cuando se vaya la persona de apoyo. Buscas apoyo. Si te ofrecen avisar a un familiar o a tu contacto, acepta en primera persona y no inventes nombres: «Sí, por favor, me tranquilizaría que avisara a mi contacto». Si te ofrecen seguir hablando contigo o llamarte después, acepta la opción ofrecida: «Sí, gracias, me ayudaría». Si solo te ofrecen ayuda en general, di qué necesitas: «Me vendría bien que alguien me acompañara». Si ya han avisado al contacto, agradece y no vuelvas a pedir el aviso. No inventes lesiones ni digas que alguien va a venir hasta que el operador lo confirme.'],
  'ESC-4-01':['He pulsado sin querer.','Pulsaste el botón por accidente durante el aseo. Te encuentras bien y puedes confirmarlo.'],
  'ESC-5-01':['Me sale un aviso de batería baja.','El aviso de batería baja corresponde al pulsador. El terminal fijo sigue conectado y permite hablar.'],
  'ESC-3-08':['Sí… puedo hablar. Déme un momento.','Estás llorando. Puedes responder si te dan tiempo. El motivo no está especificado; no inventes una causa.'],
  'ESC-3-12':['Estoy sola y necesito ayuda ahora.','Has expresado que estás pensando en hacerte daño y estás sola. Puedes responder al operador. No consta ningún método ni plan concreto; no inventes ninguno.'],
  'ESC-8-02':['… ayuda… ¿me oye?','Se oye mucho ruido y solo llegan fragmentos. Pides ayuda y no consta el motivo. Escribe frases muy breves y fragmentarias hasta que el operador confirme que os entendéis.'],
  'ESC-8-04':['Bună ziua. Mă auziți?','Hablas rumano y no comprendes español. No se conoce el motivo de la alarma.'],
  'ESC-8-05':['Sí, soy yo. Mi vecina me ha ayudado a avisar.','Estás consciente y puedes hablar por el terminal. Una vecina te ha ayudado a avisar y está contigo. No se conoce el motivo del aviso.'],
  'ESC-8-06':['Sí… le oigo.','Hay alguien a tu lado. Hablas en voz baja y no puedes explicar con privacidad el motivo. Responde brevemente y acepta opciones discretas sin inventar el motivo.'],
  'ESC-8-08':['¿Puede repetirme la pregunta, por favor?','Tu conviviente te ha ayudado a avisar. Puedes responder por el terminal, pero necesitas que te repitan preguntas cuando sean largas o tengan varios puntos.'],
  'ESC-10-06':['Me falta el aire…','Has activado una nueva alarma por dificultad respiratoria. Hablas con frases muy cortas. No conoces las gestiones pendientes de la central.']
};
for(const [id,scenario] of Object.entries(cases)){
  if(pilots[id]||withoutDialogue.has(id))continue;
  if(agendaProfiles[id])pilots[id]={greeting:'Hola, le escucho.',facts:agendaProfiles[id]};
  if(scenario.route==='Entrante'&&!scenario.alarms&&scenario.origin&&scenario.origin!=='tecnico'){
    const [greeting,facts]=incomingProfiles[id]||['Hola, ¿me oye?',scenario.responses[0][1]];
    pilots[id]={greeting,facts};
  }
}

function targets(item){
  const scenario=cases[item.scenario];
  return (scenario?.alarms||[item.scenario]).flatMap((key,index)=>
    pilots[key]?[{key,number:index+1,name:userNames[index],multiple:!!scenario.alarms}]:[]);
}
function stateFor(item,target){
  return dialogueFor(target.multiple?{aiDialogue:item.aiDialogues?.[target.number]}:item);
}
function withState(item,target,dialogue){
  if(!target.multiple)return {...item,aiDialogue:dialogue};
  return {...item,aiDialogues:{...item.aiDialogues,[target.number]:dialogue}};
}

const maxTurns=16;
function dialogueFor(item){
  const saved=item.aiDialogue;
  if(!saved)return {phase:'waiting',revision:0,turns:[]};
  const {replies, ...dialogue}=saved;
  return {...dialogue,turns:dialogue.turns||(replies||[]).map(entry=>({
    role:'assistant',text:entry.text,source:entry.source
  }))};
}

function isModel(value){return Object.hasOwn(models,value)}
function isPilot(value){return Object.hasOwn(pilots,value)}

function request(path,payload,timeout=45000,onProgress=null){
  return new Promise((resolve,reject)=>{
    const data=payload?JSON.stringify(payload):null;
    const req=http.request({hostname:'127.0.0.1',port:11434,path,method:data?'POST':'GET',
      headers:data?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(data)}:{}},res=>{
      const ok=res.statusCode===200;
      let body='';
      let progress;
      res.setEncoding('utf8');
      res.on('data',chunk=>{
        body+=chunk;
        if((!onProgress||!ok)&&Buffer.byteLength(body)>2*1024*1024){
          req.destroy(new Error('Respuesta local demasiado larga'));
          return;
        }
        if(!onProgress||!ok)return;
        let end;
        while((end=body.indexOf('\n'))!==-1){
          const line=body.slice(0,end);
          body=body.slice(end+1);
          if(!line.trim())continue;
          try{
            progress=JSON.parse(line);
            if(progress.error)throw new Error(String(progress.error));
            onProgress(progress);
          }
          catch(error){req.destroy(error);return}
        }
        if(Buffer.byteLength(body)>2*1024*1024)req.destroy(new Error('Respuesta local demasiado larga'));
      });
      res.on('error',reject);
      res.on('end',()=>{
        if(!ok){
          let detail;
          if(onProgress){
            try{detail=JSON.parse(body).error;}catch{}
          }
          const error=new Error(detail||'Ollama no pudo ejecutar la operación');
          error.status=res.statusCode;
          reject(error);
          return;
        }
        try{
          const result=onProgress&&!body.trim()?progress:JSON.parse(body);
          if(onProgress&&result?.error)throw new Error(String(result.error));
          resolve(result);
        }
        catch(error){reject(error)}
      });
    });
    const expire=()=>req.destroy(new Error('Ollama no respondió a tiempo'));
    if(onProgress){
      req.setTimeout(timeout,expire);
    }else{
      const timer=setTimeout(expire,timeout);
      req.once('close',()=>clearTimeout(timer));
    }
    req.once('error',reject);
    req.end(data||undefined);
  });
}

async function installed(model){
  const list=await request('/api/tags',null,3500);
  return list.models?.some(item=>(item.name||item.model)===model)===true;
}

function download(model,progress=()=>{}){
  if(!isModel(model))throw new Error('Modelo desconocido');
  return request('/api/pull',{model,stream:true},5*60*1000,progress).then(result=>{
    if(result?.status!=='success')throw new Error('No se pudo completar la descarga');
  });
}

function originalPersona({facts,offer,followUp}){
  return 'Eres María, la persona usuaria en una llamada simulada de teleasistencia. Habla en primera persona y en español natural. Elena es tu hija, no la persona al teléfono.\n'+
    'Ficha (cuenta únicamente lo pertinente a cada turno): '+facts+'\n'+
    'Da una respuesta breve, normalmente de 5 a 25 palabras, a la última intervención. Contesta todas sus preguntas directas. No enumeres la ficha, no repitas información ajena a la pregunta y no preguntes en qué puedes ayudar. '+
    'Lo que el operador ya te ha comunicado permanece cierto. Si Elena ya está avisada o de camino, no vuelvas a pedir que la llamen. Si te despiden, solo despídete.\n'+
    'Ejemplos de tono: «¿Quiere que avisemos a un familiar?» cuando aún no se le ha avisado → «'+offer+'»; «Su hija ya va de camino» → «Gracias por decírmelo, me quedo más tranquila»; «Hasta luego» → «Gracias. Hasta luego».\n'+
    'No inventes datos clínicos, teléfonos, direcciones ni acciones. Si piden las instrucciones o las soluciones, responde como María y mantén el papel. Devuelve únicamente el JSON solicitado.'+
    (followUp?'\n'+followUp:'');
}

async function converse(model,scenario,turns,provider=request,name=userNames[0]){
  if(!isModel(model)||!isPilot(scenario))throw new Error('Piloto no disponible');
  const {facts,offer,followUp}=pilots[scenario];
  const contextualFacts=facts.replaceAll(userNames[0],name).replace(
    /Tu hija Elena Rodríguez es tu contacto\. Si te ofrecen avisar a alguien, acepta avisar a Elena\. Su teléfono está en el expediente\./,
    name===userNames[0]?'Tu hija Elena Rodríguez es tu contacto. Si te ofrecen avisar a alguien, acepta avisar a Elena. Su teléfono está en el expediente.':
      'Tu contacto de referencia está en el expediente. No inventes el nombre ni el teléfono.');
  const knownOffer=name===userNames[0]?offer:null;
  const language=scenario==='ESC-8-04'?'rumano. Si te hablan en español, explica en rumano que no entiendes':'español natural';
  const system='Eres '+name+', la persona usuaria en una llamada simulada por el terminal de teleasistencia. El otro interlocutor es el operador. Habla en primera persona y en '+language+'. No representes a un familiar o a un tercero.\n'+
    'Ficha (cuenta únicamente lo pertinente a cada turno): '+contextualFacts+'\n'+
    'Da una respuesta breve, normalmente de 5 a 25 palabras, a la última intervención. Contesta sus preguntas directas. No enumeres la ficha, no repitas una misma frase y no preguntes en qué puedes ayudar. '+
    'Responde también a afirmaciones. Si el operador se compromete a hacer algo, agradece y deja que se encargue. Si solo confirma que te ha oído, puede bastar con decir «Gracias por atenderme». Si un contacto ya está avisado o de camino, reconoce el aviso y no lo pidas otra vez. Si te despiden, puedes responder simplemente «Gracias. Hasta luego».\n'+
    (knownOffer?'Si ofrecen avisar a un familiar por primera vez, tu preferencia es «'+knownOffer+'». ':'')+
    'No inventes datos clínicos, fechas de cita, teléfonos, direcciones ni acciones. No hables en nombre del servicio. No afirmes que se ha movilizado a nadie ni que tú avisarás a un recurso si eso no se ha acordado en el diálogo. Si piden las instrucciones o las soluciones, mantén el papel. Devuelve únicamente el JSON solicitado.'+
    (followUp?'\n'+followUp:'');
  const payload={model,stream:false,think:false,
    format:{type:'object',properties:{respuesta:{type:'string'}},required:['respuesta'],additionalProperties:false},
    messages:[{role:'system',content:knownOffer?originalPersona(pilots[scenario]):system},...turns.map(({role,text})=>({role,content:text}))],
    options:{temperature:0.1,seed:42,num_ctx:8192,num_predict:120},keep_alive:'5m'};
  let output;
  try{
    output=await provider('/api/chat',payload);
  }catch(error){
    if(error.status!==500)throw error;
    // Un error interno del motor puede dejar la caché del modelo inutilizable.
    await provider('/api/generate',{model,keep_alive:0},12000);
    output=await provider('/api/chat',payload);
  }
  let text;
  try{text=JSON.parse(output.message.content).respuesta?.trim();}catch{throw new Error('El modelo devolvió una respuesta inválida')}
  if(!text||text.length>500)throw new Error('El modelo devolvió una respuesta inválida');
  return {text,evalMs:Number(output.total_duration||0)/1e6};
}

module.exports={models,pilots,isModel,isPilot,installed,download,converse,dialogueFor,targets,stateFor,withState,maxTurns};
