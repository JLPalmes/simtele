'use strict';

const { randomUUID } = require('node:crypto');

function audioCalls({ assignmentFor, recordAttempt }) {
  const calls = new Map();

  function end(call, result) {
    call.state = 'ended';
    call.result = result;
    delete call.offer;
    delete call.answer;
    recordAttempt(call.assignmentId, result, call.startedAt);
  }

  function signal(session, form) {
    const id = form.get('id');
    const assignment = assignmentFor(id, session);
    const role = session.role;
    if (!assignment) return { status: 404 };
    const direction = assignment.console ? 'Entrante' : 'Agenda';
    const caller = direction === 'Entrante' ? 'docente' : 'alumno';
    const action = form.get('action');
    const now = Date.now();
    let call = calls.get(id);
    if (call && call.state !== 'ended' && (now - Math.min(...Object.values(call.lastSeen)) > 25000 ||
        (call.state==='ringing' && now-Date.parse(call.startedAt)>45000))) {
      end(call, call.connected?.size === 2 ? 'Comunicación interrumpida' : call.accepted ? 'Fallo técnico' : 'Sin respuesta');
    }
    const description = form.get('sdp');
    const sdpValid = typeof description === 'string' && description.length <= 20000 &&
      description.startsWith('v=0') && /(?:^|\r?\n)m=audio /.test(description) &&
      !/(?:^|\r?\n)m=(?!audio )/.test(description);
    if (action === 'offer' && caller === role && (!call || call.state === 'ended') && sdpValid &&
        !(direction === 'Entrante' && ['Comunicación realizada','Comunicación interrumpida'].includes(call?.result)) &&
        !(direction === 'Agenda' && assignment.attempts?.at(-1)?.outcome === 'Comunicación realizada')) {
      // One role-play conversation at a time for the two participants.
      if ([...calls.values()].some(other => other.state !== 'ended' &&
          (other.docente === assignment.teacher || other.alumno === assignment.student) &&
          now - Math.min(...Object.values(other.lastSeen)) <= 25000)) return {status:409};
      call = {
        id: randomUUID(), assignmentId: id, docente: assignment.teacher, alumno: assignment.student,
        direction, caller, state: 'ringing', offer: description, lastSeen: {[role]: now},
        startedAt: new Date().toISOString()
      };
      calls.set(id, call);
    } else if (action !== 'state') {
      if (!call || call.id !== form.get('call') || call.state === 'ended') return {status:409};
      if (action === 'answer' && caller !== role && call.state === 'ringing' && sdpValid) {
        call.answer = description;
        call.accepted = true;
        call.state = 'accepted';
      } else if (action === 'connected' && call.state === 'accepted') {
        (call.connected ||= new Set()).add(role);
      } else if (action === 'end') {
        end(call, call.connected?.size === 2 ? 'Comunicación realizada' : call.accepted ? 'Fallo técnico' : 'Sin respuesta');
      } else if (action === 'unanswered' && direction === 'Agenda' && role === 'docente' && call.state === 'ringing') {
        end(call, 'Sin respuesta');
      } else if (action === 'failed') {
        end(call, call.connected?.size === 2 ? 'Comunicación interrumpida' : 'Fallo técnico');
      } else return {status:409};
    }
    if (!call) return {status:200, body:{state:'idle'}};
    if (call.state !== 'ended') call.lastSeen[role] = now;
    return {status:200,body:{
      id:call.id,state:call.state,caller,result:call.result,accepted:!!call.accepted,
      offer:role!==caller ? call.offer : undefined,
      answer:role===caller ? call.answer : undefined
    }};
  }
  signal.reset=()=>calls.clear();
  return signal;
}

module.exports = { audioCalls };
