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
    await teacher.getByRole('link', {name:'Prueba individual',exact:true}).click();
    await teacher.getByRole('heading', {name:'Asignar ejercicio',exact:true}).waitFor();
    assert.equal(await teacher.locator('select[name="scenario"]').count(),1);
    assert.equal(await teacher.getByRole('button',{name:'Abrir aula en la red local'}).count(),0);
    await teacher.getByLabel('Caso').selectOption('ESC-8-03');
    await teacher.getByRole('button', { name: 'Preparar ejercicio' }).click();
    const alarmLink = teacher.getByRole('link', { name: 'Abrir consola del alumno' });
    await alarmLink.waitFor();
    const [student] = await Promise.all([app.waitForEvent('window', { timeout: 15000 }), alarmLink.click({ noWaitAfter: true })]);
    const errors = [];
    student.on('pageerror', error => errors.push(error.message));
    await student.getByRole('button', { name: 'Atender alarma', exact: true }).click();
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
    await student.getByLabel('Clasificación').selectOption('Sin respuesta');
    await student.getByLabel('Observaciones de valoración').fill('No se oye respuesta por el terminal.');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.getByRole('heading', { name: 'Cierre de la intervención' }).waitFor();
    await student.locator('#closeOutcome').selectOption('Sin respuesta');
    await student.getByLabel('Actuaciones y seguimiento').fill('Consulté a la unidad y dejé seguimiento.');
    await student.locator('#confirmIncoming').click();
    await student.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
    await student.getByText('Entregado', { exact: true }).waitFor();
    await teacher.getByRole('link', { name: 'Por revisar (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByRole('heading', { name: 'Acciones registradas en la consola' }).waitFor();
    await teacher.getByLabel('Comentario docente').fill('Revisión de práctica guardada.');
    await teacher.getByRole('button', { name: 'Guardar revisión' }).click();
    await teacher.getByRole('link', { name: 'Revisadas (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByText('Revisión de práctica guardada.', { exact: true }).waitFor();
    await teacher.getByLabel('Caso').selectOption('ESC-8-03');
    await teacher.getByRole('button', { name: 'Preparar ejercicio' }).click();
    await alarmLink.click({ noWaitAfter: true });
    await student.getByRole('button', { name: 'Atender alarma', exact: true }).click();
    await student.locator('#finishCall').click();
    // Load the state of a draft closed without valuation by the previous version.
    await student.evaluate(() => {
      const exercise = JSON.parse(document.querySelector('#aulaExercise').textContent);
      const key = Object.keys(localStorage).find(name => name.endsWith('-aula-' + exercise.id));
      const draft = JSON.parse(localStorage.getItem(key));
      const call = draft.calls.find(item => item.id === 1);
      call.status = 'Finalizada';
      call.closedAt = '2026-12-11T12:00:00.000Z';
      call.closing = { motive: 'Sin respuesta', result: 'Sin respuesta', note: 'Seguimiento anterior conservado.', incomplete: false };
      draft.incomingAudit.push({ callId: 1, event: 'Cierre documental', details: call.closing.note });
      // Navigate only after pagehide has saved the original state.
      window.addEventListener('pagehide', () => localStorage.setItem(key, JSON.stringify(draft)), { once: true });
    });
    await student.reload();
    await student.getByRole('button', { name: 'Completar valoración pendiente', exact: true }).click();
    await student.getByLabel('Prioridad valorada').selectOption('Alta');
    await student.getByLabel('Clasificación').selectOption('Sin respuesta');
    await student.getByLabel('Observaciones de valoración').fill('Se recuperó la valoración pendiente.');
    await student.getByRole('button', { name: 'Registrar valoración' }).click();
    await student.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
    await student.getByText('Entregado', { exact: true }).first().waitFor();
    await teacher.getByRole('link', { name: 'Por revisar (1)', exact: true }).click();
    await teacher.locator('summary').click();
    await teacher.getByRole('heading', { name: 'Actuaciones y seguimiento', exact: true }).waitFor();
    await teacher.locator('pre').filter({ hasText: 'Seguimiento anterior conservado.' }).waitFor();
    assert.deepEqual(errors, []);
    await app.close();
    app = await launch();
    const reopened = await app.firstWindow();
    await reopened.getByRole('link', { name: 'Revisadas (1)', exact: true }).click();
    await reopened.locator('summary').click();
    await reopened.getByText('Revisión de práctica guardada.', { exact: true }).waitFor();
    await reopened.getByRole('link', {name:'Prueba individual',exact:true}).click();
    for (const [scenario, titles, priorities, categories] of [
      ['ESC-SIM-01', ['Silencio tras pulsación', 'Soledad al anochecer'], ['Alta', 'Media'], ['Sin respuesta', 'Social/emocional']],
      ['ESC-SIM-02', ['Humo en el rellano', 'Pulsación accidental durante el aseo'], ['Crítica', 'Baja'], ['Seguridad', 'Accidental']]
    ]) {
      await reopened.getByLabel('Caso').selectOption(scenario);
      await reopened.getByRole('button', { name: 'Preparar ejercicio' }).click();
      const link = reopened.getByRole('link', { name: 'Abrir consola del alumno' });
      const [pair] = await Promise.all([
        app.waitForEvent('window', { timeout: 15000 }),
        link.click({ noWaitAfter: true })
      ]);
      await pair.getByText('Pulsador de colgante o muñeca', { exact: false }).first().waitFor();
      await pair.getByText('Comunicador de sobremesa', { exact: false }).first().waitFor();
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
        await pair.getByLabel('Actuaciones y seguimiento').fill('Actuación documentada.');
        await pair.locator('#confirmIncoming').click();
        if (index===0) {
          await pair.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
          await pair.getByText('Atiende, valora y completa el cierre de cada alarma antes de entregar.', { exact: true }).waitFor();
        }
      }
      await pair.getByRole('button', { name: 'Entregar ejercicio', exact: true }).click();
      await pair.getByText('Entregado', { exact: true }).first().waitFor();
      await reopened.getByRole('link', { name: 'Por revisar ('+(scenario==='ESC-SIM-01'?2:3)+')', exact: true }).click();
      const delivery = reopened.locator('details').filter({ hasText: scenario==='ESC-SIM-01'?'Simultáneas · silencio y soledad':'Simultáneas · humo confirmado y pulsación' });
      await delivery.locator('summary').click();
      await delivery.getByText('Orden de atención: '+titles.join(' → '), { exact: true }).waitFor();
      await delivery.getByText('Orden del ejercicio: '+titles.join(' → '), { exact: true }).waitFor();
      assert.equal(await delivery.getByText('Origen de activación:', { exact: false }).count(), 2);
      await pair.close();
    }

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
    const addressLine = teacher.getByText(/^http:\/\/(?:10\.|172\.|192\.168\.)/).first();
    await addressLine.waitFor();
    const address = await addressLine.textContent();
    assert.equal(await teacher.locator('select[name="scenario"]').count(),1);
    assert.equal(await teacher.getByRole('heading',{name:'Asignar ejercicio',exact:true}).count(),0);
    await teacher.getByRole('link',{name:'Prueba individual',exact:true}).click();
    await teacher.getByRole('heading',{name:'Asignar ejercicio',exact:true}).waitFor();
    assert.equal(await teacher.locator('select[name="scenario"]').count(),1);
    assert.equal(await teacher.getByLabel('Caso para el aula').count(),0);
    await teacher.getByRole('link',{name:'Modo aula',exact:true}).click();
    await teacher.getByLabel('Caso para el aula').selectOption('ESC-8-03');
    await teacher.getByLabel('Alumnos (un alias por línea)').fill('Alumno Uno\nAlumno Dos');
    await teacher.getByRole('button', { name: 'Generar códigos' }).click();
    const codes = await Promise.all(['Alumno Uno','Alumno Dos'].map(name=>
      teacher.getByRole('row').filter({ hasText: name }).locator('code').textContent()));
    assert.notEqual(codes[0],codes[1]);
    for (const code of codes) assert.match(code,/^[2-9A-HJKMNP-Z]{8}$/);

    async function connect(partition,code) {
      const [student] = await Promise.all([
        app.waitForEvent('window'),
        app.evaluate(async ({BrowserWindow},{partition,address})=>{
          const client=new BrowserWindow({width:1280,height:900,webPreferences:{partition,sandbox:true}});
          await client.loadURL(address);
        },{partition,address})
      ]);
      await student.getByLabel('Código individual').fill(code);
      await student.getByRole('button',{name:'Entrar',exact:true}).click();
      await student.getByRole('heading',{name:'Puesto del alumno'}).waitFor();
      return student;
    }
    const first = await connect('prueba-alumno-uno',codes[0].toLowerCase());
    let second = await connect('prueba-alumno-dos',codes[1]);
    const links=await Promise.all([first,second].map(student=>
      student.getByRole('link',{name:'Abrir en la consola'}).getAttribute('href')));
    assert.notEqual(links[0],links[1]);
    assert.equal((await first.request.get(address+links[1])).status(),404);
    assert.equal((await second.request.get(address+links[0])).status(),404);
    assert.equal((await second.request.post(address+'/open-classroom')).status(),404);
    await teacher.getByRole('link',{name:'Actualizar estado'}).click();
    assert.equal(await teacher.getByText('Ha entrado',{exact:true}).count(),2);

    async function assess(student,note) {
      await student.getByRole('link',{name:'Abrir en la consola'}).click();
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
    await second.getByRole('link',{name:'Abrir en la consola'}).click();
    await second.getByText('Borrador recuperado del aula',{exact:true}).waitFor();
    await second.getByRole('button',{name:'Reevaluar alarma'}).click();
    assert.equal(await second.getByLabel('Observaciones de valoración').inputValue(),'Observación privada dos');
    await second.getByRole('button',{name:'Volver',exact:true}).click();

    async function submit(student) {
      await student.locator('#finishCall').click();
      await student.getByRole('button',{name:'Cerrar registro',exact:true}).click();
      await student.locator('#closeOutcome').selectOption('Sin respuesta');
      await student.getByLabel('Actuaciones y seguimiento').fill('Actuación registrada.');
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
      await delivery.getByRole('button',{name:'Guardar revisión'}).click();
    }
    await Promise.all([first.reload(),second.reload()]);
    await first.getByText('Comentario privado uno',{exact:true}).waitFor();
    await second.getByText('Comentario privado dos',{exact:true}).waitFor();
    assert.equal(await first.getByText('Comentario privado dos',{exact:true}).count(),0);
    assert.equal(await second.getByText('Comentario privado uno',{exact:true}).count(),0);

    const practiceCard=teacher.locator('article').filter({hasText:'Alumno Uno y 1 más'});
    const goToPractices=()=>teacher.getByRole('link',{name:/^Prácticas \(/}).click();
    const goToArchive=()=>teacher.getByRole('link',{name:/^Archivadas \(/}).click();
    await goToPractices();
    const archive=practiceCard.getByRole('button',{name:'Archivar práctica'});
    await archive.waitFor();
    const block=practiceCard.locator('form[action="/archive-practice"]');
    const previousDelete=await teacher.request.post(new URL('/delete-practice',teacher.url()).href,{form:{
      practice:await block.locator('input[name="practice"]').getAttribute('value'),
      csrf:await block.locator('input[name="csrf"]').getAttribute('value'),
      confirm:'borrar'
    }});
    assert.equal(previousDelete.status(),409);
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
    await first.reload();
    await first.getByRole('heading',{name:'Acceso del alumno'}).waitFor();
    await first.getByLabel('Código individual').fill(codes[0]);
    await first.getByRole('button',{name:'Entrar',exact:true}).click();
    await first.getByText('Código de alumno no válido.',{exact:true}).waitFor();

    const legacy=await connect('codigo-anterior',legacyCode);
    await legacy.getByRole('link',{name:'Abrir en la consola'}).waitFor();
    await goToPractices();
    const legacyCard=teacher.locator('article').filter({hasText:'Alumno anterior'});
    await legacyCard.getByRole('button',{name:'Archivar práctica'}).click();
    await legacy.reload();
    await legacy.getByText('Práctica archivada',{exact:true}).waitFor();
    await goToArchive();
    await legacyCard.getByRole('button',{name:'Restaurar práctica'}).click();
    await legacy.reload();
    await legacy.getByRole('link',{name:'Abrir en la consola'}).waitFor();

    await teacher.getByRole('button',{name:'Cerrar aula',exact:true}).click();
    await teacher.getByRole('button',{name:'Abrir aula en la red local'}).waitFor();
  } finally {
    await app?.close();
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});

test('banco completo y recorridos de agenda, saliente y expediente en los dos modos', { timeout: 120000 }, async () => {
  const profile = mkdtempSync(join(tmpdir(), 'simtele-banco-'));
  let app;
  const exercises = [
    { id:'ESC-6-01', title:'Seguimiento al día siguiente de una caída', alias:'Agenda', first:'nadie contesta', reply:'Sigo con molestias', result:'Comunicación realizada' },
    { id:'ESC-7-02', title:'Contactar con vecino autorizado', alias:'Saliente', reply:'persona vecina autorizada', result:'Comunicación realizada' },
    { id:'ESC-9-06', title:'Solicitud de cambio de titularidad', alias:'Expediente', result:'Elevar a supervisión' }
  ];

  async function complete(student, exercise, mode) {
    await student.getByRole('heading', { name:exercise.title, exact:true }).waitFor();
    assert.equal(await student.locator('article').count(),1);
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
      await student.getByLabel('Actuación y seguimiento').fill('Prueba '+mode+' · '+exercise.alias);
    }
    await student.getByRole('button',{name:'Entregar ejercicio'}).click();
    await student.getByText('Entregado',{exact:true}).waitFor();
  }

  try {
    app=await _electron.launch({executablePath:process.env.SIMTELE_TEST_EXE,args:['--user-data-dir='+profile]});
    const teacher=await app.firstWindow();
    await teacher.getByRole('link',{name:'Prueba individual',exact:true}).click();
    const individual=teacher.locator('form[action="/assign"] select[name="scenario"]');
    await individual.waitFor();
    assert.equal(await individual.locator('option').count(),102);
    for(const exercise of exercises){
      await individual.selectOption(exercise.id);
      await teacher.getByRole('button',{name:'Preparar ejercicio'}).click();
      const [student]=await Promise.all([
        app.waitForEvent('window'),
        teacher.getByRole('link',{name:'Abrir ejercicio del alumno',exact:true}).click({noWaitAfter:true})
      ]);
      await complete(student,exercise,'individual');
      const delivery=teacher.locator('details').filter({has:teacher.locator('summary').filter({hasText:exercise.title})});
      await delivery.locator('summary').click();
      await delivery.getByText('Prueba individual',{exact:false}).waitFor();
      await student.close();
    }

    await teacher.getByRole('link',{name:'Modo aula',exact:true}).click();
    await teacher.getByRole('button',{name:'Abrir aula en la red local'}).click();
    const addressLine=teacher.getByText(/^http:\/\/(?:10\.|172\.|192\.168\.)/).first();
    await addressLine.waitFor();
    const address=await addressLine.textContent();
    const classroom=teacher.locator('form[action="/prepare-classroom"] select[name="scenario"]');
    await classroom.waitFor();
    assert.equal(await classroom.locator('option').count(),102);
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
    assert.equal(await teacher.getByText('Entregada',{exact:true}).count(),3);
    for(const exercise of exercises){
      const delivery=teacher.locator('details').filter({has:teacher.locator('summary').filter({
        hasText:exercise.alias+' · '+exercise.title
      })});
      await delivery.locator('summary').click();
      await delivery.getByText('Prueba aula',{exact:false}).waitFor();
    }
  } finally {
    await app?.close();
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
});
