'use strict';

const { app, BrowserWindow } = require('electron');
const { createServer, request } = require('node:http');
const { once } = require('node:events');
const { join } = require('node:path');
const { randomUUID } = require('node:crypto');

function classroomAddress(value) {
  try {
    const url = new URL(value.trim().startsWith('http://') ? value.trim() : 'http://'+value.trim());
    const classroom=url.pathname==='/' && !url.hash;
    const personal=url.pathname==='/acceso' && (
      (!url.search && /^#codigo=(?:[0-9A-F]{20}|[2-9A-HJKMNP-Z]{8})$/.test(url.hash)) ||
      (!url.hash && /^\?codigo=(?:[0-9A-F]{20}|[2-9A-HJKMNP-Z]{8})$/.test(url.search)));
    if (url.protocol==='http:' && url.port && ((classroom && !url.search)||personal) &&
        !url.username && !url.password && /^(?:10\.|172\.(?:1[6-9]|2[0-9]|3[01])\.|192\.168\.)\d{1,3}\.\d{1,3}(?:\.\d{1,3})?$/.test(url.hostname) &&
        url.hostname.split('.').length===4) return url;
  } catch { /* The form will display a validation error. */ }
  return null;
}

function localRelay(target) {
  const voz=require('./voz.cjs').servicio(
    app.isPackaged?join(process.resourcesPath,'voz'):join(__dirname,'../voz'),
    app.isPackaged?join(process.resourcesPath,'modelos'):join(__dirname,'../dist/voz'))
  const servidor=createServer((incoming, outgoing) => {
    if (incoming.headers.host!=='127.0.0.1:'+incoming.socket.localPort ||
        !/^\/(?!\/)/.test(incoming.url) || !['GET','POST'].includes(incoming.method)) {
      outgoing.writeHead(400).end();
      return;
    }
    if(incoming.url.startsWith('/voz-local/'))return voz.atender(incoming,outgoing);
    const headers = { host:target.host };
    for (const key of ['cookie','content-type','content-length','accept']) {
      if (incoming.headers[key]) headers[key]=incoming.headers[key];
    }
    const upstream=request({
      hostname:target.hostname,port:target.port,path:incoming.url,method:incoming.method,headers,timeout:45000
    }, response => {
      if (response.headers.location && !/^\/(?!\/)/.test(response.headers.location)) {
        response.destroy();
        outgoing.writeHead(502).end('Redirección del aula no admitida.');
        return;
      }
      outgoing.writeHead(response.statusCode,response.headers);
      response.pipe(outgoing);
    });
    outgoing.on('close',()=>upstream.destroy());
    upstream.on('timeout',()=>upstream.destroy());
    upstream.on('error',()=>{
      if (!outgoing.headersSent) outgoing.writeHead(502,{'Content-Type':'text/plain; charset=utf-8'});
      outgoing.end('No se puede conectar con el aula. Comprueba la dirección y que el aula sigue abierta.');
    });
    incoming.pipe(upstream);
  });
  servidor.once('close',voz.cerrar);
  return servidor;
}

function allowMicrophone(contents, origin) {
  const owns = (candidate, url, permission) => candidate===contents &&
    permission==='media' && typeof url==='string' && (url===origin || url.startsWith(origin+'/'));
  contents.session.setPermissionRequestHandler((candidate,permission,callback,details)=>
    callback(owns(candidate,details.requestingUrl,permission) && details.mediaTypes?.every(type=>type==='audio')===true));
  contents.session.setPermissionCheckHandler((candidate,permission,requestingOrigin,details)=>
    owns(candidate,requestingOrigin,permission) && details.mediaType==='audio');
}

async function openStudent() {
  const partition='simtele-alumno-'+randomUUID();
  const window=new BrowserWindow({title:'SIMTELE Alumno '+app.getVersion(),width:1200,height:850,show:false,
    webPreferences:{partition,sandbox:true}});
  window.on('page-title-updated', event => event.preventDefault());
  const contents=window.webContents;
  let relay, origin, connecting=false;
  contents.setWindowOpenHandler(()=>({action:'deny'}));
  let closing=false;
  window.on('close',()=>{closing=true;});
  async function launcher(hash='') {
    if(closing||window.isDestroyed())return;
    try{
      await window.loadFile(join(__dirname,'acceso-alumno.html'),{hash});
      if(!closing&&!window.isDestroyed())window.show();
    }catch(error){
      if(!closing&&!window.isDestroyed())throw error;
    }
  }
  contents.on('will-navigate',event=>{
    const url=new URL(event.url);
    if (origin && url.origin===origin) return;
    event.preventDefault();
    if (url.origin!=='https://aula.invalid' || url.pathname!=='/entrar' || connecting || origin) return;
    const target=classroomAddress(url.searchParams.get('address')||'');
    if (!target) { launcher('direccion').catch(()=>{}); return; }
    connecting=true;
    relay=localRelay(target);
    relay.listen(0,'127.0.0.1');
    once(relay,'listening').then(()=>{
      if(window.isDestroyed()){ relay.close();return; }
      origin='http://127.0.0.1:'+relay.address().port;
      allowMicrophone(contents,origin);
      return window.loadURL(origin+target.pathname+target.search+target.hash);
    }).catch(()=>{
      connecting=false;
      origin=null;
      relay.close();
      if(!window.isDestroyed())launcher('conexion').catch(()=>{});
    });
  });
  contents.on('will-redirect',event=>{
    if(new URL(event.url).origin!==origin)event.preventDefault();
  });
  window.on('closed',()=>{relay?.close();relay?.closeAllConnections();});
  await launcher();
  return window;
}

module.exports={openStudent,allowMicrophone};
