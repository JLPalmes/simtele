# SIMTELE — Simulador docente de teleasistencia

**Autor y responsable funcional:** Juan Luis Palmés Martín  
**Puesto docente y puesto alumno:** 2.2.0 · **Práctica libre autónoma:** 1.2.2

SIMTELE es un simulador de teleasistencia para Formación Profesional. El puesto docente permite asignar casos, recibir entregas y revisar prácticas. El archivo de práctica libre permite al alumnado entrenar de forma autónoma.

Los enlaces personales del aula permiten entrar directamente desde el navegador, sin escribir el código y sin depender de JavaScript para el acceso. Los enlaces anteriores siguen siendo compatibles.

## Descargar SIMTELE Aula 2.2.0

| Edición | Windows x64 | macOS con Apple Silicon |
|---|---|---|
| **Docente** | [Descargar Docente (.exe)](https://github.com/JLPalmes/simtele/releases/download/v2.2.0/SIMTELE-Docente-2.2.0-Windows-x64.exe) | [Descargar Docente (.dmg)](https://github.com/JLPalmes/simtele/releases/download/v2.2.0/SIMTELE-Docente-2.2.0-macOS-arm64.dmg) |
| **Alumno** | [Descargar Alumno (.exe)](https://github.com/JLPalmes/simtele/releases/download/v2.2.0/SIMTELE-Alumno-2.2.0-Windows-x64.exe) | [Descargar Alumno (.dmg)](https://github.com/JLPalmes/simtele/releases/download/v2.2.0/SIMTELE-Alumno-2.2.0-macOS-arm64.dmg) |

Instala **Docente** en el equipo que abre el aula y **Alumno** en los equipos del alumnado. También se puede acceder por navegador con el enlace personal. Para la interpretación con audio, utiliza la aplicación Alumno.

En macOS, abre el DMG y arrastra la aplicación a **Aplicaciones**. Los instaladores para Mac requieren un chip de la familia M. Las aplicaciones llevan firma local y carecen de notarización de Apple. macOS puede bloquear la primera apertura.

[Notas de la versión](https://github.com/JLPalmes/simtele/releases/tag/v2.2.0) · [Sumas SHA-256 de los cuatro instaladores](https://github.com/JLPalmes/simtele/releases/download/v2.2.0/SHA256SUMS.txt)

### Novedades de la versión estable 2.2.0

- Conversación escrita con Gemma 4 local, personalidades, memoria de avisos y variantes de respaldo durante las prácticas simultáneas.
- Revisión docente de la comunicación con evidencias y reconocimiento de expresiones equivalentes.
- La Serie 2 seguirá recibiendo mantenimiento en la rama `serie-2`. Se conserva [Aula 2.1.1](https://github.com/JLPalmes/simtele/releases/tag/v2.1.1).

### Novedades de la 2.1.1

- **Lista de alumnos.** Escribe un alias por línea y pulsa **Guardar lista**. El aula carga la lista al abrirse en ese equipo. Si editas el grupo para una práctica, puedes recuperar la última lista guardada con **Recuperar lista**.
- **IA local.** Al asignar una práctica, solo aparecen los modelos compatibles instalados en Ollama. Pulsa **Actualizar modelos** después de instalar uno o elige **Guion sin IA**.
- **Conversaciones.** Los diálogos distinguen mejor las preguntas de los avisos ya realizados y el uso de «su» y «sus» al tratar de usted a la persona usuaria o a un familiar.

### Supervisión y entrega

- En **Supervisión en directo**, consulta la actividad de cada alumno, el tiempo de comunicación y los requerimientos pendientes. Selecciona un puesto para seguir conversaciones, expedientes, agendas, recursos e informes.
- Pausa, reanuda, cambia el ritmo o avanza el reloj de un alumno o del grupo conectado. La tabla indica si cada orden se ha confirmado.
- Envía indicaciones individuales. Las observaciones privadas y los momentos marcados quedan disponibles para la revisión docente.
- El alumnado puede abrir los controles desde el reloj y acceder a **Revisar y entregar** en la cabecera.

La supervisión se aplica a los turnos y perfiles de la serie 2. Durante la práctica, el docente puede ver los formularios en curso, incluso antes de guardarlos.

El modo aula funciona en la red local y usa alias y expedientes ficticios. Comprueba la conectividad y el audio en la red del centro.

## Consola de la serie 2

En **Modo aula**, abre el aula y selecciona un turno del puesto 2 o uno de los 71 perfiles individuales. Cada alumno recibe un enlace personal. El docente elige la modalidad guiada o autónoma. Los turnos permiten alternar alarmas y agendas, consultar expedientes y registrar actuaciones. Se guardan en el equipo docente. Pulsa **Revisar y entregar** junto al reloj. Puedes **Volver al turno** para completar la práctica o pulsar **Entregar al docente** para enviarla. Comprueba la confirmación de entrega antes de cerrar.

La conversación por texto incluye respuestas de guion. Para preguntas abiertas, selecciona un modelo instalado en Ollama en el puesto docente. La evaluación automática orienta la revisión de las conversaciones y la rúbrica queda a cargo del docente. Los ejercicios clásicos siguen disponibles, incluida la interpretación de voz en directo en los casos compatibles.

La serie 2 utiliza accesos y datos independientes. Conserva la [serie 1](https://github.com/JLPalmes/simtele/tree/serie-1) y sus [instaladores 1.4.6](https://github.com/JLPalmes/simtele/releases/tag/v1.4.6). Para trasladar las prácticas anteriores, exporta una copia desde la serie 1 antes de restaurarla en una instalación vacía de la serie 2.

## Descargar práctica libre autónoma

[Descargar SIMTELE Práctica libre 1.2.2 (HTML)](https://github.com/JLPalmes/simtele/releases/download/v1.2.2/SIMTELE-Practica-libre-1.2.2.html). Guarda el archivo y ábrelo en el navegador. Funciona sin instalación y sin conexión.

## Licencia

Copyright © 2026 Juan Luis Palmés Martín. SIMTELE se distribuye bajo la **GNU Affero General Public License, versión 3.0** (`AGPL-3.0-only`). Consulta [LICENSE](LICENSE). El código fuente correspondiente está en la etiqueta de cada publicación.

## Alcance acordado
- Consola de teleoperador, puesto docente y rol de persona usuaria en prácticas por parejas.
- Al menos 100 expedientes ficticios coherentes y 100 escenarios iniciales ampliables.
- Agenda puntual y recurrente con ejecuciones y trazabilidad separadas.
- Prácticas individuales sin IA y por parejas con audio, más modo evaluación.
- Uso en servidor institucional, ordenador del profesor o equipo individual, sujeto a validación técnica.
- Sin telefonía exterior ni avisos reales a servicios de emergencia.
- Interlocutor opcional de IA local en texto en alarmas y agendas con diálogo por el terminal.

## Puesto docente

El catálogo del aula ofrece cinco turnos de la serie 2, 71 perfiles individuales y 105 ejercicios clásicos. Estos últimos incluyen ejercicios de alarmas simultáneas y una pregunta de protocolo de selección única, separada de la valoración general. Las tandas se pueden archivar, restaurar y borrar con confirmación. El [piloto de examen con puestos separados](docs/piloto-aula.md) describe la evolución del modo aula.

### Práctica de turno clásica y revisión

Selecciona **Turno · agendas, alarma y relevo** en el banco del aula. El
alumno organiza las llamadas, documenta una alarma sobrevenida, aplaza
y retoma un recordatorio y entrega el relevo. El servidor conserva la
secuencia de acciones y el docente revisa esa secuencia junto al informe
del alumno. La rúbrica incluye criterios observables según el caso y la
opción **No observado**. La evidencia escrita y el comentario son opcionales.
Puedes guardar la revisión como borrador. Si intentas finalizar con criterios
pendientes, también se guarda lo cumplimentado.

### Copias del aula

Usa **Aula → Exportar copia del aula** para guardar asignaciones, entregas,
borradores, estados de archivo y revisiones. Para restaurar, cierra el aula
y usa **Aula → Restaurar copia del aula**. Antes de sustituir las prácticas
se guarda una copia del estado anterior en la carpeta de datos.

## Documentación
- [Publicación de versiones e instaladores](docs/publicar-version.md)
- [Especificación funcional](docs/especificacion-funcional.md)
- [Pantallas y navegación](docs/interfaz.md)
- [Diseño de consola 0.5](docs/diseno-consola-0.5.md)
- [Modelo de datos](docs/modelo-de-datos.md)
- [Arquitectura y despliegue](docs/arquitectura.md)
- [Protocolos](docs/protocolos.md)
- [Pruebas de aceptación](docs/plan-de-pruebas.md)

## Decisiones pendientes
- D7: confirmar el alcance de la distribución fuera del aula (propuesta: modo autónomo).
- Validar conectividad y permisos del centro, navegadores, micrófonos y auriculares.
- Revisar y validar visualmente el prototipo en un navegador antes de iniciar la implementación del sistema completo.

Los materiales y expedientes utilizarán identidades ficticias. Cualquier documento de terceros se revisará antes de incorporarlo al repositorio.

## Práctica de audio en el aula

En el puesto docente, abre el aula, selecciona una alarma individual con
interlocutor o una agenda y marca **Interpretación en directo con audio**.
Entrega la dirección del aula y el código a cada alumno. El docente abre
**Abrir audio** en la fila del alumno. Se atiende una conversación a la vez.

En el equipo del alumno, abre **SIMTELE Alumno**.
Introduce la dirección del aula y el código. Ambos equipos deben estar en
la misma red local y tener entrada y salida de audio. Con una alarma, el
docente pulsa **Lanzar alarma** y el alumno la atiende en la consola. Con una
agenda, el alumno marca y el docente decide si contesta o simula que nadie
responde. El alumno puede reintentar y después registrar el resultado.

El audio se transmite directamente entre los equipos mediante WebRTC y no
se graba. SIMTELE conserva los intentos y la documentación del ejercicio.


## IA local en texto

En **SIMTELE Docente → Modo aula → Preparar modelos de IA local**, abre
la descarga oficial de Ollama para Windows o macOS, instálalo en el equipo docente
y descarga Qwen3 4B o Gemma 3 4B desde SIMTELE. Los modelos ocupan
aproximadamente 2,5 GB y 3,4 GB de disco, respectivamente. La descarga
inicial necesita internet. El puesto del alumno sigue entrando por
dirección y código y no instala el modelo.

Selecciona un caso marcado **IA por terminal** y elige Qwen o Gemma como
interlocutor en texto. Está disponible en 59 alarmas sencillas, 12 agendas
y 5 casos de alarmas simultáneas. La IA interpreta a la persona usuaria.
Si un intento da ocupado, sin respuesta u otro resultado, SIMTELE lo
registra. El diálogo se abre cuando la persona usuaria atiende. En alarmas
simultáneas, cada comunicación tiene su propia conversación y las señales
sin interlocutor se mantienen en el flujo habitual.

Usa datos ficticios. El diálogo se procesa en Ollama en el equipo docente.
SIMTELE conserva las intervenciones de ambos interlocutores y muestra la
conversación junto a la entrega. Si Ollama falla, el alumno puede reintentar
la respuesta o terminar la comunicación y documentarla.

La comparación de modelos puede reproducirse con `node scripts/comparar-ia.cjs`
desde un entorno de desarrollo con los dos modelos instalados.
