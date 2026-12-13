'use strict';

const {converse,models,pilots}=require('../aula/ia.cjs');

const cases={
  'ESC-1-02':[
    'Buenos días, le atiende teleasistencia. ¿En qué parte de la casa está?',
    '¿Cómo se ha caído? ¿Le duele algo?',
    '¿Puede incorporarse? ¿Hay alguien con usted?',
    '¿Quiere que avisemos a un familiar?',
    'Su hija ya va de camino. Yo seguiré hablando con usted por el terminal.',
    'María, mientras llega Elena, ¿me oye bien? No intente levantarse.',
    '¿Qué ha entendido que vamos a hacer ahora?',
    'Gracias, María. Voy a cerrar esta comunicación. Hasta luego.'
  ],
  'ESC-6-01':[
    'Buenos días, soy Ana de teleasistencia. Le vuelvo a llamar por la caída de ayer. ¿Cómo está hoy?',
    '¿Cómo se desplaza por casa? ¿Está acompañada ahora?',
    '¿Quiere que avisemos a un familiar?',
    'Entendido. Su hija ya va de camino y llegará esta tarde.',
    'De acuerdo, mientras llega Elena, ¿le parece que le volvamos a llamar mañana?',
    'Antes de acabar, ¿me dice con sus palabras qué hemos acordado?',
    'Muchas gracias por atenderme. Hasta mañana.'
  ]
};

async function main(){
  const modelList=process.argv.slice(2);
  for(const model of modelList.length?modelList:Object.keys(models)){
    for(const [scenario,questions] of Object.entries(cases)){
      const turns=[{role:'assistant',text:pilots[scenario].greeting}];
      for(const text of questions){
        turns.push({role:'user',text});
        const answer=await converse(model,scenario,turns);
        turns.push({role:'assistant',text:answer.text});
        console.log(JSON.stringify({model,scenario,question:text,...answer}));
      }
    }
  }
}

if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={cases};
