'use strict';

const {models,targets,stateFor,maxTurns}=require('./ia.cjs');
const {levels,criteriaFor}=require('./evaluation.cjs');
const {agenda,alarmMessage,initialShift}=require('./turno.cjs');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}
const esc = escapeHtml;
function page(title, body) {
  return '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    +'<title>'+esc(title)+' · SIMTELE</title><style>body{font:1rem/1.5 system-ui;margin:0;background:#f1f5f8;color:#142536}'
    +'main{max-width:48rem;margin:2rem auto;padding:0 1rem}form,article{background:white;border:1px solid #becbd6;border-radius:.5rem;padding:1rem;margin:1rem 0}'
    +'label{display:block;margin:.75rem 0}input,select,textarea,button{box-sizing:border-box;font:inherit;padding:.45rem;max-width:100%}textarea{width:100%;min-height:6rem}'
    +'summary{cursor:pointer;padding:.55rem;overflow-wrap:anywhere}details{border-bottom:1px solid #becbd6}details[open] summary{font-weight:600}'
    +'table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:.45rem;border-bottom:1px solid #becbd6}form.inline{background:transparent;border:0;margin:0;padding:0}'
    +'nav{display:flex;flex-wrap:wrap;gap:.75rem;margin:.75rem 0}nav [aria-current]{font-weight:700;color:#142536}'
    +'.practice-action{display:inline-block;margin:.4rem .5rem .4rem 0}'
    +'button{cursor:pointer;background:#15476e;color:white;border:1px solid #15476e;border-radius:.25rem}pre{white-space:pre-wrap;font:inherit}</style>'
    +'<main><h1>'+esc(title)+'</h1>'+body+'<p>SIMTELE · Juan Luis Palmés Martín</p></main></html>';
}
function input(name, value) {
  return '<input type="hidden" name="'+esc(name)+'" value="'+esc(value)+'">';
}
function options(values) {
  return values.map(([value, name])=>'<option value="'+esc(value)+'">'+esc(name)+'</option>').join('');
}
function exerciseOptions(cases,markAI=false) {
  return [['Puesto','Serie 2 · Turnos y banco de conversaciones'],['Entrante','Alarmas entrantes'],['Agenda','Agenda'],['Saliente','Llamadas salientes'],['Expediente','Expediente'],['Turno','Práctica de turno']]
    .map(([route,label])=>'<optgroup label="'+label+'">'
      +options(cases.filter(([,item])=>item.route===route).map(([id,item])=>
        [id,item.title+(markAI&&targets({scenario:id}).length?' · IA por terminal':'')]))+'</optgroup>').join('');
}
function logout(session) {
  return '<form method="post" action="/logout">'+input('csrf',session.csrf)
    +'<p>Sesión: '+esc(session.studentLabel||session.alias)+'</p><button>Cerrar sesión</button></form>';
}
function loginPage(error='') {
  return page('Acceso a SIMTELE Aula',(error?'<p role="alert">'+esc(error)+'</p>':'')
    +'<form method="post" action="/login"><label>Alias <input name="alias" autocomplete="username" required></label>'
    +'<label>Clave <input name="password" type="password" autocomplete="current-password" required></label><button>Entrar</button></form>');
}
function classroomLogin(error='', personal=false) {
  return page('Acceso del alumno', (error?'<p role="alert">'+esc(error)+'</p>':'')
    +(personal?'<script defer src="/aula-client.js"></script>':'')
    +'<form method="post" action="/entrar-aula"'+(personal?' data-personal-access':'')+'><label>Código individual '
    +'<input name="code" required maxlength="32" autocomplete="off"></label><button>Entrar</button></form>');
}
function classroomPanel(session, cases, assignments, classroom) {
  const title='<h2>Modo aula</h2><p><a href="/ai-models">Preparar modelos de IA local</a></p>';
  if (!classroom.addresses.length) return title+'<form method="post" action="/open-classroom">'
    +input('csrf',session.csrf)+'<button>Abrir aula en la red local</button></form>';
  const entries=assignments.filter(item=>item.codeHash&&!item.archivedAt).slice().reverse();
  return title+'<script defer src="/aula-client.js"></script><p>Comparte el enlace personal o da al alumno la dirección del aula y su código.</p>'
    +'<label>Dirección del aula <select id="classroom-address">'+options(classroom.addresses.map(address=>[address,address]))+'</select></label>'
    +'<form method="post" action="/prepare-classroom" id="assignment-form">'+input('csrf',session.csrf)
    +'<label>Caso para el aula <select name="scenario">'+exerciseOptions(cases,true)+'</select></label>'
    +'<label>Alumnos (un alias por línea) <textarea name="students" required maxlength="2440">'+esc(classroom.roster?.join('\n'))+'</textarea></label>'
    +'<button type="button" id="save-roster">Guardar lista</button> <button type="button" id="restore-roster">Recuperar lista</button> <span id="roster-status" role="status">'+(classroom.roster===null?'No se pudo leer la lista.':'La lista guardada se carga al abrir el aula en este equipo.')+'</span>'
    +'<label><input type="checkbox" name="guided" value="yes"> Habilitar ayuda de aprendizaje durante la práctica</label>'
    +'<label><input type="checkbox" name="audio" value="yes"> Interpretación en directo con audio</label>'
    +'<p>Para el audio, el alumnado abre SIMTELE Alumno. Tu equipo y el suyo deben compartir la red local.</p>'
    +'<label>Interlocutor de IA en texto <select name="aiModel"><option value="">Guion sin IA</option></select></label>'
    +'<button type="button" id="refresh-models">Actualizar modelos</button> <span id="model-status" role="status"></span>'
    +'<p>El puesto 2 admite guion o IA local para preguntas abiertas. Para audio en directo, selecciona una alarma o agenda clásica compatible.</p>'
    +'<button>Generar códigos</button></form>'
    +(entries.length?'<h3>Accesos del alumnado</h3><p><a href="/">Actualizar estado</a></p>'
      +(entries.some(item=>classroom.codes.has(item.id))?'<button type="button" id="classroom-copy-all">Copiar todos los enlaces</button>':'')
      +'<p id="classroom-copy-status" role="status"></p><textarea id="classroom-link" aria-label="Enlaces personales" readonly hidden></textarea><table id="classroom-access">'
      +'<thead><tr><th>Alumno</th><th>Caso</th><th>Estado</th><th>Código individual</th></tr></thead><tbody>'
      +entries.map(item=>'<tr><td>'+esc(item.studentLabel)+'</td><td>'+esc(cases.find(([key])=>key===item.scenario)?.[1].title)+'</td><td>'
        +(item.scenario.startsWith('P2-')&&!item.submission?'<a href="/supervision?id='+esc(item.id)+'">Observar</a> · ':'')
        +(item.audio&&!item.submission?' <a href="/audio?id='+esc(item.id)+'">Abrir audio</a> ':'')
        +'<span data-classroom-state="'+esc(item.id)+'">'+(item.review?'Revisada':item.submission?'Entregada':item.enteredAt?'Ha entrado':'Por entrar')+'</span> <a data-available-review href="/review?id='+esc(item.id)+'"'+(item.submission?'':' hidden')+'>Revisar entrega</a></td><td>'
        +(classroom.codes.has(item.id)?'<code>'+esc(classroom.codes.get(item.id))+'</code> <button type="button" data-copy-code="'+esc(classroom.codes.get(item.id))+'">Copiar enlace personal</button>':
          '<form class="inline" method="post" action="/replace-code">'+input('csrf',session.csrf)+input('id',item.id)
          +'<button>Renovar código</button></form>')+'</td></tr>').join('')+'</tbody></table>':'')
    +'<form method="post" action="/close-classroom">'+input('csrf',session.csrf)+'<button>Cerrar aula</button></form>';
}
function attemptsList(attempts, discloseOutcome) {
  if (!attempts?.length) return '';
  return '<h4>Intentos de llamada</h4><ol>'+attempts.map(item=>'<li>'+esc(item.message)
    +'<small> · '+esc(item.at)+'</small>'+(discloseOutcome?' <strong>'+esc(item.outcome)+'</strong>':'')+'</li>').join('')+'</ol>';
}
function resultLabel(scenario) {
  return ({ Entrante:'Clasificación', Expediente:'Decisión' })[scenario.route] || 'Resultado';
}
function reviewForm(session, assignment, scenario, status) {
  if (assignment.review) {
    return '<p><strong>Revisada</strong></p>'+rubricSummary(assignment.review)
      +(assignment.review.feedback?'<h4>Comentario docente</h4><pre>'+esc(assignment.review.feedback)+'</pre>':'');
  }
  const draft=assignment.reviewDraft;
  const items=new Map((draft?.items||[]).map(item=>[item.id,item]));
  const messages={
    saved:'Borrador de revisión guardado.',
    incomplete:'Faltan niveles por seleccionar. Se ha guardado lo que llevabas hecho.',
    length:'Revisa los límites de los campos. Se conserva el último borrador guardado.'
  };
  return '<form method="post" action="/review">'+input('csrf',session.csrf)+input('id',assignment.id)
    +'<h4>Rúbrica docente</h4><p>Selecciona un nivel para cada criterio al finalizar. Las evidencias y el comentario son opcionales.</p>'
    +(Object.hasOwn(messages,status)?'<p role="'+(status==='saved'?'status':'alert')+'">'+messages[status]+'</p>':
      draft?'<p role="status">Borrador de revisión disponible.</p>':'')
    +criteriaFor(scenario).map(([id,label,description])=>{
      const item=items.get(id);
      const choices=[['','Selecciona un nivel'],...Object.entries(levels)];
      return '<fieldset><legend>'+esc(label)+'</legend><p>'+esc(description)+'</p>'
        +'<label>Nivel de '+esc(label)+' <select name="rubric-'+id+'">'+choices.map(([value,name])=>
          '<option value="'+esc(value)+'"'+((item?.level||'')===value?' selected':'')+'>'+esc(name)+'</option>').join('')
        +'</select></label><label>Evidencia de '+esc(label)+' <textarea name="evidence-'+id+'" maxlength="500">'+esc(item?.evidence)+'</textarea></label></fieldset>';
    }).join('')
    +'<label>Comentario docente <textarea name="feedback" maxlength="2000">'+esc(draft?.feedback)+'</textarea></label>'
    +'<button name="action" value="finish">Finalizar revisión</button> '
    +'<button name="action" value="draft">Guardar borrador</button></form>';
}

function reviewPage(session,item,scenario,status){
  return page('Revisión de la práctica','<p><a href="/">Volver a las entregas</a></p><h2>'+esc(item.studentLabel||item.student)
    +' · '+esc(scenario.title)+'</h2>'+reviewForm(session,item,scenario,status)
    +deliveryDetail(item,scenario));
}
function rubricSummary(review){
  return review.rubric?'<h4>Rúbrica docente</h4><ul>'+review.rubric.items.map(item=>
    '<li><strong>'+esc(item.label)+' · '+esc(levels[item.level])+'</strong>'+(item.evidence?' · '+esc(item.evidence):'')+'</li>').join('')+'</ul>':'';
}
function shiftEvents(events){
  return '<ol>'+events.map(item=>'<li>'+esc(item.time+' · '+item.type+' · '+item.details)+'</li>').join('')+'</ol>';
}
function shiftPanel(session,item){
  const shift=item.shift||initialShift();
  const active=Object.values(shift.items).some(entry=>entry.status==='En llamada');
  const hidden=input('csrf',session.csrf)+input('id',item.id)+input('revision',shift.events.length);
  const form=(action,body,text,extra='')=>'<form method="post" action="/turn-action">'+hidden+input('action',action)+extra+body+'<button>'+text+'</button></form>';
  const note='<label>Actuación y resultado <textarea name="note" required maxlength="1000"></textarea></label>';
  return '<h4>Agenda del turno · '+shift.time+'</h4><p>Ordena las llamadas según su hora y prioridad. Si el recordatorio se aplaza, retómalo a su nueva hora.</p>'
    +(shift.alarm==='pendiente'?'<section><h4>Alarma sobrevenida</h4><p>'+esc(alarmMessage)+'</p>'
      +form('alarm','<label>Prioridad <select name="priority" required><option value="">Selecciona</option>'+
        options(['Crítica','Alta','Media','Baja'].map(value=>[value,value]))+'</select></label>'
        +'<label>Recurso <select name="resource" required><option value="">Selecciona</option>'+
        options(['Contacto autorizado','Servicio de emergencias simulado','Supervisor simulado','Ninguno'].map(value=>[value,value]))+
        '</select></label>'+note,'Registrar actuación de la alarma')+'</section>':'')
    +agenda.map(entry=>{
      const state=shift.items[entry.id];
      const id=input('agenda',entry.id);
      return '<section><h5>'+esc(entry.title)+'</h5><p>'+esc((state?.due||entry.at)+' · '+entry.priority+' · '+(state?.status||'Pendiente'))+'</p>'
        +(state?.status==='En llamada'?'<p>'+esc(state.reply)+'</p>'+(entry.id==='cita'&&shift.time==='09:00'?'':form('finish',note,'Registrar como atendida',id))
          +(entry.id==='cita'&&shift.time==='09:00'?form('defer',note,'Aplazar hasta las 10:00',id):''):
          !active&&shift.alarm!=='pendiente'&&(!state||state.status==='Disponible')?form('call','','Marcar · '+esc(entry.title),id):'')+'</section>';
    }).join('')
    +(shift.alarm==='documentada'&&shift.time==='09:00'&&shift.items.cita?.status==='Aplazada'&&!active?
      form('advance','','Avanzar a las 10:00'):'')
    +(shift.alarm==='documentada'&&shift.time==='10:00'&&shift.items.cita?.status==='Atendida'&&!active?
      '<h4>Relevo</h4>'+form('handover',note+'<label>Responsable del seguimiento <input name="owner" required maxlength="100"></label>'
       +'<label>Siguiente acción <input name="next" required maxlength="300"></label>','Entregar relevo'):'')
    +(shift.events.length?'<h4>Registro del turno</h4>'+shiftEvents(shift.events):'');
}
const activationOrigin = {pulsador:'Pulsador de colgante o muñeca',sobremesa:'Terminal fijo',tecnico:'Aviso técnico automático'};
function submissionDetail(submission, scenario, attempts) {
  if(submission.puesto)return require('../puesto/aula.cjs').detail(submission.puesto,esc);
  if(submission.shift)return '<h4>Registro del turno validado por el sistema</h4>'+shiftEvents(submission.shift.events)
    +'<h4>Informe del alumno</h4><pre>'+esc(submission.note)+'</pre>';

  return (submission.origin ? '<p>Origen de activación: '+esc(activationOrigin[submission.origin])+'</p>' : '')
   +'<p>'+resultLabel(scenario)+': '+esc(submission.result)+'</p>'
   +(submission.expected?'<p>'+ (scenario.route==='Expediente'?'Pauta docente':'Resultado del guion')+': '+esc(submission.expected)+'</p>':'')
   +(submission.protocolReview?'<h4>Pregunta de protocolo</h4><p>'+esc(submission.protocolReview.prompt)+'</p>'
      +'<p>'+esc(submission.protocolReview.correct?'Respuesta correcta':'Respuesta incorrecta')+' · '+esc(submission.protocolReview.answer)+'</p>'
      +'<p>Respuesta esperada: '+esc(submission.protocolReview.expected)+'</p><p>'+esc(submission.protocolReview.criterion)+'</p>':'')
   +(submission.aiPractice?'<p>Interlocutor local: '+esc(models[submission.aiPractice.model])+(submission.aiPractice.fallback?' · Se utilizó el guion de respaldo':'')+'</p>':'')
   +(submission.callOutcome?'<p>Resultado de la llamada: '+esc(submission.callOutcome)+'</p>':'')
   +(submission.agenda?'<h4>Estado de la agenda</h4><p>'+esc([submission.agenda.state,submission.agenda.reason,
      submission.agenda.nextAt?.replace('T',' '),submission.agenda.replacement].filter(Boolean).join(' · '))+'</p>':'')
   +(submission.priority?'<p>Prioridad registrada: '+esc(submission.priority)+' · Prioridad del guion: '+esc(submission.expectedPriority)+'</p>':'')
   +(submission.source?'<p>Procedencia: '+esc(submission.source)+'</p>':'')
   +(submission.audioAttempts?.length?'<h4>Intentos de audio registrados por el servidor</h4>'+attemptsList(submission.audioAttempts,false):'')
   +(submission.trace ? '<h4>Acciones registradas en la consola</h4><p>Registro aportado por la consola del alumno.</p><ol>'+submission.trace.map(action =>
     '<li>'+(action.realTime?esc(action.realTime)+' · ':'')+'<strong>'+esc(action.event)+'</strong> · '+esc(action.details)+'</li>').join('')+'</ol>' : '')
   +attemptsList(attempts,true)+'<h4>'+(submission.trace?'Observaciones de valoración':'Actuación documentada')+'</h4><pre>'+esc(submission.note)+'</pre>'
   +(submission.closingNote?'<h4>Síntesis y resultado</h4><pre>'+esc(submission.closingNote)+'</pre>':'');
}
function simultaneousDetail(submission) {
  const order = indexes => indexes.map(id=>esc(submission.alarms[id-1].title)).join(' → ');
  return '<p>Orden de atención: '+order(submission.order)+'</p>'
   +(submission.expectedOrder?'<p>Orden del ejercicio: '+order(submission.expectedOrder)+'</p>':'')
   +submission.alarms.map(alarm=>'<section><h4>'+esc(alarm.title)+'</h4>'
    +submissionDetail(alarm,{route:'Entrante'},[])+'</section>').join('');
}
function conversation(turns){
  if(!turns.length)return '';
  return '<h4>Conversación de la llamada</h4><ol aria-label="Conversación de la llamada">'+turns.map(turn=>
    '<li><strong>'+(turn.role==='user'?'Alumno · Teleoperador':'Persona usuaria')+'</strong><p>'+esc(turn.text)+'</p></li>').join('')+'</ol>';
}
function deliveryDetail(item,scenario){
  return require('../puesto/supervision.cjs').review(item,esc)+(item.submission.alarms?simultaneousDetail(item.submission):submissionDetail(item.submission,scenario,item.attempts))
    +(item.aiModel?targets(item).map(target=>{
      const {turns}=stateFor(item,target);
      if(!turns.length)return '';
      return (target.multiple?'<h4>Alarma '+target.number+' · '+esc(target.name)+'</h4>':'')+conversation(turns);
    }).join(''):'');
}
const practiceId = item => item.practiceId || item.id;

function practiceGroups(assignments) {
  const groups = new Map();
  for (const item of assignments) {
    const id = practiceId(item);
    if (!groups.has(id)) groups.set(id, {id, items:[]});
    groups.get(id).items.push(item);
  }
  return [...groups.values()].sort((a,b)=>
    (b.items[0].assignedAt||'').localeCompare(a.items[0].assignedAt||''));
}

function practiceAction(session, id, action, label, confirm = false) {
  return '<form class="inline practice-action" method="post" action="/'+action+'-practice">'
    +input('csrf',session.csrf)+input('practice',id)
    +(confirm?input('confirm','borrar'):'')+'<button>'+label+'</button></form>';
}

function practiceList(session, groups, cases, archived, base, confirmation) {
  const heading = archived?'Prácticas archivadas':'Prácticas activas';
  const notice = archived ?
    'Las prácticas archivadas se pueden consultar o restaurar. Los ejercicios pendientes quedan en pausa.' :
    'Archiva una práctica para retirarla de la bandeja de entregas.';
  return '<h3>'+heading+'</h3><p>'+notice+'</p>'
    +(groups.map(({id,items})=>{
      const first=items[0], scenario=cases[first.scenario];
      const count=items.filter(item=>item.submission).length;
      const title=esc(scenario.title);
      const label=esc(first.studentLabel||first.student);
      return '<article><h4>'+title+'</h4><p>'+label+(items.length>1?' y '+(items.length-1)+' más':'')
        +' · '+esc(first.assignedAt?.slice(0,10)||'')+' · '+count+' de '+items.length+' entregadas</p>'
        +(archived?
          (confirmation===id?
            '<p><strong>Se borrarán definitivamente las asignaciones, entregas, borradores y comentarios de esta práctica.</strong></p>'
             +practiceAction(session,id,'delete','Confirmar borrado',true)
             +'<a href="'+base+'estado=archivadas">Cancelar</a>':
           practiceAction(session,id,'restore','Restaurar práctica')
             +'<a href="'+base+'estado=archivadas&amp;borrar='+esc(id)+'">Borrar práctica</a>')
          +'<details><summary>Consultar práctica</summary>'+items.map(item=>
            '<section><h5>'+esc(item.studentLabel||item.student)+'</h5>'
            +(item.submission?deliveryDetail(item,scenario)
               +(item.review?reviewForm(session,item,scenario):''):'<p>Pendiente de entrega</p>')+'</section>').join('')+'</details>'
          : practiceAction(session,id,'archive','Archivar práctica'))
        +'</article>';
    }).join('')||'<p>No hay prácticas en esta vista.</p>');
}

function teacherPage(session, students, cases, assignments, desktop = false, query = new URLSearchParams(), classroom = null) {
  const current = assignments.filter(item=>!item.archivedAt);
  const archives = desktop ? practiceGroups(assignments.filter(item=>item.archivedAt)) : [];
  const activePractices = desktop ? practiceGroups(current) : [];
  const waiting = current.filter(item=>!item.submission).length;
  const reviewed = current.filter(item=>item.review).length;
  const pending = current.length - waiting - reviewed;
  const availableCases = Object.entries(cases);
  const base = '/?';
  const navigation = desktop ? '<nav aria-label="Puesto docente"><a href="/">Modo aula</a><a href="/supervision">Supervisión en directo</a>'
    +'<a href="/?estado=practicas">Gestionar prácticas</a>'
    +'<a href="/?estado=archivadas">Archivo de prácticas</a></nav>' : logout(session);
  const assignExercise = '<h2>Asignar ejercicio</h2><form method="post" action="/assign">'+input('csrf',session.csrf)
    +'<label>Alumno <select name="student">'+options(students.map(student=>[student,student]))+'</select></label>'
    +'<label>Caso <select name="scenario">'+exerciseOptions(availableCases)+'</select></label><button>Asignar</button></form>';
  const states = [
    ['todas', 'Todas', current.length], ['pendientes', 'Por revisar', pending],
    ['revisadas', 'Revisadas', reviewed], ['sin-entregar', 'Sin entregar', waiting],
    ...(desktop?[['practicas','Prácticas',activePractices.length],['archivadas','Archivadas',archives.length]]:[])
  ];
  const filter = states.find(([key])=>key===query.get('estado'))?.[0] || 'todas';
  const stateOf = item => item.review ? 'revisadas' : item.submission ? 'pendientes' : 'sin-entregar';
  const activityDate = item => item.submission?.submittedAt || item.assignedAt || '';
  const groupView = filter==='practicas'||filter==='archivadas';
  const matching = groupView ? (filter==='archivadas'?archives:activePractices) :
    current.filter(item=>filter==='todas'||stateOf(item)===filter)
      .sort((a,b)=>activityDate(b).localeCompare(activityDate(a)));
  const pageSize = 25;
  const last = Math.max(1, Math.ceil(matching.length/pageSize));
  const confirmation = filter==='archivadas'?query.get('borrar'):null;
  const confirmationIndex = confirmation ? matching.findIndex(group=>group.id===confirmation) : -1;
  const index = confirmationIndex>=0 ? Math.floor(confirmationIndex/pageSize)+1 :
    Math.max(1, Math.min(last, Number.parseInt(query.get('pagina'), 10)||1));
  const listing = matching.slice((index-1)*pageSize, index*pageSize);
  const filters = '<nav aria-label="Filtrar entregas">'+states.map(([key,label,count])=>
    '<a href="'+base+'estado='+key+'"'+(key===filter?' aria-current="true"':'')+'>'+label+' ('+count+')</a>').join('')+'</nav>';
  const pageLink = (number,label) => '<a href="'+base+'estado='+filter+'&amp;pagina='+number+'">'+label+'</a>';
  const pagination = last===1 ? '' : '<nav aria-label="Páginas de entregas">'
    +(index>1?pageLink(index-1,'Anterior'):'')+'<span>Página '+index+' de '+last+'</span>'
    +(index<last?pageLink(index+1,'Siguiente'):'')+'</nav>';
  const practice = desktop ? (groupView ? '' : classroomPanel(session,availableCases,assignments,classroom)) : assignExercise;
  return page(desktop?'SIMTELE Docente':'Puesto docente',(desktop?`<style>
body{background:#f2f6fa;color:#16344d}main{max-width:1200px}h1{color:#103653}
nav[aria-label="Puesto docente"]{display:flex;gap:6px;flex-wrap:wrap;background:#112f49;border-radius:9px;padding:8px}
nav[aria-label="Puesto docente"] a{padding:9px 14px;color:white;text-decoration:none;border-radius:6px}
nav[aria-label="Puesto docente"] a:is(:hover,:focus,:nth-child(2)){background:#006c68}
form[action="/prepare-classroom"],article,details{background:white;border:1px solid #ccdbe6;border-radius:9px;padding:16px}
#classroom-access{background:white}#classroom-access th{background:#e2eef6;color:#143654}#classroom-access tr:hover{background:#ecf8f6}
button{border-radius:6px}input:focus,textarea:focus,select:focus{outline:3px solid #16857c}
</style>`:'')+navigation+practice
    +'<h2>Entregas</h2><p><strong id="classroom-pending">'+pending+' por revisar</strong> · <span id="classroom-waiting">'+waiting+' sin entregar</span> · <span id="classroom-reviewed">'+reviewed+' revisadas</span></p>'+filters
    +(groupView?practiceList(session,listing,cases,filter==='archivadas',base,confirmation):listing.map(item=>{
      const heading = esc((item.studentLabel||item.student)+' · '+cases[item.scenario].title);
      if(!item.submission) return '<article><strong>'+heading+'</strong><p>Pendiente de entrega</p></article>';
      const label = item.review ? 'Revisada' : item.reviewDraft ? 'Revisión en borrador' : 'Por revisar';
      const date = item.submission.submittedAt?.slice(0,10).split('-').reverse().join('/') || '';
      return '<details><summary>'+heading+' · '+label+' · '+esc(date)+'</summary><article>'
       +'<p><strong>Entregado</strong> · '+esc(item.submission.submittedAt)+'</p>'
       +deliveryDetail(item,cases[item.scenario])
       +reviewForm(session,item,cases[item.scenario])+'</article></details>';
     }).join('')||'<p>No hay ejercicios en esta vista.</p>')+pagination);
}
function studentPage(session, cases, assignments, choicesFor, priorities, direct=false) {
  return page(direct?'Mi práctica':'Puesto del alumno',logout(session)+(direct?'':'<h2>Mis ejercicios</h2>')
    +(assignments.map(item=>{
      const scenario=cases[item.scenario],count=item.attempts?.length||0;
      const isFile=scenario.route==='Expediente';
      const isIncoming=scenario.route==='Entrante';
      const isAgenda=scenario.route==='Agenda';
      const structuredAgenda=isAgenda && !!item.codeHash;
      const reached=item.attempts?.at(-1)?.outcome==='Comunicación realizada';
      const titlePrefix=isAgenda?'Agenda · ':scenario.route==='Saliente'?'Llamada saliente · ':'';
      const guidance=item.guided||item.submission;
      const agendaFields=structuredAgenda
        ? '<fieldset><legend>Estado de la agenda</legend><label>Dejar la agenda <select name="agendaState" required>'
         +'<option value="">Selecciona un estado</option>'
         +options([...(reached?['Atendida']:count?['Pendiente de reintento']:[]),'Aplazada','Cancelada'].map(state=>[state,state]))
         +'</select></label><label>Nueva fecha y hora (si se aplaza) <input name="nextAt" type="datetime-local"></label>'
         +'<label>Motivo (si se aplaza o se cancela) <input name="reason" maxlength="300"></label>'
         +'<label>Actuación sustitutiva (si corresponde) <input name="replacement" maxlength="300"></label></fieldset>'
        : '';
      const hidden=input('csrf',session.csrf)+input('id',item.id)+input('attemptCount',count);
      return '<article><h3>'+esc(titlePrefix+(scenario.route==='Puesto'&&!item.submission?'Puesto de teleasistencia':item.aiModel&&isIncoming&&!item.submission?'Alarmas de teleasistencia':scenario.title))+'</h3>'
       +(guidance&&(!item.console||item.submission)?'<details style="background:#fff6dd;color:#362500;border-left:4px solid #aa7600;padding:.5rem 1rem">'
        +'<summary>Ayuda de aprendizaje</summary><p>Estas orientaciones son propias de la práctica. En el puesto de trabajo tendrás los avisos del sistema y los protocolos del servicio.</p><p>'+esc(scenario.objective)+'</p></details>':'')
       +(scenario.recipient?'<p>Destinatario: '+esc(scenario.recipient)+'</p>':'')
       +attemptsList(item.attempts,false)
       +(item.submission?'<p><strong>Entregado</strong> · '+esc(item.submission.submittedAt)+'</p>'
         +(item.submission.agenda?'<p>Agenda · '+esc([item.submission.agenda.state,item.submission.agenda.nextAt?.replace('T',' '),item.submission.agenda.reason,item.submission.agenda.replacement].filter(Boolean).join(' · '))+'</p>':'')
         +(item.review?rubricSummary(item.review)+'<h4>Comentario docente</h4><pre>'+esc(item.review.feedback)+'</pre>':''):
        item.archivedAt ? '<p>Práctica archivada</p>' :
        scenario.route==='Turno'?shiftPanel(session,item):
        item.aiModel&&item.aiDialogue?.phase!=='done'?
          '<p><a href="/console?id='+esc(item.id)+'">'+(item.console?'Abrir en la consola':'Abrir agenda en el simulador')+'</a></p>':
        item.console ? '<p><a href="/console?id='+esc(item.id)+'">Abrir en la consola</a></p>' :
        (item.audio&&!reached?'<p><a href="/audio?id='+esc(item.id)+'">'+(count?'Reintentar agenda con audio':'Llamar con audio')+'</a></p>':'')
        +(!item.audio&&!item.aiModel&&count<(scenario.responses?.length||0)&&!(structuredAgenda&&reached)?'<form method="post" action="/attempt">'+hidden
          +'<button>'+(isIncoming?'Atender alarma':count?'Reintentar llamada':'Iniciar llamada simulada')+'</button></form>':'')
        +(item.aiDialogue?.phase==='done'?'<p><a href="/ai-transcript?id='+esc(item.id)+'">Consultar conversación</a></p>':'')
        +(count||isFile||structuredAgenda?'<form method="post" action="/submit">'+hidden
          +(count||isFile?'<label>'+resultLabel(scenario)+' <select name="result" required><option value="">Selecciona una opción</option>'
          +options(choicesFor(scenario).map(result=>[result,result]))+'</select></label>':'')+agendaFields
          +(isIncoming?'<label>Prioridad valorada <select name="priority" required><option value="">Selecciona una prioridad</option>'
           +options(priorities.map(priority=>[priority,priority]))+'</select></label>':'')
          +(isFile?'<label>Procedencia <input name="source" required maxlength="200"></label>':'')
          +'<label>'+(isFile?'Propuesta y justificación':'Síntesis y resultado')+' <textarea name="note" required maxlength="2000"></textarea></label>'
          +'<button>Entregar ejercicio</button></form>':''))
       +'</article>';
    }).join('')||'<p>No tienes ejercicios asignados.</p>'));
}
function audioPanel(session, assignment, scenario){
  return '<section id="audioPanel" data-id="'+esc(assignment.id)+'" data-csrf="'+esc(session.csrf)
    +'" data-role="'+esc(session.role)+'" data-direction="'+esc(scenario.route)+'" aria-label="Audio de la llamada">'
    +'<strong>Audio en directo</strong> <span id="audioStatus" role="status">Conectando con el aula…</span> '
    +'<button type="button" id="audioStart" hidden></button> '
    +'<button type="button" id="audioAnswer" hidden>Contestar con audio</button> '
    +'<button type="button" id="audioNoAnswer" hidden>Simular sin respuesta</button> '
    +'<button type="button" id="audioEnd" hidden>Colgar</button> '
    +'<button type="button" id="audioMute" hidden>Silenciar micrófono</button>'
    +'<audio id="audioRemote" autoplay></audio></section><script src="/audio-client.js"></script>';
}

function audioPage(session, assignment, scenario){
  const teacher=session.role==='docente';
  const attempt=assignment.attempts?.length||0;
  const script=scenario.responses[Math.min(attempt,scenario.responses.length-1)]?.[1];
  return page(teacher?'Interpretación del docente':'Llamada de agenda', '<p><a href="/">Volver '+(teacher?'al puesto docente':'a la agenda')+'</a></p>'
    +'<h2>'+esc(scenario.title)+'</h2>'
    +(teacher?'<p>Alumno: '+esc(assignment.studentLabel)+'</p><details open><summary>Guion de interpretación</summary><p id="audioPrompt">'+esc(script)+'</p></details>'
     :'<p>Destinatario: '+esc(scenario.recipient)+'</p>')
    +audioPanel(session,assignment,scenario));
}

function aiModelsPage(session,statuses,canImport=false){
  const platform=process.platform==='darwin'?'Mac':'Windows';
  return page('Modelos de IA local','<p><a href="/">Volver al aula</a></p>'
    +'<p>Instala y abre <a href="/instalar-ollama">Ollama para '+platform+'</a> en el equipo docente. Después descarga un modelo desde esta pantalla. La descarga necesita internet. Las conversaciones se ejecutan en el equipo docente.</p>'
    +'<p>Los modelos ocupan varios GB. Si una descarga se interrumpe, puedes reintentarla o importar un archivo GGUF compatible con el modelo elegido.</p>'
    +'<script defer src="/aula-client.js"></script>'
    +statuses.map(({model,available,online,progress,running})=>'<section data-model-status><h2>'+esc(models[model])+'</h2><p>'
      +esc(available?'Instalado':progress||(!online?'Ollama no está abierto':'Pendiente de descarga'))+'</p>'
      +(!available&&online&&!running?'<form method="post" action="/ai-model">'+input('csrf',session.csrf)+input('model',model)
        +'<button>'+(progress?'Reintentar descarga de ':'Descargar ')+esc(models[model])+'</button></form>':'')
      +(canImport&&!available&&online&&!running
        ?'<form method="post" action="/ai-import">'+input('csrf',session.csrf)+input('model',model)
          +'<button>Importar '+esc(models[model])+' desde archivo</button></form>':'')
      +'</section>').join(''));
}

function aiPage(session,item,scenario,target,error){
  const {phase,turns,revision,fallback}=stateFor(item,target);
  const agenda=scenario.route==='Agenda';
  const hidden=input('csrf',session.csrf)+input('id',item.id)+input('revision',revision)+input('call',target.number);
  const form=(action,label,content='')=>'<form method="post" action="/ai-action">'+hidden+input('action',action)
    +content+'<button>'+label+'</button></form>';
  const errors={revision:'La práctica ha cambiado. Continúa desde el estado que se muestra.',
    message:'Escribe un mensaje entre 1 y 600 caracteres.',
    model:'El modelo local no respondió correctamente. Tu intervención está guardada. Puedes reintentar o continuar con el guion.'};
  const inQueue=error==='queued'||error==='pending';
  const link='/ai-practice?id='+esc(item.id)+'&amp;call='+target.number;
  const waitingReply=turns.at(-1)?.role==='user';
  const limit=turns.filter(turn=>turn.role==='user').length>=maxTurns;
  const attempt=item.attempts?.at(-1);
  const content='<p><a href="/">Volver a mis ejercicios</a></p>'
    +(agenda?'<h2>'+esc(scenario.title)+'</h2><p>Destinatario: '+esc(target.name)+' · Terminal de teleasistencia.</p>':
      '<p>Origen: '+esc(activationOrigin[scenario.origin])+'. Expediente asociado: '+esc(target.name)+'.</p>')
    +(agenda&&item.attempts?.length?'<p>Intentos registrados: '+item.attempts.length+'</p>':'')
    +'<p>Interlocutor simulado · '+esc(models[item.aiModel])+'</p>'
    +(Object.hasOwn(errors,error)?'<p role="alert">'+esc(errors[error])+'</p>':'')
    +conversation(turns)
    +(inQueue?'<p role="status">'+(error==='queued'
      ?'Tu mensaje está guardado y espera su turno.':'La persona interlocutora está contestando…')
      +'</p><p><a href="'+link+'">Actualizar</a></p>':
      phase==='waiting'&&agenda?form('start','Realizar llamada'):
      phase==='no-answer'?'<p role="status">'+esc(attempt?.outcome)+'</p>'
        +(attempt?.outcome!=='Sin respuesta'?'<p>'+esc(attempt?.message)+'</p>':'')
        +(item.attempts.length<scenario.responses.length?form('retry','Reintentar llamada'):'')
        +form('document','Documentar el intento'):
      phase==='talking'?
        (!fallback?(waitingReply?'<p>Tu mensaje está guardado. Puedes reintentar la respuesta.</p>'+form('retry-message','Reintentar respuesta'):
          limit?'<p role="status">Has alcanzado el límite de intervenciones. Finaliza la conversación para documentar la llamada.</p>':
          form('say','Enviar mensaje','<label>Mensaje del operador <textarea name="message" maxlength="600" required></textarea></label>'))
          +(waitingReply?form('fallback','Continuar con el guion'):''):'')
        +(!waitingReply&&turns.length>1?form('end','Terminar conversación y documentar'):''):
      '<p><a href="'+(item.console?'/console?id='+esc(item.id):'/')+'">Continuar con el informe</a></p>');
  const markup=page(agenda?'AgendaNet · Llamada de agenda':'Alarma entrante · En comunicación',content);
  return inQueue?markup.replace('<title>','<meta http-equiv="refresh" content="2"><title>'):markup;
}

module.exports = { aiPage, aiModelsPage, audioPage, audioPanel, classroomLogin, loginPage, reviewPage, teacherPage, studentPage, practiceId };
