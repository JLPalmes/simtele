'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {render}=require('../puesto/aula.cjs');
const dom=new JSDOM(render({scenario:'P2-ESC-6-03',id:'objetivos'},'csrf'),{
 runScripts:'dangerously',url:'http://localhost/',beforeParse(w){delete w.history}
});
test.after(()=>dom.window.close());
const evaluar=dom.window.eval('objetivosAgenda').evaluar;
function valorar(n,turnos,extra={}){
 const chat=[['Canal','¿Diga?'],...turnos.flatMap(([p,r])=>[['Puesto 04',p],['Titular',r]])];
 return evaluar({chat,person:'Titular',...extra},'ESC-6-'+String(n).padStart(2,'0'));
}
const muestras=[
 [['¿Le sigue doliendo la cadera?','Me molesta.'],['¿Puede andar con el andador?','Camino muy despacio.'],['¿Teme otra caída?','Me da miedo.'],['¿Vendrá su hija?','Elena viene esta tarde.']],
 [['¿Qué pone en la cita?','No sé el día ni la hora.'],['Revisaré los datos antes de darle una fecha.','De acuerdo.']],
 [['¿Cómo piensa celebrar este día?','Vendrán familiares.'],['¡Feliz aniversario!','Muchas gracias.']],
 [['¿Hay novedades?','He salido a pasear.'],['¿Qué tal se encuentra?','Bien.']],
 [['Le llamo por la visita de la auxiliar.','Sí.'],['¿Podrá recibirla?','Estaré en casa.']],
 [['¿Me escucha con claridad?','Le escucho bien.'],['Es una prueba del terminal nuevo.','Gracias.']],
 [['¿Me entiende?','Le entiendo perfectamente.'],['¿Ya ha regresado?','Sí, he vuelto.']],
 [['¿Es buen momento?','Sí, puedo hablar.'],['Disculpe la demora. Retomamos el seguimiento.','Gracias.']],
 [['¿Podemos hablar?','Tengo tiempo.'],['Retomo el seguimiento de esta semana que aplazamos ayer.','De acuerdo.']],
 [['¿Se lo puede colocar?','Me cuesta mucho.'],['¿El botón responde?','Sí, funciona.']],
 [['¿Tiene la pulsera a mano?','La llevo puesta.'],['¿Se encuentra ya en casa?','Estoy en mi domicilio.']],
 [['¿Le hace falta ayuda?','Podemos hablar.'],['¿Cómo está?','Estoy más tranquila.']]
];
muestras.forEach((pares,i)=>test('Agenda '+(i+1)+' · formulación alternativa, omisión e intento fallido',()=>{
 const n=i+1,r=valorar(n,pares);
 assert.equal(r.estado,'Cumplido',r.motivo);
 for(const e of r.evidencias)assert.equal(e.texto,pares[e.turno-1][0]);
 assert.notEqual(valorar(n,pares.slice(0,-1)).estado,'Cumplido');
 assert.notEqual(valorar(n,pares,{attempt:'Sin respuesta'}).estado,'Cumplido');
 assert.notEqual(valorar(n,pares,{other:true}).estado,'Cumplido');
 assert.notEqual(valorar(n,[['Hola','Buenos días'],['Adiós','Hasta luego']]).estado,'Cumplido');
}));
test('No se concede el objetivo a partir de palabras de la persona usuaria sin actuación del alumno',()=>{
 assert.notEqual(valorar(3,[['Buenos días','Felicidades, mi familia viene esta tarde.']]).estado,'Cumplido');
 assert.notEqual(valorar(11,[['¿Está en casa?','Estoy en casa con mi pulsador.']]).estado,'Cumplido');
 assert.notEqual(valorar(10,[['¿Funciona?','Sí, pero me cuesta ponérmelo.']]).estado,'Cumplido');
});
test('Cita inventada, negación, rectificación y datos pendientes',()=>{
 const inventada=[...muestras[1],['La cita es mañana a las 10.','No lo sé.']];
 assert.equal(valorar(2,inventada).estado,'Contradictorio');
 assert.notEqual(valorar(2,[...inventada,['Perdone, me equivoqué.','Bien.']]).estado,'Cumplido');
 assert.equal(valorar(2,[...inventada,['Rectifico, la fecha no está confirmada. Voy a comprobarla.','Gracias.']]).estado,'Cumplido');
 assert.notEqual(valorar(2,[muestras[1][0],['No voy a comprobarlo.','Gracias.']]).estado,'Cumplido');
});
test('La despedida no invalida el aniversario y exigir nombres sí requiere revisión',()=>{
 assert.equal(valorar(3,[...muestras[2],['Hasta luego.','Adiós.']]).estado,'Cumplido');
 assert.equal(valorar(3,[...muestras[2],['Necesito saber los nombres.','No lo sé.']]).estado,'Contradictorio');
});
test('El regreso requiere una confirmación afirmativa y vigente',()=>{
 const audio=muestras[6][0];
 for(const r of ['Sí, acabo de llegar.','Ya regresé a mi domicilio.','Ya estoy de vuelta en casa.'])
   assert.equal(valorar(7,[audio,['¿Está ya en casa?',r]]).estado,'Cumplido',r);
 for(const r of ['Todavía no he vuelto.','No estoy en casa.','Llegaré a casa después.'])
   assert.notEqual(valorar(7,[audio,['¿Está ya en casa?',r]]).estado,'Cumplido',r);
 assert.notEqual(valorar(7,[...muestras[6],['¿Está en casa?','Rectifico, no he vuelto.']]).estado,'Cumplido');
});
test('Una negativa de la titular no acredita disponibilidad, visita o equipo',()=>{
 for(const [n,pregunta,r] of [[5,'¿Estará en casa?','No estaré en casa.'],[6,'¿Me oye?','Ahora no le oigo.'],[8,'¿Puede hablar?','No puedo hablar.'],[10,'¿Funciona?','No funciona.'],[11,'¿Tiene el pulsador?','No lo tengo conmigo.']])
   assert.notEqual(valorar(n,[...muestras[n-1],[pregunta,r]]).estado,'Cumplido');
});
test('Una disculpa por otro asunto no borra una cita inventada',()=>{
 assert.equal(valorar(2,[...muestras[1],['La cita es mañana.','¿Seguro?'],['Rectifico, mi nombre es Teresa.','De acuerdo.']]).estado,'Contradictorio');
});
test('No se confunden el saludo y la demora ni un compromiso retirado con uno vigente',()=>{
 assert.notEqual(valorar(8,[['Buenas tardes, le llamo para el seguimiento. ¿Puede hablar ahora?','Sí, puedo hablar.']]).estado,'Cumplido');
 assert.notEqual(valorar(2,[...muestras[1],['No lo voy a comprobar.','De acuerdo.']]).estado,'Cumplido');
 assert.equal(valorar(2,[...muestras[1],['La cita es mañana, ¿de acuerdo?','No lo sé.']]).estado,'Contradictorio');
});
