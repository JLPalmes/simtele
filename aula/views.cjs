'use strict';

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
    +'.mode-secondary{font-size:.875rem}.practice-action{display:inline-block;margin:.4rem .5rem .4rem 0}'
    +'button{cursor:pointer;background:#15476e;color:white;border:1px solid #15476e;border-radius:.25rem}pre{white-space:pre-wrap;font:inherit}</style>'
    +'<main><h1>'+esc(title)+'</h1>'+body+'<p>SIMTELE · Juan Luis Palmés Martín</p></main></html>';
}
function input(name, value) {
  return '<input type="hidden" name="'+esc(name)+'" value="'+esc(value)+'">';
}
function options(values) {
  return values.map(([value, name])=>'<option value="'+esc(value)+'">'+esc(name)+'</option>').join('');
}
function exerciseOptions(cases) {
  return [['Entrante','Alarmas entrantes'],['Agenda','Agenda'],['Saliente','Llamadas salientes'],['Expediente','Expediente']]
    .map(([route,label])=>'<optgroup label="'+label+'">'
      +options(cases.filter(([,item])=>item.route===route).map(([id,item])=>[id,item.title]))+'</optgroup>').join('');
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
function classroomLogin(error='') {
  return page('Acceso del alumno', (error?'<p role="alert">'+esc(error)+'</p>':'')
    +'<form method="post" action="/entrar-aula"><label>Código individual '
    +'<input name="code" required maxlength="32" autocomplete="off"></label><button>Entrar</button></form>');
}
function classroomPanel(session, cases, assignments, classroom) {
  const title='<h2>Modo aula</h2>';
  if (!classroom.addresses.length) return title+'<form method="post" action="/open-classroom">'
    +input('csrf',session.csrf)+'<button>Abrir aula en la red local</button></form>';
  const entries=assignments.filter(item=>item.codeHash&&!item.archivedAt).slice().reverse();
  return title+'<p>Abre esta dirección en los equipos del alumnado y entrega a cada alumno su código.</p><ul>'
    +classroom.addresses.map(address=>'<li><strong>'+esc(address)+'</strong></li>').join('')+'</ul>'
    +'<form method="post" action="/prepare-classroom">'+input('csrf',session.csrf)
    +'<label>Caso para el aula <select name="scenario">'+exerciseOptions(cases)+'</select></label>'
    +'<label>Alumnos (un alias por línea) <textarea name="students" required maxlength="2440"></textarea></label>'
    +'<button>Generar códigos</button></form>'
    +(entries.length?'<h3>Accesos del alumnado</h3><p><a href="/">Actualizar estado</a></p><table>'
      +'<thead><tr><th>Alumno</th><th>Caso</th><th>Estado</th><th>Código individual</th></tr></thead><tbody>'
      +entries.map(item=>'<tr><td>'+esc(item.studentLabel)+'</td><td>'+esc(cases.find(([key])=>key===item.scenario)?.[1].title)+'</td><td>'
        +(item.review?'Revisada':item.submission?'Entregada':item.enteredAt?'Ha entrado':'Por entrar')+'</td><td>'
        +(classroom.codes.has(item.id)?'<code>'+esc(classroom.codes.get(item.id))+'</code>':
          '<form class="inline" method="post" action="/replace-code">'+input('csrf',session.csrf)+input('id',item.id)
          +'<button>Renovar código</button></form>')+'</td></tr>').join('')+'</tbody></table>':'')
    +'<form method="post" action="/close-classroom">'+input('csrf',session.csrf)+'<button>Cerrar aula</button></form>';
}
function attemptsList(attempts, discloseOutcome) {
  if (!attempts?.length) return '';
  return '<h4>Intentos de llamada</h4><ol>'+attempts.map(item=>'<li>'+esc(item.message)
    +(discloseOutcome?' <strong>'+esc(item.outcome)+'</strong>':'')+'</li>').join('')+'</ol>';
}
function resultLabel(scenario) {
  return ({ Entrante:'Clasificación', Expediente:'Decisión' })[scenario.route] || 'Resultado';
}
function reviewForm(session, assignment, individual) {
  if (assignment.review) {
    return '<p><strong>Revisada</strong></p><h4>Comentario docente</h4><pre>'+esc(assignment.review.feedback)+'</pre>';
  }
  return '<form method="post" action="/review">'+input('csrf',session.csrf)+input('id',assignment.id)
    +(individual?input('modo','individual'):'')
    +'<label>Comentario docente <textarea name="feedback" required maxlength="2000"></textarea></label>'
    +'<button>Guardar revisión</button></form>';
}
const activationOrigin = {pulsador:'Pulsador de colgante o muñeca',sobremesa:'Comunicador de sobremesa'};
function submissionDetail(submission, scenario, attempts) {
  return (submission.origin ? '<p>Origen de activación: '+esc(activationOrigin[submission.origin])+'</p>' : '')
   +'<p>'+resultLabel(scenario)+': '+esc(submission.result)+'</p>'
   +'<p>'+ (scenario.route==='Expediente'?'Pauta docente':'Resultado del guion')+': '+esc(submission.expected)+'</p>'
   +(submission.priority?'<p>Prioridad registrada: '+esc(submission.priority)+' · Prioridad del guion: '+esc(submission.expectedPriority)+'</p>':'')
   +(submission.source?'<p>Procedencia: '+esc(submission.source)+'</p>':'')
   +(submission.trace ? '<h4>Acciones registradas en la consola</h4><ol>'+submission.trace.map(action =>
     '<li><strong>'+esc(action.event)+'</strong> · '+esc(action.details)+'</li>').join('')+'</ol>' : '')
   +attemptsList(attempts,true)+'<h4>'+(submission.trace?'Observaciones de valoración':'Actuación documentada')+'</h4><pre>'+esc(submission.note)+'</pre>'
   +(submission.closingNote?'<h4>Actuaciones y seguimiento</h4><pre>'+esc(submission.closingNote)+'</pre>':'');
}
function simultaneousDetail(submission) {
  const order = indexes => indexes.map(id=>esc(submission.alarms[id-1].title)).join(' → ');
  return '<p>Orden de atención: '+order(submission.order)+'</p>'
   +(submission.expectedOrder?'<p>Orden del ejercicio: '+order(submission.expectedOrder)+'</p>':'')
   +submission.alarms.map(alarm=>'<section><h4>'+esc(alarm.title)+'</h4>'
    +submissionDetail(alarm,{route:'Entrante'},[])+'</section>').join('');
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

function practiceAction(session, id, action, label, individual, confirm = false) {
  return '<form class="inline practice-action" method="post" action="/'+action+'-practice">'
    +input('csrf',session.csrf)+input('practice',id)+(individual?input('modo','individual'):'')
    +(confirm?input('confirm','borrar'):'')+'<button>'+label+'</button></form>';
}

function practiceList(session, groups, cases, archived, individual, base, confirmation) {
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
             +practiceAction(session,id,'delete','Confirmar borrado',individual,true)
             +'<a href="'+base+'estado=archivadas">Cancelar</a>':
           practiceAction(session,id,'restore','Restaurar práctica',individual)
             +'<a href="'+base+'estado=archivadas&amp;borrar='+esc(id)+'">Borrar práctica</a>')
          +'<details><summary>Consultar práctica</summary>'+items.map(item=>
            '<section><h5>'+esc(item.studentLabel||item.student)+'</h5>'
            +(item.submission?(item.submission.alarms?simultaneousDetail(item.submission):submissionDetail(item.submission,scenario,item.attempts))
               +(item.review?reviewForm(session,item,individual):''):'<p>Pendiente de entrega</p>')+'</section>').join('')+'</details>'
          : practiceAction(session,id,'archive','Archivar práctica',individual))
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
  const studentField = desktop ? input('student', 'alumno-a') :
    '<label>Alumno <select name="student">'+options(students.map(student=>[student,student]))+'</select></label>';
  const individual = desktop && query.get('modo')==='individual';
  const base = individual ? '/?modo=individual&amp;' : '/?';
  const navigation = desktop ? '<nav aria-label="Modo de práctica">'
    +'<a href="/"'+(!individual?' aria-current="page"':'')+'>Modo aula</a>'
    +'<a class="mode-secondary" href="/?modo=individual"'+(individual?' aria-current="page"':'')+'>Prueba individual</a></nav>' : logout(session);
  const assignExercise = (individual?'<h2>Prueba individual</h2>':'')+'<h3>Asignar ejercicio</h3>'
    +'<form method="post" action="/assign">'+input('csrf',session.csrf)+studentField
    +'<label>Caso <select name="scenario">'+exerciseOptions(availableCases)+'</select></label>'
    +'<button>'+(desktop?'Preparar ejercicio':'Asignar')+'</button></form>';
  const practice = desktop&&!individual&&classroom ? classroomPanel(session,availableCases,assignments,classroom) : assignExercise;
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
  return page(desktop?'SIMTELE Docente':'Puesto docente',navigation+practice
    +'<h2>Entregas</h2><p><strong>'+pending+' por revisar</strong> · '+waiting+' sin entregar · '+reviewed+' revisadas</p>'+filters
    +(groupView?practiceList(session,listing,cases,filter==='archivadas',individual,base,confirmation):listing.map(item=>{
      const heading = esc((item.studentLabel||item.student)+' · '+cases[item.scenario].title);
      if(!item.submission) return '<article><strong>'+heading+'</strong><p>Pendiente de entrega</p>'
        +(desktop&&item.student==='alumno-a'?
          '<p><a target="_blank" rel="noopener" href="/demostracion?id='+esc(item.id)+'">'
          +(item.console?'Abrir consola del alumno':'Abrir ejercicio del alumno')+'</a></p>':'')+'</article>';
      const label = item.review ? 'Revisada' : 'Por revisar';
      const date = item.submission.submittedAt?.slice(0,10).split('-').reverse().join('/') || '';
      return '<details><summary>'+heading+' · '+label+' · '+esc(date)+'</summary><article>'
       +'<p><strong>Entregado</strong> · '+esc(item.submission.submittedAt)+'</p>'
       +(item.submission.alarms?simultaneousDetail(item.submission):submissionDetail(item.submission,cases[item.scenario],item.attempts))
       +reviewForm(session,item,individual)+'</article></details>';
     }).join('')||'<p>No hay ejercicios en esta vista.</p>')+pagination);
}
function studentPage(session, cases, assignments, choicesFor, priorities) {
  return page('Puesto del alumno',logout(session)+'<h2>Mis ejercicios</h2>'
    +(assignments.map(item=>{
      const scenario=cases[item.scenario],count=item.attempts?.length||0;
      const isFile=scenario.route==='Expediente';
      const isIncoming=scenario.route==='Entrante';
      const hidden=input('csrf',session.csrf)+input('id',item.id)+input('attemptCount',count);
      return '<article><h3>'+esc(scenario.title)+'</h3><p>'+esc(scenario.objective)+'</p>'
       +(scenario.recipient?'<p>Destinatario: '+esc(scenario.recipient)+'</p>':'')
       +attemptsList(item.attempts,false)
       +(item.submission?'<p><strong>Entregado</strong> · '+esc(item.submission.submittedAt)+'</p>'
         +(item.review?'<h4>Comentario docente</h4><pre>'+esc(item.review.feedback)+'</pre>':''):
        item.archivedAt ? '<p>Práctica archivada</p>' :
        item.console ? '<p><a href="/console?id='+esc(item.id)+'">Abrir en la consola</a></p>' :
        (count<(scenario.responses?.length||0)?'<form method="post" action="/attempt">'+hidden
          +'<button>'+(isIncoming?'Atender alarma':count?'Reintentar llamada':'Iniciar llamada simulada')+'</button></form>':'')
        +(count||isFile?'<form method="post" action="/submit">'+hidden
          +'<label>'+resultLabel(scenario)+' <select name="result" required><option value="">Selecciona una opción</option>'
          +options(choicesFor(scenario).map(result=>[result,result]))+'</select></label>'
          +(isIncoming?'<label>Prioridad valorada <select name="priority" required><option value="">Selecciona una prioridad</option>'
           +options(priorities.map(priority=>[priority,priority]))+'</select></label>':'')
          +(isFile?'<label>Procedencia <input name="source" required maxlength="200"></label>':'')
          +'<label>'+(isFile?'Propuesta y justificación':'Actuación y seguimiento')+' <textarea name="note" required maxlength="2000"></textarea></label>'
          +'<button>Entregar ejercicio</button></form>':''))
       +'</article>';
    }).join('')||'<p>No tienes ejercicios asignados.</p>'));
}
module.exports = { classroomLogin, loginPage, teacherPage, studentPage, practiceId };
