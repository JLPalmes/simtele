'use strict';
// Genera un solo documento. Los módulos de Node se resuelven durante el empaquetado.
const fs=require('node:fs'),path=require('node:path')
const {cases}=require('../puesto/aula.cjs')
const bank=require('../puesto/banco.json')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const literal=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const catalogo=Object.entries(cases).map(([id,c])=>{
 const ficha=bank.profiles.find(p=>p.id===c.profile)
 return {id,title:c.title,variant:c.variant,profile:c.profile,criterio:require('../puesto/criterios-agenda.cjs')[c.profile],
   tipo:!ficha?'Turnos':ficha.route==='Entrante'?'Alarmas':'Agendas'}
})
function bloque(html,key,value){
 const inicio='/*INICIO_'+key+'*/',fin='/*FIN_'+key+'*/'
 const i=html.indexOf(inicio),j=html.indexOf(fin)
 if(i<0||j<i)throw Error(key)
 return html.slice(0,i)+value+'\n'+html.slice(j+fin.length)
}
function insertar(html,key,value){
 const tag='/*'+key+'*/'
 if(html.split(tag).length!==2)throw Error(key)
 return html.replace(tag,()=>value)
}
let puesto=read('../puesto/index.html')
puesto=bloque(puesto,'SINCRONIZACION',read('adaptador.js'))
puesto=bloque(puesto,'INTERPRETACION','async function interpret(){return null}')
const motor=['comunicacion.cjs','global.cjs','intervenciones.cjs','formacion.cjs'].map(file=>
 "local['./"+file+"']=(()=>{const module={exports:{}},require=id=>local[id];\n"+read(file==='formacion.cjs'?file:'../puesto/'+file)+"\nreturn module.exports})();").join('\n')
puesto=insertar(puesto,'CONVERSACION',['alarmas','memoria','lenguaje','expresion','objetivos','relato'].map(x=>read('../puesto/'+x+'.js')).join('\n'))
puesto=insertar(puesto,'BANCO',literal(bank))
puesto=insertar(puesto,'SEGUIMIENTO','')
puesto=insertar(puesto,'ANTES_DE_DIBUJAR',`
${read('conversacion.js')}
const local={'./alarmas.js':evaluacionAlarmas,'./banco.json':bank}
${motor}
`)
if(puesto.includes('fetch(')||!puesto.includes('/*DATOS*/'))throw Error('Plantilla inesperada')
let html=insertar(read('inicio.html'),'APP',read('inicio.js'))
html=insertar(html,'CATALOGO',literal(catalogo))
html=insertar(html,'PUESTO',literal(puesto))
const destino=path.resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-2-PL-16.html')
fs.mkdirSync(path.dirname(destino),{recursive:true})
fs.writeFileSync(destino,html)
console.log(destino)
