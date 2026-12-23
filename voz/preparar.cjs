'use strict'
// Preparar desde la raíz con npm ci --prefix voz y node voz/preparar.cjs [--small].
const fs=require('node:fs')
const {join}=require('node:path')
const {createHash}=require('node:crypto')
const {execFileSync}=require('node:child_process')
const destino=join(__dirname,'../dist/voz')
fs.mkdirSync(destino,{recursive:true})
const archivos=[
 ['asr-models','silero_vad.onnx','9E2449E1087496D8D4CABA907F23E0BD3F78D91FA552479BB9C23AC09CBB1FD6'],
 ['asr-models','sherpa-onnx-whisper-base.tar.bz2','911B2083EFD7C0DCA2AC3B358B75222660DC09FB716D64FBFC417BA6C99FF3DE'],
 ['tts-models','vits-piper-es_ES-sharvard-medium-int8.tar.bz2','BF5507CBDEDEA650365BD6175B3164A8ECCA5847533DDF97AFCBA9D76EA599D1'],
 ['tts-models','vits-piper-es_ES-davefx-medium-int8.tar.bz2','8BB8AC1CEFB727CAEC9BD9C6C3185C673C8B42C53BD29BB25D5A7715DAC37125']
]
if(process.argv.includes('--small'))archivos.push(['asr-models','sherpa-onnx-whisper-small.tar.bz2','486A46AFBB7BA798507190FFE02FEA2DD726049AF212E774537EFAC6AFB210A6'])
async function preparar(){
 for(const [grupo,nombre,huella] of archivos){
   const comprimido=nombre.endsWith('.bz2')
   const ruta=join(destino,comprimido?'..':'.',nombre)
   const existe=fs.existsSync(ruta)
   const archivo=existe?ruta:ruta+'.part'
   if(!existe)execFileSync('curl',['-fsSL','--retry','2','https://github.com/k2-fsa/sherpa-onnx/releases/download/'+grupo+'/'+nombre,'-o',archivo],{stdio:'inherit'})
   const hash=createHash('sha256')
   for await(const bloque of fs.createReadStream(archivo))hash.update(bloque)
   if(hash.digest('hex').toUpperCase()!==huella)throw Error('Archivo diferente al probado: '+nombre)
   if(!existe)fs.renameSync(archivo,ruta)
   if(comprimido&&!process.argv.includes('--verificar'))execFileSync('tar',['-xf',ruta,'-C',destino],{stdio:'inherit'})
   console.log(nombre,'verificado')
 }
}
preparar().catch(e=>{console.error(e);process.exitCode=1})
