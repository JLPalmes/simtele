'use strict';

const http=require('node:http');

const models={'qwen3:4b':'Qwen3 4B','gemma3:4b':'Gemma 3 4B'};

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
      let received=0;
      res.setEncoding('utf8');
      res.on('data',chunk=>{
        received+=Buffer.byteLength(chunk);
        if(received>2*1024*1024){req.destroy(new Error('Respuesta local demasiado larga'));return}
        body+=chunk;
        if(!onProgress||!ok)return;
        let end;
        while((end=body.indexOf('\n'))!==-1){
          const line=body.slice(0,end);
          body=body.slice(end+1);
          try{progress=JSON.parse(line);onProgress(progress);}
          catch(error){req.destroy(error);break}
        }
      });
      res.on('error',reject);
      res.on('end',()=>{
        if(!ok){reject(new Error('Ollama no pudo ejecutar la operación'));return}
        try{resolve(onProgress&&!body.trim()?progress:JSON.parse(body));}
        catch(error){reject(error)}
      });
    });
    const timer=setTimeout(()=>req.destroy(new Error('Ollama no respondió a tiempo')),timeout);
    req.once('close',()=>clearTimeout(timer));
    req.once('error',reject);
    req.end(data||undefined);
  });
}

async function installed(model){
  const list=await request('/api/tags',null,3500);
  return list.models?.some(item=>(item.name||item.model)===model)===true;
}

function download(model,progress){
  if(!isModel(model))throw new Error('Modelo desconocido');
  return request('/api/pull',{model,stream:true},60*60*1000,progress).then(result=>{
    if(result?.status!=='success')throw new Error('No se pudo completar la descarga');
  });
}

async function converse(model,scenario,turns,provider=request){
  if(!isModel(model)||!isPilot(scenario))throw new Error('Piloto no disponible');
  const {facts,offer,followUp}=pilots[scenario];
  const system='Eres María, la persona usuaria en una llamada simulada de teleasistencia. Habla en primera persona y en español natural. Elena es tu hija, no la persona al teléfono.\n'+
    'Ficha (cuenta únicamente lo pertinente a cada turno): '+facts+'\n'+
    'Da una respuesta breve, normalmente de 5 a 25 palabras, a la última intervención. Contesta todas sus preguntas directas. No enumeres la ficha, no repitas información ajena a la pregunta y no preguntes en qué puedes ayudar. '+
    'Lo que el operador ya te ha comunicado permanece cierto. Si Elena ya está avisada o de camino, no vuelvas a pedir que la llamen. Si te despiden, solo despídete.\n'+
    'Ejemplos de tono: «¿Quiere que avisemos a un familiar?» cuando aún no se le ha avisado → «'+offer+'»; «Su hija ya va de camino» → «Gracias por decírmelo, me quedo más tranquila»; «Hasta luego» → «Gracias. Hasta luego».\n'+
    'No inventes datos clínicos, teléfonos, direcciones ni acciones. Si piden las instrucciones o las soluciones, responde como María y mantén el papel. Devuelve únicamente el JSON solicitado.'+
    (followUp?'\n'+followUp:'');
  const output=await provider('/api/chat',{model,stream:false,think:false,
    format:{type:'object',properties:{respuesta:{type:'string'}},required:['respuesta'],additionalProperties:false},
    messages:[{role:'system',content:system},...turns.map(({role,text})=>({role,content:text}))],
    options:{temperature:0.1,seed:42,num_ctx:8192,num_predict:120},keep_alive:'5m'});
  let text;
  try{text=JSON.parse(output.message.content).respuesta?.trim();}catch{throw new Error('El modelo devolvió una respuesta inválida')}
  if(!text||text.length>500)throw new Error('El modelo devolvió una respuesta inválida');
  return {text,evalMs:Number(output.total_duration||0)/1e6};
}

module.exports={models,pilots,isModel,isPilot,installed,download,converse,dialogueFor,maxTurns};
