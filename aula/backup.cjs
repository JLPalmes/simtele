'use strict';

const {readFileSync,statSync,writeFileSync}=require('node:fs');

const format='simtele-aula';
const maxBytes=64*1024*1024;
const token=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const dialogue=value=>object(value)&&
  ['turns','replies'].every(key=>!Object.hasOwn(value,key)||
    (Array.isArray(value[key])&&value[key].every(turn=>object(turn)&&typeof turn.text==='string')));

function writeBackup(path,assignments,options){
  const copy={format,version:1,createdAt:new Date().toISOString(),assignments};
  const data=JSON.stringify(copy,null,2);
  if(Buffer.byteLength(data)>maxBytes)throw new Error('La copia supera el límite de 64 MB.');
  writeFileSync(path,data,{mode:0o600,...options});
}

function readBackup(path,cases){
  if(statSync(path).size>maxBytes)throw new Error('La copia supera el límite de 64 MB.');
  let copy;
  try{copy=JSON.parse(readFileSync(path,'utf8'));}
  catch{throw new Error('El archivo no contiene una copia de aula legible.');}
  const seen=new Set(),codes=new Set();
  const valid=item=>{
    if(!object(item)||!token(item.id)||seen.has(item.id)||!Object.hasOwn(cases,item.scenario)||
      item.teacher!=='docente'||typeof item.student!=='string'||typeof item.assignedAt!=='string')return false;
    seen.add(item.id);
    if(item.codeHash){
      if(!/^[a-f0-9]{64}$/.test(item.codeHash)||codes.has(item.codeHash))return false;
      codes.add(item.codeHash);
    }
    const sub=item.submission;
    if(item.review&&(!sub||typeof item.review.feedback!=='string'||
      (item.review.rubric&&!Array.isArray(item.review.rubric.items))))return false;
    if(item.reviewDraft&&(!sub||!object(item.reviewDraft)||typeof item.reviewDraft.feedback!=='string'||
      !Array.isArray(item.reviewDraft.items)||!item.reviewDraft.items.every(entry=>
        object(entry)&&typeof entry.id==='string'&&typeof entry.level==='string'&&typeof entry.evidence==='string')))return false;
    if(item.aiDialogue&&!dialogue(item.aiDialogue))return false;
    if(item.aiDialogues&&(!object(item.aiDialogues)||!Object.values(item.aiDialogues).every(dialogue)))return false;
    if(item.attempts&&!Array.isArray(item.attempts))return false;
    if(sub&&(!object(sub)||
      (sub.trace&&!Array.isArray(sub.trace))||
      (sub.audioAttempts&&!Array.isArray(sub.audioAttempts))||
      (sub.shift&&!Array.isArray(sub.shift.events))))return false;
    if(sub?.alarms&&(!Array.isArray(sub.alarms)||
      !sub.alarms.every(alarm=>object(alarm)&&typeof alarm.title==='string'&&Array.isArray(alarm.trace))||
      !Array.isArray(sub.order)||sub.order.some(index=>!Number.isInteger(index)||index<1||index>sub.alarms.length)||
      (sub.expectedOrder&&(!Array.isArray(sub.expectedOrder)||sub.expectedOrder.some(index=>!Number.isInteger(index)||index<1||index>sub.alarms.length)))))return false;
    return true;
  };
  if(copy?.format!==format||copy.version!==1||!Array.isArray(copy.assignments)||!copy.assignments.every(valid))
    throw new Error('La copia contiene prácticas inválidas o casos incompatibles.');
  return copy.assignments;
}

module.exports={writeBackup,readBackup};
