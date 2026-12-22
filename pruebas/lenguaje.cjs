'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {render}=require('../puesto/aula.cjs');
const responder=require('../puesto/dialogo.cjs');

function puesto(t){
  const {window:w}=new JSDOM(render({id:'ensayo',scenario:'P2-ESC-1-02'},'csrf'),{
    runScripts:'dangerously',url:'http://localhost/',beforeParse(w){
      delete w.history;
      w.HTMLDialogElement.prototype.close=function(){this.open=false};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
    }
  });
  t.after(()=>w.close());
  w.fetch=async()=>new Response(null,{status:204});
  w.eval('answer(s.queue[0].seq)');
  return w;
}

test('Diferencia convivencia, presencia y referencia a la hija en el turno anterior',async t=>{
  const w=puesto(t);
  async function hablar(frase){
    w.document.querySelector('#speech').value=frase;
    await w.eval('send({preventDefault(){}})');
    return w.eval('live().chat.at(-1)[1]');
  }
  assert.match(await hablar('¿Con quién vive habitualmente?'),/vivo sola/i);
  assert.match(await hablar('¿Hay algún familiar cerca de usted?'),/ahora mismo estoy sola/i);
  await hablar('¿Cómo se llama su hija?');
  assert.match(await hablar('¿Y el número de teléfono?'),/mi hija/);
  await hablar('¿Dónde está usted?');
  assert.doesNotMatch(await hablar('¿Y su número?'),/hija/);
  await hablar('Yo me haré cargo de avisar a su hija.');
  assert.match(await hablar('¿En qué hemos quedado?'),/usted iba a avisar a mi hija/);
});

test('La base y la unidad de control remoto desempeñan funciones distintas',t=>{
  const w=puesto(t);
  for(const [id,pregunta,patron] of [
    ['5-01','¿Es la pila de la pulsera?',/batería del pulsador/],
    ['5-05','¿Funciona al lado de la base?',/funciona bien/],
    ['5-05','¿Y si se va al dormitorio?',/otras no/],
    ['5-07','¿Qué aparato se mojó?',/mojó el pulsador/],
    ['5-07','¿Por qué equipo nos comunicamos?',/terminal fijo/]
  ]){
    const perfil=w.eval('bank').profiles.find(p=>p.id==='ESC-'+id);
    for(const ia of [true,false]){
      const r=w.eval('relatoPerfil').respuesta({chat:[]},perfil,w.eval('norm')(pregunta),ia);
      assert.match(r,patron);
    }
  }
});

test('Una selección del modelo solo devuelve una frase de la lista permitida',async t=>{
  let indice=1;
  t.mock.method(globalThis,'fetch',async(url,{body})=>{
    const data=JSON.parse(body);
    assert.deepEqual(data.format.properties.indice.enum,[0,1]);
    return Response.json({message:{content:JSON.stringify({indice,texto:'Una ambulancia acaba de llegar'})}});
  });
  const opciones=['Estoy en el baño.','Sigo en el suelo.'];
  async function elegir(){
    let salida,estado=200;
    await responder('/hablar',JSON.stringify({opciones,history:[[true,'Cuénteme.']]}),'modelo',{
      writeHead(n){estado=n;return this},end(s){salida=s}
    });
    return [estado,salida];
  }
  assert.deepEqual(await elegir(),[200,opciones[1]]);
  indice=2;
  assert.deepEqual(await elegir(),[503,undefined]);
});

test('El filtro comprueba el rol y los datos de las frases generadas',t=>{
  const w=puesto(t);
  const filtro=w.eval('lenguaje').fueraDePapel;
  const perfil=id=>w.eval('bank').profiles.find(p=>p.id==='ESC-'+id);
  assert.ok(filtro(perfil('3-06'),'Claro, cuénteme qué pasó.'));
  assert.ok(filtro(perfil('3-06'),'Discutí con mi pareja.'));
  assert.ok(filtro(perfil('2-03'),'En el salón.'));
  assert.ok(!filtro(perfil('1-02'),'Estoy en el baño y Elena es mi hija.'));
});

test('Las preguntas de estado admiten distintas formulaciones en las 59 alarmas',t=>{
  const w=puesto(t);
  const perfiles=require('../puesto/banco.json').profiles.filter(p=>p.route==='Entrante');
  assert.equal(perfiles.length,59);
  const responder=w.eval('relatoPerfil').respuesta;
  for(const p of perfiles){
    for(const pregunta of ['¿Cómo se encuentra ahora?', '¿Y ahora cómo está usted?', '¿Qué tal se siente?',
      'Dígame, ¿cómo sigue?', '¿Está usted bien?', '¿Cómo lo lleva?', '¿Qué tal se va encontrando?',
      '¿Me puede decir cómo se encuentra en este momento?']){
      const r=responder({chat:[],person:'Ana'},p,w.eval('norm')(pregunta),false);
      assert.ok(r?.trim(),p.id+' '+pregunta);
      assert.doesNotMatch(r,/preguntármelo de otra forma|no sabría decirle eso/i);
    }
  }
});

test('El estado de María se distingue de preguntas sobre terceros, lugares y equipos',t=>{
  const w=puesto(t),a=w.eval('live()'),preguntar=w.eval('direct');
  const estado=preguntar(a,'¿Cómo se encuentra ahora?');
  assert.match(estado,/cadera/);
  for(const q of ['¿Cómo está su hija?', '¿Cómo está el pulsador?', '¿Qué hora es?', '¿Dónde se encuentra ahora?']){
    assert.notEqual(preguntar(a,q),estado,q);
  }
  a.chat.push([a.person,estado]);
  const segunda=preguntar(a,'¿Y cómo se siente?');
  assert.notEqual(segunda,estado);
  assert.match(segunda,/cadera/);
});
