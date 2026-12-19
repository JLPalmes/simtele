'use strict';
const {chromium}=require('playwright');
const {render}=require('../puesto/aula.cjs');
const assert=require('node:assert/strict');
const cases={
 'P2-0':[
 ['¿Está usted en su domicilio?',/mi casa/],
 ['¿Cómo se llama su hija?',/mi hija se llama Elena/i],
 ['¿Dónde le duele exactamente?',/cadera/i,/pasillo/i],
 ['¿Hay alguien con usted o se encuentra sola?',/sola/i],
 ['¿Ha llegado ya la ambulancia?',/no veo|no ha llegado/i],
 ['Todavía no he avisado a la ambulancia.',/esp[eé]|aquí|av[ií]se/i],
 ['¿Quién va a venir?',/no lo sé|no sé/i],
 ['Voy a avisar a la unidad móvil.',/gracias|acuerdo/i],
 ['¿Quién viene?',/ayuda|unidad/i]],
 'P2-ESC-1-02':[
 ['Buenos días, soy Ana de teleasistencia. ¿Me escucha bien?',/oigo|escucho/i,/caído/],
 ['¿Qué ha ocurrido?',/caído|resbal/i],
 ['¿En qué habitación se encuentra? ¿Puede incorporarse?',/baño.*no puedo/i],
 ['¿Le duele algo?',/cadera/i],
 ['¿Quiere que llamemos a su hija?',/Elena/i],
 ['¿Ya está Elena en casa?',/sola|no está/i]],
 'P2-ESC-1-01':[['¿Qué ha pasado?',/ducha/],['¿Qué parte del cuerpo le duele?',/pierna/],['¿Dónde está ahora mismo?',/baño/]],
 'P2-ESC-4-01':[['¿Qué ha pasado?',/sin querer/],['¿Necesita ayuda?',/estoy bien|no necesito/i]],
 'P2-ESC-6-03':[['Felicidades, ¿qué planes tiene?',/familiares/],['¿A qué hora vendrán?',/no sé|no lo sé/i]]
};
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 let failures=0;
 try{
 for(const [scenario,steps] of Object.entries(cases)){
   const page=await browser.newPage();
   page.setDefaultTimeout(5000);
   await page.route('http://localhost/**',route=>route.request().method()==='GET'?route.fulfill({contentType:'text/html',body:render({scenario,id:'test'},'')}):route.fulfill({status:204}));
   await page.goto('http://localhost/');
   await page.getByRole('button',{name:scenario.includes('6-03')?'Realizar llamada':'Atender',exact:true}).first().click();
   for(const [question,expected,forbidden] of steps){
     await page.fill('#speech',question);
     await page.getByRole('button',{name:'Enviar',exact:true}).first().click();
     await page.waitForFunction(()=>!writing);
     const answer=await page.evaluate(()=>live().chat.at(-1)[1]);
     if(!expected.test(answer)||forbidden?.test(answer)){failures++;console.log(scenario,question,answer)}
   }
   if(scenario==='P2-0'){
     const replies=await page.evaluate(()=>{
       const daughter={...live(),incoming:false,contact:0,person:'Elena Vega'};
       return [direct(daughter,'¿Tiene sus llaves?'),direct(daughter,'¿Está su madre en su domicilio?')];
     });
     assert.match(replies[0],/mis propias llaves/);
     assert.match(replies[1],/mi madre/);
   }
   await page.close();
 }
 assert.equal(failures,0);
 console.log('5 conversaciones, 24 intervenciones correctas');
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
