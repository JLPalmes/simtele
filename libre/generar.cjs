'use strict';
// Genera un solo documento. Los módulos de Node se resuelven durante el empaquetado.
const fs=require('node:fs'),path=require('node:path')
const {cases}=require('../puesto/aula.cjs')
const bank=require('../puesto/banco.json')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const literal=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const catalogo=Object.entries(cases).map(([id,c])=>{
 const ficha=bank.profiles.find(p=>p.id===c.profile)
 const nivel=!ficha||['Alta','Crítica'].includes(ficha.priority)||/^ESC-(8|10)-/.test(c.profile)?'Avanzada':/^ESC-(4|6)-/.test(c.profile)?'Inicial':'Intermedia'
 const areas=['Presentación','Escucha activa','Registro de actuaciones','Cierre']
 if(!ficha||ficha.route==='Entrante')areas.push('Recogida de información','Valoración de alarmas')
 if(!ficha||['Alta','Crítica'].includes(ficha.priority))areas.push('Movilización de recursos')
 if(!ficha||ficha.route!=='Entrante')areas.push('Objetivo de agenda')
 return {nivel,areas,id,title:c.title,variant:c.variant,profile:c.profile,criterio:require('../puesto/criterios-agenda.cjs')[c.profile],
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
let puesto=read('../puesto/index.html').replace('</style>', `
button:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:3px solid #00695e;outline-offset:2px}
.reflexion textarea{display:block;width:100%;font:inherit;margin:5px 0 14px}
.reflexion label{display:block;font-weight:bold}
@media(min-width:900px) and (max-width:1119px){body{zoom:.8}}
</style>`)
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
const destino=path.resolve(__dirname,'../dist/libre/SIMTELE-Practica-Libre-2.0.0-RC4.html')
fs.mkdirSync(path.dirname(destino),{recursive:true})
fs.writeFileSync(destino,html)
console.log(destino)
