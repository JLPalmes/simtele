'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { _electron } = require('playwright');

test('instalación, alarma en la consola, entrega, revisión y persistencia', { timeout: 120000 }, async () => {
  const executablePath = process.env.SIMTELE_TEST_EXE;
  assert.ok(executablePath);
  const profile = mkdtempSync(join(tmpdir(), 'simtele-docente-'));
  let app;
  const launch = () => _electron.launch({ executablePath, args: ['--user-data-dir=' + profile] });
  try {
    app = await launch();
    const teacher = await app.firstWindow();
    await teacher.getByRole('heading', { name: 'SIMTELE Docente', exact: true }).waitFor();
    assert.equal(await teacher.getByText('Prueba individual',{exact:true}).count(),0);
    async function openPractice(teacher, scenario, alias) {
      const open=teacher.getByRole('button',{name:'Abrir aula en la red local'});
      if(await open.count())await open.click();
      const addressLine=teacher.getByLabel('Dirección del aula');
      await addressLine.waitFor();
      const address=await addressLine.inputValue();
      await teacher.getByLabel('Caso para el aula').selectOption(scenario);
      await teacher.getByLabel('Alumnos (un alias por línea)').fill(alias);
      await teacher.getByRole('button',{name:'Generar códigos'}).click();
      const code=await teacher.getByRole('row').filter({hasText:alias}).locator('code').textContent();
      const [student]=await Promise.all([
        app.waitForEvent('window'),
        app.evaluate(async ({BrowserWindow},{address,alias})=>{
          const client=new BrowserWindow({width:1280,height:900,webPreferences:{partition:alias,sandbox:true}});
          await client.loadURL(address);
        },{address,alias})
      ]);
      await student.getByLabel('Código individual').fill(code);
      await student.getByRole('button',{name:'Entrar',exact:true}).click();
      return student;
    }
    const student=await openPractice(teacher,'ESC-8-03','Primera práctica');
    const errors = [];
    student.on('pageerror', error => errors.push(error.message));
    await student.getByRole('button', { name: 'Atender alarma', exact: true }).click();
    await student.getByText('María Rodríguez Vega · SIM-1001',{exact:true}).filter({visible:true}).first().waitFor();
    assert.equal(await student.locator('#learningHelp').count(),0);
    const tabs=student.locator('#fileTabs');
    assert.deepEqual((await tabs.getByRole('button').allTextContents()).slice(0,3),['Usuario','Domicilio','Contactos']);
    assert.equal(await tabs.getByRole('button',{name:/Resumen|Residente|Vivienda|Grupo de contacto/}).count(),0);
    await tabs.getByRole('button',{name:'Domicilio',exact:true}).click();
    await student.locator('#fileBody').getByText('Dirección',{exact:true}).waitFor();
    await tabs.getByRole('button',{name:'Contactos',exact:true}).click();
    await student.locator('#fileBody').getByText('Contactos y recursos (datos ficticios)',{exact:true}).waitFor();
    await tabs.getByRole('button',{name:'Usuario',exact:true}).click();
    await student.getByText('El terminal transmite la alarma', { exact: false }).waitFor();
    await student.getByRole('heading', { name: 'Entrante · Silencio tras pulsación' }).waitFor();
    assert.equal(await student.locator('#updateResourceButton').count(), 0);
    await student.locator('#resourceButton').click();
    await student.locator('#resourceNote').fill('Consultar el estado del terminal.');
    await student.locator('#saveResource').click();
    assert.equal(await student.locator('#resourceButton + #updateResourceButton').count(), 1);
    await student.locator('#updateResourceButton').click();
    await student.locator('#resourceUpdateNote').fill('Confirmado por la unidad.');
    await student.locator('#confirmResourceUpdate').click();
    await student.locator('#finishCall').click();
    await student.getByRole('button', { name: 'Completar valoración', exact: true }).click();
    assert.equal(await student.getByLabel('Prioridad valorada').inputValue(), '');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.getByText('Selecciona una prioridad.', { exact: true }).waitFor();
    await student.getByLabel('Prioridad valorada').selectOption('Alta');
    assert.equal(await student.getByLabel('Clasificación').inputValue(),'');
    await student.getByRole('button',{name:'Registrar valoración'}).click();
    await student.getByText('Selecciona una clasificación.',{exact:true}).waitFor();
    assert.equal(await student.locator('.dialog').getByText(/protocolo/i).count(),0);
    await student.getByLabel('Clasificación').selectOption('Sin respuesta');
    await student.getByLabel('Observaciones de valoración').fill('No se oye respuesta por el terminal.');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.getByRole('heading', { name: 'Cierre de la intervención' }).waitFor();
    await student.locator('#closeOutcome').selectOption('Sin respuesta');
    await student.getByLabel('Síntesis y resultado').fill('Consulté a la unidad y dejé seguimiento.');
    await student.locator('#confirmIncoming').click();
    await student.getByText('Incidencias abiertas (0)',{exact:true}).waitFor();
    await student.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
    await student.getByText('Entregado', { exact: true }).waitFor();
    await teacher.reload();
    await teacher.getByRole('link', { name: 'Por revisar (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByRole('heading', { name: 'Acciones registradas en la consola' }).waitFor();
    assert.equal(await teacher.getByRole('heading',{name:'Pregunta de protocolo'}).count(),0);
    await teacher.getByLabel('Comentario docente').fill('Revisión de práctica guardada.');
    await teacher.locator('[name="rubric-alarma"]').selectOption('logrado');
    await teacher.locator('[name="evidence-alarma"]').fill('Justifica la urgencia ante el silencio.');
    await teacher.getByRole('button', { name: 'Finalizar revisión' }).click();
    await teacher.getByText('Faltan niveles por seleccionar.',{exact:false}).waitFor();
    await teacher.reload();
    assert.equal(await teacher.getByLabel('Comentario docente').inputValue(),'Revisión de práctica guardada.');
    assert.equal(await teacher.locator('[name="rubric-alarma"]').inputValue(),'logrado');
    await teacher.locator('[name="rubric-comunicacion"]').selectOption('logrado');
    await teacher.locator('[name="rubric-continuidad"]').selectOption('no-observado');
    await teacher.getByRole('button', { name: 'Finalizar revisión' }).click();
    await teacher.getByRole('link', { name: 'Revisadas (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByText('Revisión de práctica guardada.', { exact: true }).waitFor();
    await teacher.getByText('Valoración y decisión · Logrado',{exact:true}).waitFor();
    const recovered=await openPractice(teacher,'ESC-8-03','Práctica recuperada');
    await recovered.getByRole('button', { name: 'Atender alarma', exact: true }).click();
    await recovered.locator('#finishCall').click();
    // Load the state of a draft closed without valuation by the previous version.
    await recovered.evaluate(() => {
      const exercise = JSON.parse(document.querySelector('#aulaExercise').textContent);
      const key = Object.keys(localStorage).find(name => name.endsWith('-aula-' + exercise.id));
      const draft = JSON.parse(localStorage.getItem(key));
      draft.revision+=1;
      const call = draft.state.calls.find(item => item.id === 1);
      call.status = 'Finalizada';
      call.closedAt = '2026-12-11T12:00:00.000Z';
      call.closing = { motive: 'Sin respuesta', result: 'Sin respuesta', note: 'Seguimiento anterior conservado.', incomplete: false };
      draft.state.incomingAudit.push({ callId: 1, event: 'Cierre documental', details: call.closing.note });
      localStorage.setItem(key, JSON.stringify(draft));
    });
    await recovered.reload();
    await recovered.getByRole('button', { name: 'Completar valoración pendiente', exact: true }).click();
    await recovered.getByLabel('Prioridad valorada').selectOption('Alta');
    await recovered.getByLabel('Clasificación').selectOption('Sin respuesta');
    await recovered.getByLabel('Observaciones de valoración').fill('Se recuperó la valoración pendiente.');
    await recovered.getByRole('button', { name: 'Registrar valoración' }).click();
    await recovered.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
    await recovered.getByText('Entregado', { exact: true }).first().waitFor();
    await teacher.reload();
    await teacher.getByRole('link', { name: 'Por revisar (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByRole('heading', { name: 'Síntesis y resultado', exact: true }).waitFor();
    await teacher.locator('pre').filter({ hasText: 'Seguimiento anterior conservado.' }).waitFor();
    assert.deepEqual(errors, []);
    await app.close();
    app = await launch();
    const reopened = await app.firstWindow();
    await reopened.getByRole('link', { name: 'Revisadas (1)', exact: true }).click();
    await reopened.locator('summary').click();
    await reopened.getByText('Revisión de práctica guardada.', { exact: true }).waitFor();
    for (const [scenario, titles, priorities, categories] of [
      ['ESC-SIM-01', ['Silencio tras pulsación', 'Soledad al anochecer'], ['Alta', 'Media'], ['Sin respuesta', 'Social/emocional']],
      ['ESC-SIM-02', ['Humo en el rellano', 'Pulsación accidental durante el aseo'], ['Crítica', 'Baja'], ['Seguridad', 'Accidental']]
    ]) {
      const pair=await openPractice(reopened,scenario,scenario);
      await pair.getByText('Pulsador de colgante o muñeca', { exact: false }).first().waitFor();
      await pair.getByText('Terminal fijo', { exact: false }).first().waitFor();
      const queue = pair.locator('#callQueue .callcard').filter({ has: pair.locator('[data-answer]') });
      assert.deepEqual(await queue.locator('strong').allTextContents(), titles);
      if (scenario === 'ESC-SIM-02') await queue.first().getByText('Urgencia comunicada: Crítica').waitFor();
      for (let index = 0; index < titles.length; index++) {
        await queue.first().getByRole('button', { name: 'Atender alarma', exact: true }).click();
        await pair.getByRole('heading', { name: 'Entrante · '+titles[index], exact: true }).waitFor();
        await pair.getByRole('button', { name: 'Valorar y clasificar alarma' }).click();
        assert.equal(await pair.getByLabel('Prioridad valorada').inputValue(), '');
        await pair.getByLabel('Prioridad valorada').selectOption(priorities[index]);
        await pair.getByLabel('Clasificación').selectOption(categories[index]);
        await pair.getByLabel('Observaciones de valoración').fill('Valoración del caso simultáneo.');
        await pair.getByRole('button', { name: 'Registrar valoración' }).click();
        await pair.locator('#finishCall').click();
        await pair.getByRole('button', { name: 'Cerrar registro', exact: true }).click();
        await pair.locator('#closeOutcome').selectOption('Comunicación realizada');
        await pair.getByLabel('Síntesis y resultado').fill('Actuación documentada.');
        await pair.locator('#confirmIncoming').click();
        if (index===0) {
          await pair.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
          await pair.getByText('Atiende, valora y completa el cierre de cada alarma antes de entregar.', { exact: true }).waitFor();
        }
      }
      await pair.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
      await pair.getByText('Entregado', { exact: true }).first().waitFor();
      await reopened.reload();
      await reopened.getByRole('link', { name: 'Por revisar ('+(scenario==='ESC-SIM-01'?2:3)+')', exact: true }).click();
      const delivery = reopened.locator('details').filter({ hasText: scenario==='ESC-SIM-01'?'Simultáneas · silencio y soledad':'Simultáneas · humo confirmado y pulsación' });
      await delivery.locator('summary').click();
      await delivery.getByText('Orden de atención: '+titles.join(' → '), { exact: true }).waitFor();
      await delivery.getByText('Orden del ejercicio: '+titles.join(' → '), { exact: true }).waitFor();
      assert.equal(await delivery.getByText('Origen de activación:', { exact: false }).count(), 2);
      await pair.close();
    }
    const protocol=await openPractice(reopened,'ESC-PRO-01','Práctica de protocolos');
    await protocol.getByRole('button',{name:'Atender alarma',exact:true}).click();
    await protocol.getByRole('button',{name:'Valorar y clasificar alarma'}).click();
    assert.equal(await protocol.locator('.dialog').getByText(/protocolo aplicado/i).count(),0);
    await protocol.getByLabel('Prioridad valorada').selectOption('Baja');
    await protocol.getByLabel('Clasificación').selectOption('Accidental');
    await protocol.getByLabel('Observaciones de valoración').fill('Pulsación accidental confirmada.');
    await protocol.getByRole('button',{name:'Registrar valoración'}).click();
    await protocol.locator('#finishCall').click();
    await protocol.getByRole('button',{name:'Cerrar registro',exact:true}).click();
    await protocol.locator('#closeOutcome').selectOption('Comunicación realizada');
    await protocol.getByLabel('Síntesis y resultado').fill('Confirmado que no necesita ayuda.');
    await protocol.locator('#confirmIncoming').click();
    await protocol.getByRole('button',{name:'Entregar ejercicio',exact:true}).click();
    await protocol.getByRole('heading',{name:'Pregunta del ejercicio'}).waitFor();
    await protocol.getByRole('button',{name:'Registrar respuesta y entregar'}).click();
    await protocol.getByText('Selecciona una respuesta.',{exact:true}).waitFor();
    await protocol.getByRole('radio',{name:'Movilización de recursos'}).check();
    await protocol.getByRole('radio',{name:'Atención de llamadas de no emergencia'}).check();
    assert.equal(await protocol.getByRole('radio',{name:'Movilización de recursos'}).isChecked(),false);
    await protocol.getByRole('button',{name:'Registrar respuesta y entregar'}).click();
    await protocol.getByText('Entregado',{exact:true}).first().waitFor();
    await reopened.reload();
    await reopened.getByRole('link',{name:'Por revisar (4)',exact:true}).click();
    const protocolDelivery=reopened.locator('details').filter({hasText:'Práctica de protocolos'});
    await protocolDelivery.locator('summary').click();
    await protocolDelivery.getByText('Respuesta correcta · Atención de llamadas de no emergencia',{exact:true}).waitFor();
    await protocolDelivery.getByText(/La UD 4 incluye las pulsaciones por error/).waitFor();


  } finally {
    await app?.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});

test('un docente y dos alumnos en la dirección de red del aula', { timeout: 120000 }, async () => {
  const profile = mkdtempSync(join(tmpdir(), 'simtele-red-aula-'));
  const statePath=join(profile,'entregas.json');
  const legacyCode='A0B1-C2D3-E4F5-0617-2839';
  const legacyId='a'.repeat(32);
  writeFileSync(statePath,JSON.stringify([{
    id:legacyId,student:'aula-'+legacyId,studentLabel:'Alumno anterior',scenario:'ESC-8-03',
    console:true,codeHash:createHash('sha256').update(legacyCode.replaceAll('-','')).digest('hex'),
    teacher:'docente',assignedAt:'2026-01-01T10:00:00.000Z'
  }]));
  let app;
  try {
    app = await _electron.launch({ executablePath: process.env.SIMTELE_TEST_EXE, args: ['--user-data-dir=' + profile] });
    const teacher = await app.firstWindow();
    await teacher.getByRole('button', { name: 'Abrir aula en la red local' }).click();
    const addressLine = teacher.getByLabel('Dirección del aula');
    await addressLine.waitFor();
    const address = await addressLine.inputValue();
    assert.equal(await teacher.locator('select[name="scenario"]').count(),1);
    assert.equal(await teacher.getByRole('heading',{name:'Asignar ejercicio',exact:true}).count(),0);
    assert.equal(await teacher.getByText('Prueba individual',{exact:true}).count(),0);
    await teacher.getByLabel('Caso para el aula').selectOption('ESC-8-03');
    await teacher.getByLabel('Alumnos (un alias por línea)').fill('Alumno Uno\nAlumno Dos');
    await teacher.getByRole('button', { name: 'Generar códigos' }).click();
    const codes = await Promise.all(['Alumno Uno','Alumno Dos'].map(name=>
      teacher.getByRole('row').filter({ hasText: name }).locator('code').textContent()));
    assert.notEqual(codes[0],codes[1]);
    for (const code of codes) assert.match(code,/^[2-9A-HJKMNP-Z]{8}$/);

    await teacher.evaluate(()=>{
      document.execCommand=command=>{
        if(command!=='copy')return false;
        window.copiedClassroomLinks=document.getElementById('classroom-link').value;
        return true;
      };
    });
    await teacher.getByRole('button',{name:'Copiar todos los enlaces'}).click();
    const copied=await teacher.evaluate(()=>window.copiedClassroomLinks);
    const personalLinks=new Map(copied.split('\n').map(line=>line.split(' — ')));
    assert.equal(personalLinks.size,2);
    for(const [index,name] of ['Alumno Uno','Alumno Dos'].entries()){
      assert.equal(personalLinks.get(name),address+'/acceso?codigo='+codes[index]);
    }
    await teacher.getByText('2 enlaces personales copiados.',{exact:true}).waitFor();

    async function connect(partition,code,personalLink) {
      const [student] = await Promise.all([
        app.waitForEvent('window'),
        app.evaluate(async ({BrowserWindow},{partition,address})=>{
          const client=new BrowserWindow({width:1280,height:900,webPreferences:{partition,sandbox:true}});
          await client.loadURL(address);
        },{partition,address:personalLink||address})
      ]);
      if(!personalLink){
        await student.getByLabel('Código individual').fill(code);
        await student.getByRole('button',{name:'Entrar',exact:true}).click();
      }
      await student.waitForURL(/\/console\?id=/);
      return student;
    }
    const first = await connect('prueba-alumno-uno',codes[0].toLowerCase());
    let second = await connect('prueba-alumno-dos',codes[1],personalLinks.get('Alumno Dos'));
    const links=[first,second].map(student=>new URL(student.url()).pathname+new URL(student.url()).search);
    assert.notEqual(links[0],links[1]);
    assert.equal((await first.request.get(address+links[1])).status(),404);
    assert.equal((await second.request.get(address+links[0])).status(),404);
    assert.equal((await second.request.post(address+'/open-classroom')).status(),404);
    await teacher.getByRole('link',{name:'Actualizar estado'}).click();
    assert.equal(await teacher.getByText('Ha entrado',{exact:true}).count(),2);

    async function assess(student,note) {
      await student.getByRole('button',{name:'Atender alarma',exact:true}).click();
      await student.getByRole('button',{name:'Valorar y clasificar alarma'}).click();
      await student.getByLabel('Prioridad valorada').selectOption('Alta');
      await student.getByLabel('Clasificación').selectOption('Sin respuesta');
      await student.getByLabel('Observaciones de valoración').fill(note);
      await student.getByRole('button',{name:'Registrar valoración'}).click();
      await student.getByText('Guardado en el aula',{exact:true}).waitFor();
    }
    await Promise.all([assess(first,'Observación privada uno'),assess(second,'Observación privada dos')]);
    await second.close();
    second=await connect('prueba-alumno-dos-reconectado',codes[1]);
    await second.getByText('Borrador recuperado del aula',{exact:true}).waitFor();
    await second.getByRole('button',{name:'Reevaluar alarma'}).click();
    assert.equal(await second.getByLabel('Observaciones de valoración').inputValue(),'Observación privada dos');
    await second.getByRole('button',{name:'Volver',exact:true}).click();

    async function submit(student) {
      await student.locator('#finishCall').click();
      await student.getByRole('button',{name:'Cerrar registro',exact:true}).click();
      await student.locator('#closeOutcome').selectOption('Sin respuesta');
      await student.getByLabel('Síntesis y resultado').fill('Actuación registrada.');
      await student.locator('#confirmIncoming').click();
      // Replay the exact submission in parallel and verify only one is stored.
      await student.evaluate(()=>{
        const original=window.fetch;
        window.fetch=(url,options)=>{
          if(url!=='/submit-console')return original(url,options);
          return Promise.all([original(url,options),original(url,options)]).then(results=>{
            if(results.filter(result=>result.status===409).length!==1)throw Error('La entrega duplicada no se rechazó');
            return results.find(result=>result.ok);
          });
        };
      });
      await student.getByRole('button',{name:'Entregar ejercicio',exact:true}).click();
      await student.getByText('Entregado',{exact:true}).waitFor();
    }
    await Promise.all([submit(first),submit(second)]);
    await teacher.getByRole('link',{name:'Actualizar estado'}).click();
    assert.equal(await teacher.getByText('Entregada',{exact:true}).count(),2);
    for(const [name,comment] of [['Alumno Uno','Comentario privado uno'],['Alumno Dos','Comentario privado dos']]){
      const delivery=teacher.locator('details').filter({has:teacher.locator('summary').filter({hasText:name})});
      await delivery.locator('summary').click();
      await delivery.getByLabel('Comentario docente').fill(comment);
      for(const field of await delivery.locator('select[name^="rubric-"]').all())await field.selectOption('no-observado');
      await delivery.getByRole('button',{name:'Finalizar revisión'}).click();
    }
    await Promise.all([first.reload(),second.reload()]);
    await first.getByText('Comentario privado uno',{exact:true}).waitFor();
    await second.getByText('Comentario privado dos',{exact:true}).waitFor();
    assert.equal(await first.getByText('Comentario privado dos',{exact:true}).count(),0);
    assert.equal(await second.getByText('Comentario privado uno',{exact:true}).count(),0);

    const practiceCard=teacher.locator('article').filter({hasText:'Alumno Uno y 1 más'});
    const goToPractices=()=>teacher.getByRole('link',{name:'Gestionar prácticas',exact:true}).click();
    const goToArchive=()=>teacher.getByRole('link',{name:'Archivo de prácticas',exact:true}).click();
    await goToPractices();
    const archive=practiceCard.getByRole('button',{name:'Archivar práctica'});
    await archive.waitFor();
    assert.equal(await practiceCard.getByRole('link',{name:'Borrar práctica'}).count(),0);
    await archive.click();
    await teacher.getByRole('link',{name:'Revisadas (0)',exact:true}).waitFor();
    await goToArchive();
    await practiceCard.getByText('2 de 2 entregadas',{exact:false}).waitFor();
    await practiceCard.locator('summary').click();
    await practiceCard.getByText('Comentario privado uno',{exact:true}).waitFor();
    await practiceCard.getByText('Comentario privado dos',{exact:true}).waitFor();
    await practiceCard.getByRole('link',{name:'Borrar práctica'}).click();
    await practiceCard.getByRole('button',{name:'Confirmar borrado'}).waitFor();
    assert.equal(JSON.parse(readFileSync(statePath,'utf8')).length,3);
    await practiceCard.getByRole('link',{name:'Cancelar',exact:true}).click();
    await practiceCard.getByRole('button',{name:'Restaurar práctica'}).click();
    await teacher.getByRole('link',{name:'Revisadas (2)',exact:true}).waitFor();
    await goToPractices();
    await archive.click();
    await goToArchive();
    await practiceCard.getByRole('link',{name:'Borrar práctica'}).click();
    await practiceCard.getByRole('button',{name:'Confirmar borrado'}).click();
    await teacher.getByText('No hay prácticas en esta vista.',{exact:true}).waitFor();
    assert.deepEqual(JSON.parse(readFileSync(statePath,'utf8')).map(item=>item.id),[legacyId]);
    await first.goto(address);
    await first.getByRole('heading',{name:'Acceso del alumno'}).waitFor();
    await first.getByLabel('Código individual').fill(codes[0]);
    await first.getByRole('button',{name:'Entrar',exact:true}).click();
    await first.getByText('Código de alumno no válido.',{exact:true}).waitFor();

    const legacy=await connect('codigo-anterior',legacyCode);
    await legacy.waitForURL(/\/console\?id=/);
    await goToPractices();
    const legacyCard=teacher.locator('article').filter({hasText:'Alumno anterior'});
    await legacyCard.getByRole('button',{name:'Archivar práctica'}).click();
    await legacy.reload();
    await legacy.getByText('Práctica archivada',{exact:true}).waitFor();
    await goToArchive();
    await legacyCard.getByRole('button',{name:'Restaurar práctica'}).click();
    await legacy.reload();
    await legacy.getByRole('link',{name:'Abrir en la consola'}).waitFor();

    await teacher.getByRole('link',{name:'Modo aula',exact:true}).click();
    await teacher.getByRole('button',{name:'Cerrar aula',exact:true}).click();
    await teacher.getByRole('button',{name:'Abrir aula en la red local'}).waitFor();
  } finally {
    await app?.close();
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});

test('banco completo y recorridos de agenda, saliente y expediente en el aula', { timeout: 120000 }, async () => {
  const profile = mkdtempSync(join(tmpdir(), 'simtele-banco-'));
  let app;
  const exercises = [
    { id:'ESC-6-01', title:'Seguimiento al día siguiente de una caída', alias:'Agenda', first:'nadie contesta', reply:'Sigo con molestias', result:'Comunicación realizada' },
    { id:'ESC-7-02', title:'Contactar con vecino autorizado', alias:'Saliente', reply:'persona vecina autorizada', result:'Comunicación realizada' },
    { id:'ESC-9-06', title:'Solicitud de cambio de titularidad', alias:'Expediente', result:'Elevar a supervisión' },
    { id:'ESC-TURNO-01', title:'Turno · agendas, alarma y relevo', alias:'Turno' }
  ];

  async function complete(student, exercise, mode) {
    await student.getByRole('heading', { name:({Agenda:'Agenda · ',Saliente:'Llamada saliente · '}[exercise.alias]||'')+exercise.title, exact:true }).waitFor();
    assert.equal(await student.locator('article').count(),1);
    if(exercise.alias==='Turno'){
      const click=name=>student.getByRole('button',{name,exact:true}).click();
      const form=button=>student.locator('form').filter({has:student.getByRole('button',{name:button,exact:true})});
      const fill=button=>form(button).locator('textarea[name="note"]').fill('Prueba aula · turno.');
      await click('Marcar · Confirmar vuelta al domicilio');
      await fill('Registrar como atendida');
      await click('Registrar como atendida');
      await student.getByRole('heading',{name:'Alarma sobrevenida'}).waitFor();
      await student.locator('select[name="priority"]').selectOption('Alta');
      await student.locator('select[name="resource"]').selectOption('Contacto autorizado');
      await fill('Registrar actuación de la alarma');
      await click('Registrar actuación de la alarma');
      await click('Marcar · Recordatorio de cita');
      await fill('Aplazar hasta las 10:00');
      await click('Aplazar hasta las 10:00');
      await student.reload();
      await click('Avanzar a las 10:00');
      await click('Marcar · Recordatorio de cita');
      await fill('Registrar como atendida');
      await click('Registrar como atendida');
      await fill('Entregar relevo');
      await student.getByLabel('Responsable del seguimiento').fill('Turno siguiente');
      await student.getByLabel('Siguiente acción').fill('Realizar seguimiento de bienestar');
      await click('Entregar relevo');
      await student.getByText('Entregado',{exact:true}).waitFor();
      return;
    }
    if (exercise.alias==='Expediente') {
      assert.equal(await student.getByLabel('Decisión').locator('option[value="Aplicar cambio"]').count(),0);
      await student.getByLabel('Decisión').selectOption(exercise.result);
      await student.getByLabel('Procedencia').fill('Tercero sin autorización acreditada');
      await student.getByLabel('Propuesta y justificación').fill('Elevo a supervisión. Prueba '+mode);
    } else {
      await student.getByRole('button',{name:'Iniciar llamada simulada'}).click();
      if (exercise.first) {
        await student.getByText(exercise.first,{exact:false}).waitFor();
        await student.getByRole('button',{name:'Reintentar llamada'}).click();
      }
      await student.getByText(exercise.reply,{exact:false}).waitFor();
      await student.locator('select[name="result"]').selectOption(exercise.result);
      if(exercise.alias==='Agenda')await student.getByLabel('Dejar la agenda').selectOption('Atendida');
      await student.getByLabel('Síntesis y resultado').fill('Prueba '+mode+' · '+exercise.alias);
    }
    await student.getByRole('button',{name:'Entregar ejercicio'}).click();
    await student.getByText('Entregado',{exact:true}).waitFor();
  }

  try {
    app=await _electron.launch({executablePath:process.env.SIMTELE_TEST_EXE,args:['--user-data-dir='+profile]});
    const teacher=await app.firstWindow();
    await teacher.getByRole('button',{name:'Abrir aula en la red local'}).click();
    const addressLine=teacher.getByLabel('Dirección del aula');
    await addressLine.waitFor();
    const address=await addressLine.inputValue();
    const classroom=teacher.locator('form[action="/prepare-classroom"] select[name="scenario"]');
    await classroom.waitFor();
    assert.equal(await classroom.locator('option').count(),181);
    const students=[];
    for(const exercise of exercises){
      await classroom.selectOption(exercise.id);
      await teacher.getByLabel('Alumnos (un alias por línea)').fill(exercise.alias);
      await teacher.getByRole('button',{name:'Generar códigos'}).click();
      const code=await teacher.getByRole('row').filter({hasText:exercise.alias}).locator('code').textContent();
      const [student]=await Promise.all([
        app.waitForEvent('window'),
        app.evaluate(async ({BrowserWindow},{partition,address})=>{
          const client=new BrowserWindow({width:1280,height:900,webPreferences:{partition,sandbox:true}});
          await client.loadURL(address);
        },{partition:'banco-'+exercise.alias,address})
      ]);
      await student.getByLabel('Código individual').fill(code);
      await student.getByRole('button',{name:'Entrar',exact:true}).click();
      students.push(student);
    }
    await Promise.all(students.map((student,index)=>complete(student,exercises[index],'aula')));
    await teacher.getByRole('link',{name:'Actualizar estado'}).click();
    assert.equal(await teacher.getByText('Entregada',{exact:true}).count(),exercises.length);
    for(const exercise of exercises){
      const delivery=teacher.locator('details').filter({has:teacher.locator('summary').filter({
        hasText:exercise.alias+' · '+exercise.title
      })});
      await delivery.locator('summary').click();
      await delivery.locator('pre').getByText('Prueba aula',{exact:false}).waitFor();
      if(exercise.alias==='Turno'){
        await delivery.getByRole('heading',{name:'Registro del turno validado por el sistema'}).waitFor();
        await delivery.getByText(/10:00 · Agenda disponible de nuevo/).waitFor();
      }
    }
  } finally {
    await app?.close();
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});

test('la práctica libre arranca sin alarma y deja elegir el escenario', {timeout:60000}, async()=>{
  const profile=mkdtempSync(join(tmpdir(),'simtele-libre-'));
  let app;
  try {
    app=await _electron.launch({executablePath:process.env.SIMTELE_TEST_EXE,args:['--user-data-dir='+profile]});
    await app.firstWindow();
    const [standalone]=await Promise.all([
      app.waitForEvent('window'),
      app.evaluate(async ({app,BrowserWindow})=>{
        const client=new BrowserWindow({width:1280,height:900,webPreferences:{partition:'libre',sandbox:true}});
        await client.loadFile(app.getAppPath()+'/prototipo/v0.14.5/index.html');
      })
    ]);
    await standalone.getByRole('button',{name:'Sesión: Práctica libre'}).waitFor();
    const help=standalone.locator('#learningHelp');
    assert.equal(await help.getAttribute('open'),null);
    await help.getByText('Ayuda de aprendizaje',{exact:true}).click();
    await help.getByLabel('Consultar un protocolo').selectOption('P11');
    await help.getByText('Recoger síntomas de avería',{exact:true}).waitFor();
    await help.getByText('Ayuda de aprendizaje',{exact:true}).click();
    await standalone.getByText('No hay alarmas pendientes.',{exact:true}).waitFor();
    assert.equal(await standalone.locator('#followButton').isDisabled(),true);
    for(const [person, origin] of [['SIM-1001','tecnico'],['SIM-1002','sobremesa'],['SIM-1003','pulsador']]){
      await standalone.locator('#simulate').click();
      await standalone.locator('#alarmPerson').selectOption(person);
      await standalone.locator('#alarmOrigin').selectOption(origin);
      await standalone.locator('#confirmAlarm').click();
    }
    const queue=standalone.locator('#callQueue [data-answer]');
    assert.deepEqual(await queue.evaluateAll(buttons=>buttons.map(button=>button.dataset.answer)),['3','2','1']);
    await queue.first().click();
    assert.equal(await standalone.locator('#followButton').isEnabled(),true);
    await standalone.locator('#finishCall').click();
    assert.equal(await standalone.locator('#followButton').isDisabled(),true);
    await standalone.locator('#reset').click();
    await standalone.locator('#confirmReset').click();
    await standalone.locator('#simulate').click();
    await standalone.locator('#alarmScenario').selectOption('5');
    await standalone.locator('#confirmAlarm').click();
    await standalone.locator('#callQueue').getByText('Riesgo ambiental',{exact:true}).waitFor();
    await standalone.reload();
    await standalone.locator('#callQueue').getByText('Riesgo ambiental',{exact:true}).waitFor();
    await standalone.evaluate(()=>{
      const key=Object.keys(localStorage).find(name=>name.endsWith('-original'));
      const saved=JSON.parse(localStorage.getItem(key));
      saved.calls[0].id=2;
      for(const event of saved.incomingAudit)event.callId=2;
      saved.calls.unshift({id:1,person:'SIM-1001',type:'Alarma personal · posible caída',
        priority:'Alta',direction:'Entrante',status:'Pendiente'});
      window.addEventListener('pagehide',()=>localStorage.setItem(key,JSON.stringify(saved)),{once:true});
    });
    await standalone.reload();
    await standalone.locator('#callQueue').getByText('Riesgo ambiental',{exact:true}).waitFor();
    assert.equal(await standalone.locator('#callQueue').getByText('Alarma personal · posible caída',{exact:true}).count(),0);
  } finally {
    await app?.close();
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});

test('audio bidireccional de alarma y de agenda con reintento', {timeout: 150000}, async()=>{
  const profile=mkdtempSync(join(tmpdir(),'simtele-audio-'));
  const studentProfile=mkdtempSync(join(tmpdir(),'simtele-perfil-alumno-'));
  let app, studentApp;
  try {
    app=await _electron.launch({executablePath:process.env.SIMTELE_TEST_EXE,
      args:['--user-data-dir='+profile,'--use-fake-device-for-media-stream']});
    const teacher=await app.firstWindow();
    await teacher.getByRole('button',{name:'Abrir aula en la red local'}).click();
    const addressLine=teacher.getByLabel('Dirección del aula');
    await addressLine.waitFor();
    const address=await addressLine.inputValue();

    async function prepare(scenario, alias) {
      await teacher.getByLabel('Caso para el aula').selectOption(scenario);
      await teacher.getByLabel('Alumnos (un alias por línea)').fill(alias);
      await teacher.getByLabel('Interpretación en directo con audio').check();
      await teacher.getByRole('button',{name:'Generar códigos'}).click();
      const entry=teacher.getByRole('row').filter({hasText:alias});
      const code=await entry.locator('code').textContent();
      studentApp=await _electron.launch({ executablePath:process.env.SIMTELE_TEST_STUDENT_EXE,
        args:['--user-data-dir='+studentProfile,'--use-fake-device-for-media-stream'] });
      const student=await studentApp.firstWindow();
      await student.getByRole('heading',{name:'Entrar como alumno'}).waitFor();
      assert.equal(await student.getByRole('button',{name:'Abrir aula en la red local'}).count(),0);
      assert.deepEqual(await studentApp.evaluate(({app,Menu})=>{
        const fs=process.getBuiltinModule('node:fs');
        const join=process.getBuiltinModule('node:path').join;
        return [app.getName(), Menu.getApplicationMenu()===null,
          fs.existsSync(join(app.getAppPath(),'aula/server.cjs')),
          fs.existsSync(join(app.getAppPath(),'escritorio/main.cjs'))];
      }),['SIMTELE 2 Alumno',true,false,false]);
      await student.getByLabel('Dirección del aula').fill(address);
      await student.getByRole('button',{name:'Conectar al aula'}).click();
      await student.getByLabel('Código individual').fill(code);
      await student.getByRole('button',{name:'Entrar',exact:true}).click();
      assert.equal(await student.evaluate(()=>window.isSecureContext),true);
      await entry.getByRole('link',{name:'Abrir audio'}).click();
      return student;
    }

    async function hear(page) {
      await page.getByText('Comunicación en curso',{exact:true}).first().waitFor();
      await page.waitForFunction(()=>document.querySelector('#audioRemote').srcObject?.getAudioTracks()[0]?.readyState==='live');
      assert.ok(await page.evaluate(async ()=>{
        const audio=document.querySelector('#audioRemote');
        await audio.play();
        const context=new AudioContext();
        await context.resume();
        const analyser=context.createAnalyser();
        context.createMediaStreamSource(audio.srcObject).connect(analyser);
        const samples=new Float32Array(analyser.fftSize);
        try {
          for(let index=0;index<30;index++){
            analyser.getFloatTimeDomainData(samples);
            if(samples.some(value=>Math.abs(value)>.001))return true;
            await new Promise(resolve=>setTimeout(resolve,150));
          }
          return false;
        }finally{await context.close();}
      }),'El audio remoto debe contener señal en ambos sentidos');
    }

    const alarm=await prepare('ESC-1-02','Alumno alarma audio');
    assert.equal(await alarm.getByRole('button',{name:'Atender alarma',exact:true}).count(),0);
    await teacher.getByRole('button',{name:'Lanzar alarma'}).click();
    await alarm.getByRole('button',{name:'Atender alarma',exact:true}).click();
    await Promise.all([hear(teacher),hear(alarm)]);
    await alarm.getByRole('button',{name:'Silenciar micrófono'}).click();
    await alarm.getByRole('button',{name:'Activar micrófono'}).click();
    await alarm.locator('#finishCall').click();
    await teacher.waitForFunction(()=>document.querySelector('#audioStatus').textContent==='Comunicación realizada');
    await alarm.getByRole('button',{name:'Completar valoración',exact:true}).click();
    await alarm.getByLabel('Prioridad valorada').selectOption('Alta');
    await alarm.getByLabel('Clasificación').selectOption('Sanitaria');
    await alarm.getByLabel('Observaciones de valoración').fill('Valoración tras hablar con la persona usuaria.');
    await alarm.getByRole('button',{name:'Registrar valoración'}).click();
    await alarm.locator('#closeOutcome').selectOption('Comunicación realizada');
    await alarm.getByLabel('Síntesis y resultado').fill('Informe de la alarma con audio.');
    await alarm.locator('#confirmIncoming').click();
    await alarm.getByRole('button',{name:'Entregar ejercicio',exact:true}).click();
    await alarm.getByText('Entregado',{exact:true}).waitFor();
    await studentApp.close();
    studentApp=null;
    await teacher.getByRole('link',{name:'Volver al puesto docente'}).click();

    const agenda=await prepare('ESC-6-01','Alumno agenda audio');
    await agenda.getByRole('link',{name:'Llamar con audio'}).click();
    await agenda.getByRole('button',{name:'Marcar agenda'}).click();
    await teacher.getByRole('button',{name:'Simular sin respuesta'}).click();
    await agenda.waitForFunction(()=>document.querySelector('#audioStatus').textContent==='Sin respuesta');
    await teacher.getByText('Sigo con molestias desde la caída.',{exact:false}).waitFor();
    await agenda.getByRole('button',{name:'Reintentar llamada'}).click();
    await teacher.getByRole('button',{name:'Contestar con audio'}).click();
    await Promise.all([hear(teacher),hear(agenda)]);
    await teacher.getByRole('button',{name:'Colgar',exact:true}).click();
    await agenda.waitForFunction(()=>document.querySelector('#audioStatus').textContent==='Comunicación realizada');
    await agenda.getByRole('link',{name:'Volver a la agenda'}).click();
    await agenda.getByRole('heading',{name:'Intentos de llamada'}).waitFor();
    await agenda.locator('select[name="result"]').selectOption('Comunicación realizada');
    await agenda.getByLabel('Dejar la agenda').selectOption('Atendida');
    await agenda.getByLabel('Síntesis y resultado').fill('Segundo intento atendido por la persona usuaria.');
    await agenda.getByRole('button',{name:'Entregar ejercicio',exact:true}).click();
    await agenda.getByText('Entregado',{exact:true}).waitFor();
    assert.equal(await agenda.locator('article ol li').count(),2);
    await teacher.getByRole('link',{name:'Volver al puesto docente'}).click();
    await teacher.getByRole('link',{name:'Por revisar (2)',exact:true}).waitFor();
    const records=JSON.parse(readFileSync(join(profile,'entregas.json'),'utf8'));
    assert.deepEqual(records.find(record=>record.studentLabel==='Alumno agenda audio').attempts.map(item=>item.outcome),
      ['Sin respuesta','Comunicación realizada']);
    assert.ok(!JSON.stringify(records).includes('a=fingerprint'));
  } finally {
    await studentApp?.close();
    await app?.close();
    rmSync(studentProfile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});

test('piloto de IA local: conversación entrante y agenda con reintento', {timeout:120000},async()=>{
  const {createServer}=require('node:http');
  const profile=mkdtempSync(join(tmpdir(),'simtele-ia-'));
  const requests=[];
  const ollama=createServer(async (req,res)=>{
    const chunks=[];
    for await(const chunk of req)chunks.push(chunk);
    const body=chunks.length?JSON.parse(Buffer.concat(chunks).toString()):null;
    const message=body?.messages?.at(-1)?.content||'';
    const text=message.includes('avisemos')?'Sí, por favor, avise a mi hija Elena.':
      message.includes('qué parte')?'Estoy en el cuarto de baño, al lado de la bañera.':'Todavía me molesta la cadera.';
    requests.push({path:req.url,model:body?.model});
    const result=req.url==='/api/tags'?{models:[{name:'qwen3:4b'},{name:'gemma3:4b'}]}:
      {message:{content:JSON.stringify({respuesta:text})}};
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result));
  });
  let app;
  try{
    await new Promise((resolve,reject)=>ollama.listen(11434,'127.0.0.1',resolve).once('error',reject));
    app=await _electron.launch({executablePath:process.env.SIMTELE_TEST_EXE,args:['--user-data-dir='+profile]});
    const teacher=await app.firstWindow();
    await teacher.getByRole('link',{name:'Preparar modelos de IA local'}).click();
    assert.equal(await teacher.getByText('Instalado',{exact:true}).count(),2);
    await teacher.getByRole('link',{name:'Volver al aula'}).click();
    await teacher.getByRole('button',{name:'Abrir aula en la red local'}).click();
    const addressLine=teacher.getByLabel('Dirección del aula');
    await addressLine.waitFor();
    const address=await addressLine.inputValue();
    async function prepare(scenario,model,alias){
      await teacher.getByLabel('Caso para el aula').selectOption(scenario);
      await teacher.getByLabel('Interlocutor de IA en texto').selectOption(model);
      await teacher.getByLabel('Alumnos (un alias por línea)').fill(alias);
      await teacher.getByRole('button',{name:'Generar códigos'}).click();
      const code=await teacher.getByRole('row').filter({hasText:alias}).locator('code').textContent();
      const [student]=await Promise.all([
        app.waitForEvent('window'),
        app.evaluate(async ({BrowserWindow},{address,alias})=>{
          const client=new BrowserWindow({width:1280,height:900,webPreferences:{partition:alias,sandbox:true}});
          await client.loadURL(address);
        },{address,alias})
      ]);
      await student.getByLabel('Código individual').fill(code);
      await student.getByRole('button',{name:'Entrar',exact:true}).click();
      await student.waitForURL(/\/console\?id=/);
      return student;
    }
    const alarm=await prepare('ESC-1-02','qwen3:4b','Piloto alarma');
    assert.equal(await alarm.getByLabel('Mensaje del operador').count(),0);
    await alarm.getByRole('button',{name:'Atender alarma',exact:true}).click();
    await alarm.getByLabel('Mensaje del operador').fill('¿En qué parte de la casa está?');
    await alarm.getByRole('button',{name:'Enviar mensaje',exact:true}).click();
    await alarm.getByText('Estoy en el cuarto de baño, al lado de la bañera.',{exact:true}).waitFor();
    await alarm.getByLabel('Mensaje del operador').fill('¿Quiere que avisemos a un familiar?');
    await alarm.getByRole('button',{name:'Enviar mensaje',exact:true}).click();
    await alarm.getByText('Sí, por favor, avise a mi hija Elena.',{exact:true}).waitFor();
    await alarm.getByRole('button',{name:'Terminar conversación y documentar'}).click();
    assert.equal(await alarm.getByRole('button',{name:'Atender alarma',exact:true}).count(),0);
    await alarm.getByRole('button',{name:'Completar valoración',exact:true}).click();
    await alarm.getByLabel('Prioridad valorada').selectOption('Alta');
    await alarm.getByLabel('Clasificación').selectOption('Sanitaria');
    await alarm.getByLabel('Observaciones de valoración').fill('Registro de la conversación en texto.');
    await alarm.getByRole('button',{name:'Registrar valoración'}).click();
    await alarm.locator('#closeOutcome').selectOption('Comunicación realizada');
    await alarm.getByLabel('Síntesis y resultado').fill('Informe de alarma.');
    await alarm.locator('#confirmIncoming').click();
    await alarm.getByRole('button',{name:'Entregar ejercicio',exact:true}).click();
    await alarm.getByText('Entregado',{exact:true}).waitFor();

    const agenda=await prepare('ESC-6-01','gemma3:4b','Piloto agenda');
    await agenda.getByRole('button',{name:'Realizar llamada'}).click();
    await agenda.getByText('Sin respuesta',{exact:true}).waitFor();
    assert.equal(requests.filter(item=>item.path==='/api/chat').length,2);
    await agenda.getByRole('button',{name:'Reintentar llamada'}).click();
    await agenda.getByLabel('Mensaje del operador').fill('¿Cómo se encuentra hoy?');
    await agenda.getByRole('button',{name:'Enviar mensaje'}).click();
    await agenda.getByText(/Todavía me molesta la cadera/).waitFor();
    await agenda.getByRole('button',{name:'Terminar conversación y documentar'}).click();
    await agenda.locator('select[name="result"]').selectOption('Comunicación realizada');
    await agenda.getByLabel('Dejar la agenda').selectOption('Atendida');
    await agenda.getByLabel('Síntesis y resultado').fill('Informe de agenda con reintento.');
    await agenda.getByRole('button',{name:'Entregar ejercicio',exact:true}).click();
    await agenda.getByText('Entregado',{exact:true}).waitFor();
    assert.deepEqual(requests.filter(item=>item.path==='/api/chat').map(item=>item.model),['qwen3:4b','qwen3:4b','gemma3:4b']);
    const records=JSON.parse(readFileSync(join(profile,'entregas.json'),'utf8'));
    assert.deepEqual(records.find(item=>item.studentLabel==='Piloto agenda').attempts.map(item=>item.outcome),
      ['Sin respuesta','Comunicación realizada']);
    assert.ok(records.find(item=>item.studentLabel==='Piloto agenda').aiDialogue.turns.some(turn=>
      turn.role==='user'&&turn.text==='¿Cómo se encuentra hoy?'));
    await teacher.reload();
    const delivery=teacher.locator('details').filter({has:teacher.locator('summary').filter({hasText:'Piloto agenda'})});
    await delivery.locator('summary').click();
    const transcript=delivery.getByRole('list',{name:'Conversación de la llamada'});
    await transcript.getByText('¿Cómo se encuentra hoy?',{exact:true}).waitFor();
    await transcript.getByText('Todavía me molesta la cadera.',{exact:true}).waitFor();
  }finally{
    await app?.close();
    ollama.closeAllConnections();
    ollama.close();
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});

test('Serie 2 · acceso personal, diálogo y entrega desde los dos instaladores', {timeout:90000},async()=>{
  const root=mkdtempSync(join(tmpdir(),'simtele2-'));
  let app,client;
  try{
    app=await _electron.launch({executablePath:process.env.SIMTELE_TEST_EXE,args:['--user-data-dir='+join(root,'docente')]});
    const teacher=await app.firstWindow();
    const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click();
    await click(teacher,'Abrir aula en la red local');
    const address=await teacher.locator('#classroom-address').inputValue();
    await teacher.selectOption('[name=scenario]','P2-0');
    await teacher.fill('[name=students]','Operador de prueba');
    await click(teacher,'Generar códigos');
    const row=teacher.getByRole('row').filter({hasText:'Operador de prueba'});
    const code=await row.locator('code').textContent();
    client=await _electron.launch({executablePath:process.env.SIMTELE_TEST_STUDENT_EXE,args:['--user-data-dir='+join(root,'alumno')]});
    const student=await client.firstWindow();
    await student.getByRole('heading',{name:'Entrar como alumno'}).waitFor();
    assert.equal(new URL(student.url()).protocol,'file:');
    await student.getByLabel('Dirección del aula').fill('dirección incompleta');
    await click(student,'Conectar al aula');
    await student.getByRole('alert').waitFor();
    await student.getByLabel('Dirección del aula').fill(address+'/acceso?codigo='+code);
    await click(student,'Conectar al aula');
    await click(student,'Atender');
    await student.fill('#speech','¿Qué ha pasado?');
    await click(student,'Enviar');
    await student.locator('#chat').getByText(/en el suelo/).first().waitFor();
    await row.getByRole('link',{name:'Observar'}).click();
    await teacher.locator('#content').getByText(/en el suelo/).first().waitFor();
    await click(teacher,'Pausar');
    await student.waitForFunction(()=>s.teacherPaused);
    await click(teacher,'Reanudar');
    await student.waitForFunction(()=>!s.teacherPaused);
    await teacher.getByRole('link',{name:/Modo aula/}).click();
    await click(student,'Revisar y entregar');
    await student.getByText(/Sin entregar ·/).first().waitFor();
    await click(student,'Volver al turno');
    await student.locator('#chat').getByText(/en el suelo/).first().waitFor();
    await click(student,'Revisar y entregar');
    await click(student,'Entregar al docente');
    await student.getByText('Entregado',{exact:true}).waitFor();
    await teacher.reload();
    await row.getByRole('link',{name:'Revisar entrega'}).click();
    await teacher.getByText('Revisión del puesto 2',{exact:true}).waitFor();
    assert.match(await teacher.textContent('body'),/en el suelo/);
  }finally{
    await client?.close();await app?.close();
    rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});
