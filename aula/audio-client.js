'use strict';

(() => {
  const panel = document.querySelector('#audioPanel');
  const {id, csrf, role, direction} = panel.dataset;
  const incomingConsole = direction === 'Entrante' && role === 'alumno';
  const caller = direction === 'Entrante' ? 'docente' : 'alumno';
  const $ = name => document.getElementById(name);
  const remote = $('audioRemote');
  let pc, stream, current, localCall, busy = false, applying = false, disposed = false, lastSync = Date.now();
  let notice = '';
  const audioWorks = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && !!window.RTCPeerConnection;

  if (incomingConsole) {
    panel.className = 'callcard';
    document.querySelector('#workspace').before(panel);
  }

  async function send(action, extras = {}) {
    const response = await fetch('/audio-signal', {method:'POST', cache:'no-store',
      signal:AbortSignal.timeout(4500), body:new URLSearchParams({id, csrf, action, call:current?.id||'', ...extras})});
    if (response.status === 404) {
      disposed = true;
      release();
      throw Error('Esta práctica de audio ya no está disponible.');
    }
    if (response.status === 409) throw Error('La llamada ha cambiado o hay otra llamada en curso.');
    if (!response.ok) throw Error('Se ha perdido la conexión con el aula.');
    lastSync = Date.now();
    return response.json();
  }

  function release() {
    pc?.close();
    stream?.getTracks().forEach(track => track.stop());
    pc = stream = localCall = null;
    remote.srcObject = null;
    $('audioMute').textContent = 'Silenciar micrófono';
  }

  function publish(name, detail) {
    window.dispatchEvent(new CustomEvent(name,{detail}));
  }

  function render() {
    const state = current?.state || 'idle';
    const connected = pc?.connectionState === 'connected';
    const blocked = !audioWorks || busy || disposed;
    const complete = state === 'ended' && (direction === 'Entrante' ? ['Comunicación realizada','Comunicación interrumpida'].includes(current.result) : current.result === 'Comunicación realizada');
    $('audioStart').hidden = role !== caller || !['idle','ended'].includes(state) || complete;
    $('audioStart').textContent = direction === 'Entrante' ? 'Lanzar alarma' : state === 'ended' ? 'Reintentar llamada' : 'Marcar agenda';
    $('audioAnswer').hidden = incomingConsole || state !== 'ringing' || role === caller;
    $('audioNoAnswer').hidden = direction !== 'Agenda' || role !== 'docente' || state !== 'ringing';
    $('audioEnd').hidden = state !== 'accepted' && !(state==='ringing' && role===caller);
    $('audioMute').hidden = !stream || !connected;
    for (const button of panel.querySelectorAll('button')) button.disabled = blocked;
    $('audioStatus').textContent = !audioWorks ? 'Para usar el micrófono, abre SIMTELE Alumno.'
      : notice || (state === 'idle' ? 'En espera'
      : state === 'ringing' ? (role === caller ? 'Llamando…' : 'Llamada entrante')
      : state === 'accepted' ? (connected ? 'Comunicación en curso' : 'Conectando el audio…')
      : current.result);
    if (incomingConsole) publish('simtele-audio-state',{state,id:current?.id,accepted:current?.accepted,
      canAnswer:state==='ringing'&&!blocked,result:current?.result});
  }

  async function update(next) {
    current = next;
    if (next.prompt && $('audioPrompt')) $('audioPrompt').textContent=next.prompt;
    if (next.state==='ended') release();
    if (next.state==='accepted' && localCall===next.id && role===caller && pc && !pc.remoteDescription && !applying) {
      applying = true;
      try { await pc.setRemoteDescription({type:'answer',sdp:next.answer}); }
      finally { applying = false; }
    }
    render();
  }

  async function prepare() {
    release();
    if (!audioWorks) throw Error('Usa el acceso de alumno en SIMTELE para habilitar el micrófono.');
    try { stream = await navigator.mediaDevices.getUserMedia({audio:true}); }
    catch { throw Error('No se pudo abrir el micrófono. Comprueba el permiso y el dispositivo de entrada.'); }
    const connection = new RTCPeerConnection({iceServers:[]});
    pc = connection;
    stream.getTracks().forEach(track => connection.addTrack(track,stream));
    connection.ontrack = event => {
      remote.srcObject = event.streams[0] || new MediaStream([event.track]);
      remote.play().catch(() => {
        notice = 'Pulsa Reproducir en el control de audio para escuchar.';
        remote.controls = true;
        render();
      });
    };
    connection.onconnectionstatechange = () => {
      if (pc!==connection) return;
      if (connection.connectionState==='connected') send('connected').catch(() => {});
      if (connection.connectionState==='failed') act(() => send('failed'));
      render();
    };
  }

  async function description(create) {
    await pc.setLocalDescription(await create());
    await new Promise(resolve => {
      const connection = pc;
      const check = () => { if(connection.iceGatheringState==='complete') finish(); };
      const finish = () => { clearTimeout(timer);connection.removeEventListener('icegatheringstatechange',check);resolve(); };
      const timer = setTimeout(finish,3500);
      connection.addEventListener('icegatheringstatechange',check);
      check();
    });
    return pc.localDescription.sdp;
  }

  async function act(run) {
    if (busy || disposed) return false;
    busy = true;
    notice = '';
    render();
    try { await update(await run()); return true; }
    catch (error) {
      if (current?.state!=='accepted') release();
      notice=error.message;
      return false;
    } finally { busy=false;render(); }
  }

  $('audioStart').onclick = () => act(async () => {
    await prepare();
    const next = await send('offer',{sdp:await description(() => pc.createOffer())});
    localCall = next.id;
    return next;
  });

  async function answer() {
    return act(async () => {
      await prepare();
      localCall = current.id;
      await pc.setRemoteDescription({type:'offer',sdp:current.offer});
      return send('answer',{sdp:await description(() => pc.createAnswer())});
    });
  }

  $('audioAnswer').onclick = answer;
  $('audioNoAnswer').onclick = () => act(() => send('unanswered'));
  $('audioEnd').onclick = () => act(() => send('end'));
  $('audioMute').onclick = () => {
    const track = stream?.getAudioTracks()[0];
    if (!track) return;
    track.enabled=!track.enabled;
    $('audioMute').textContent=track.enabled?'Silenciar micrófono':'Activar micrófono';
  };

  if (incomingConsole) {
    window.simteleAnswerAudio = answer;
    window.simteleEndAudio = () => act(() => send('end'));
  }

  async function poll() {
    if (disposed) return;
    if (!busy) {
      try { const next=await send('state'); if(!busy)await update(next); }
      catch (error) {
        if (Date.now()-lastSync>10000) release();
        notice=error.message;
        render();
      }
    }
    if (!disposed) setTimeout(poll,700);
  }

  window.addEventListener('pagehide', () => {
    disposed=true;
    if (current?.state==='accepted' || (current?.state==='ringing'&&role===caller)) {
      navigator.sendBeacon('/audio-signal',new URLSearchParams({id,csrf,action:'end',call:current.id}));
    }
    release();
  },{once:true});
  render();
  poll();
})();
