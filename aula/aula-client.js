'use strict';

const access = document.querySelector('[data-personal-access]');
if (access && location.hash) {
  const code = new URLSearchParams(location.hash.slice(1)).get('codigo');
  history.replaceState(null, '', location.pathname);
  if (/^(?:[0-9A-F]{20}|[2-9A-HJKMNP-Z]{8})$/.test(code || '')) {
    access.elements.namedItem('code').value = code;
    access.requestSubmit();
  }
}

const classroom = document.getElementById('classroom-access');
if (classroom) {
  const address = document.getElementById('classroom-address');
  const field = document.getElementById('classroom-link');
  const feedback = document.getElementById('classroom-copy-status');
  function personalLink(code) {
    const link = new URL('/acceso', address.value);
    link.search = new URLSearchParams({codigo: code}).toString();
    return link.href;
  }

  async function copyLinks(button, value, confirmation) {
    field.value = value;
    field.hidden = false;
    field.focus();
    field.select();
    try {
      // Keep clipboard copying available in Electron and in HTTP classrooms.
      if (!document.execCommand('copy')) await navigator.clipboard.writeText(value);
      field.hidden = true;
      button.focus();
      feedback.textContent = confirmation;
    } catch {
      feedback.textContent = 'Copia el texto seleccionado.';
    }
  }

  classroom.addEventListener('click', event => {
    const button = event.target.closest('[data-copy-code]');
    if (button) void copyLinks(button, personalLink(button.dataset.copyCode), 'Enlace personal copiado.');
  });

  const copyAll = document.getElementById('classroom-copy-all');
  copyAll?.addEventListener('click', () => {
    const links = [...classroom.querySelectorAll('[data-copy-code]')].map(button => {
      const pupil = button.closest('tr').cells[0].textContent;
      return pupil + ' — ' + personalLink(button.dataset.copyCode);
    });
    if (links.length) {
      const confirmation = links.length === 1 ? '1 enlace personal copiado.' : links.length + ' enlaces personales copiados.';
      void copyLinks(copyAll, links.join('\n'), confirmation);
    }
  });
}

const pending = document.getElementById('classroom-pending');
const waiting = document.getElementById('classroom-waiting');
const reviewed = document.getElementById('classroom-reviewed');
const modelStatuses = () => [...document.querySelectorAll('[data-model-status]')];

async function refreshStatus() {
  try {
    if (document.hidden) return;
    if (classroom) {
      const response = await fetch('/classroom-status', {cache: 'no-store'});
      if (!response.ok) return;
      const data = await response.json();
      const states = new Map(data.entries.map(({id,state}) => [id,state]));
      for (const cell of classroom.querySelectorAll('[data-classroom-state]')) {
        const state = states.get(cell.dataset.classroomState);
        if (!state) continue;
        if (cell.textContent !== state) cell.textContent = state;
        cell.parentElement.querySelector('[data-available-review]').hidden = state !== 'Entregada' && state !== 'Revisada';
      }
      if (pending) pending.textContent = data.pending + ' por revisar';
      if (waiting) waiting.textContent = data.waiting + ' sin entregar';
      if (reviewed) reviewed.textContent = data.reviewed + ' revisadas';
    } else {
      const response = await fetch('/ai-models', {cache: 'no-store'});
      if (!response.ok) return;
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      const sections = [...next.querySelectorAll('[data-model-status]')];
      modelStatuses().forEach((section, index) => {
        const updated = sections[index];
        if (updated && !section.contains(document.activeElement) && section.innerHTML !== updated.innerHTML) {
          section.replaceWith(updated);
        }
      });
    }
  } catch {
    // A temporary connection failure is retried at the next refresh.
  } finally {
    setTimeout(refreshStatus, 5000);
  }
}

if (classroom || modelStatuses().length) setTimeout(refreshStatus, 5000);

const assignmentForm=document.getElementById('assignment-form');
if(assignmentForm){
  const {students,aiModel,csrf}=assignmentForm.elements;
  const rosterStatus=document.getElementById('roster-status');
  const saveList=document.getElementById('save-roster');
  let saved=students.defaultValue;
  saveList.onclick=async()=>{
    saveList.disabled=true;
    try{
      const response=await fetch('/class-roster',{method:'POST',body:new URLSearchParams({students:students.value,csrf:csrf.value})});
      if(response.status===400){rosterStatus.textContent='Introduce entre 1 y 40 alias distintos de hasta 60 caracteres.';return}
      if(!response.ok)throw Error();
      const {names}=await response.json();
      saved=names.join('\n');
      rosterStatus.textContent='Lista guardada en este equipo · '+names.length+' alumnos';
    }catch{rosterStatus.textContent='No se ha podido guardar la lista.'}
    finally{saveList.disabled=false}
  };
  document.getElementById('restore-roster').onclick=()=>{
    if(saved)students.value=saved;
    rosterStatus.textContent=saved?'Lista recuperada.':'Todavía no hay una lista guardada.';
  };
  const button=document.getElementById('refresh-models');
  const status=document.getElementById('model-status');
  button.onclick=async()=>{
    button.disabled=true;
    status.textContent='Consultando Ollama…';
    try{
      const {models,offline}=await (await fetch('/installed-models')).json();
      const selected=aiModel.value;
      aiModel.length=1;
      for(const [id,label] of models)aiModel.add(new Option(label,id,false,id===selected));
      status.textContent=offline?'Ollama no responde.':models.length?'Modelos instalados · '+models.length:'Sin modelos compatibles instalados.';
    }catch{aiModel.length=1;status.textContent='No se pudo consultar Ollama.'}
    finally{button.disabled=false}
  };
  button.click();
}
