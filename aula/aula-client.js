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
  classroom.addEventListener('click', async event => {
    const button = event.target.closest('[data-copy-code]');
    if (!button) return;
    const link = new URL('/acceso', address.value);
    link.hash = new URLSearchParams({codigo: button.dataset.copyCode}).toString();
    field.value = link.href;
    field.hidden = false;
    field.focus();
    field.select();
    try {
      // Keep clipboard copying available in Electron and in HTTP classrooms.
      if (!document.execCommand('copy')) await navigator.clipboard.writeText(link.href);
      field.hidden = true;
      button.focus();
      feedback.textContent = 'Enlace personal copiado.';
    } catch {
      feedback.textContent = 'Copia el enlace seleccionado.';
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
