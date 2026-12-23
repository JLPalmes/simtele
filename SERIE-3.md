# SIMTELE Aula 3 · Prueba local de voz

La versión estable 2.2.0 se conserva en main y serie-2. Esta beta se desarrolla en serie-3. La aplicación continúa bajo AGPL-3.0-only. El idioma de trabajo es el español de España.

## Cómo probarla en Windows x64

1. Utiliza las dos aplicaciones 3.0.0-beta.1, con identidad y carpeta de datos propias. Los archivos de la Serie 2 se conservan. Los instaladores locales no tienen firma de editor.
2. En Docente abre el aula, selecciona Puesto 2 · Turno A, añade un alias de prueba y genera el código. Para probar generación local, selecciona Gemma 4 e2b-it-qat en el equipo docente con Ollama en marcha.
3. En Alumno conecta con la dirección y el código. Utiliza la aplicación de alumno, ya que el navegador conectado directamente a la red del aula carece del motor local de voz.
4. Ponte auriculares con micrófono y atiende la llamada. Pulsa **Hablar** y di «Buenos días, le llamo de teleasistencia. ¿Qué ha pasado?». En modo manual pulsa **Transcribir** para terminar. Con **Al detectar silencio** basta con hacer una pausa. El límite es de unos 24 segundos por intervención.
5. Comprueba el texto. Corrige nombres, cifras o negaciones si hace falta y pulsa **Enviar**. El interlocutor responde en voz alta. Prueba «¿Qué le preocupa más ahora mismo?» y «Me quedo aquí con usted». Elige una de las tres voces para escuchar la última respuesta. **Parar** cancela la reproducción o la captura. Puedes seguir por escrito.
6. Revisa la conversación entregada desde Docente. La rúbrica sigue siendo docente. Los datos sobre dictados, duración de captura y espera técnica son informativos. La duración incluye silencios. No equivale al tiempo de habla efectiva.

## Alcance y límites

Las prácticas de puesto mantienen el motor de texto, las decisiones, los recursos y la evaluación de la Serie 2. La conversación del canal activo admite dictado y reproducción. Los formularios de transmisión a recursos siguen siendo escritos. La detección de silencio termina una intervención y siempre requiere revisar y enviar. No hay conversación continua manos libres ni detección automática de interrupciones durante la reproducción.

La prueba sintética no valida el comportamiento con acentos, ruido de aula, voces superpuestas, micrófonos reales ni equipos de cuatro núcleos. No se asignan puntuaciones automáticas por tono, dicción o acento. No se ha compilado ni validado la beta en macOS. Antes de redistribuir hay que revisar las licencias y atribuciones de los motores, modelos y voces.

## Reproducción técnica

Desde la raíz, con Node, npm, curl y tar disponibles, ejecutar en orden:

```
npm ci
npm ci --prefix voz
node voz/preparar.cjs --small
node voz/laboratorio.cjs base
node voz/laboratorio.cjs small
npm test
npm run build:windows:alumno
npm run build:windows
node scripts/prueba-voz.cjs 1
node scripts/prueba-voz.cjs 10
```

La comparación con Small es opcional. Para compilar basta con preparar Base sin la opción --small. Los modelos se descargan en dist/voz. Los resultados del laboratorio se guardan en dist y las sesiones de prueba en test-results/serie3. Las pruebas requieren Chrome y Gemma 4 local. Se ejecutan con un micrófono sintético y un servidor restringido al ordenador de pruebas.

El reconocimiento utiliza Whisper Base multilingüe cuantizado en español con dos hilos de CPU. Silero VAD detecta el final de la intervención. Piper sintetiza las voces es_ES-sharvard-medium (dos locutores) y es_ES-davefx-medium. Los tres se ejecutan mediante sherpa-onnx en un proceso local independiente. Las fichas MODEL_CARD acompañan a las voces. Los archivos de los modelos y los instaladores se excluyen de Git.

En la primera comparación con diez frases sintéticas por modelo, Whisper Base tardó una mediana de 0,55 s y Small 1,89 s en detectar y reconocer la frase, sin contar la captura. Base transcribió «No he llamado al ciento doce» como «No hay llamado el 112» y confundió «teleasistencia». Small reconoció mejor esas dos expresiones. Se prioriza Base para el primer ensayo en equipos modestos. Las mediciones no estiman la tasa de error con alumnado real.
