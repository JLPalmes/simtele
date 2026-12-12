# SIMTELE — Simulador docente de teleasistencia

**Autor y responsable funcional:** Juan Luis Palmés Martín  
**Versión del código fuente:** 1.1.0

SIMTELE es un simulador de teleasistencia para Formación Profesional. El puesto docente permite asignar casos, recibir entregas y revisar prácticas. El archivo de práctica libre permite al alumnado entrenar de forma autónoma.

## Descargas y uso

- **SIMTELE Docente para Windows x64.** Desde **Modo aula** se asignan ejercicios, se generan códigos individuales y se revisan entregas.
- **SIMTELE Alumno para Windows x64.** Aplicación independiente para acceder por dirección y código, con soporte de audio. Los dos instaladores se generan en la [validación de Windows](https://github.com/JLPalmes/simtele/actions/workflows/validar-windows.yml).
- **Práctica libre.** Abre el [HTML autónomo](prototipo/v0.14.5/index.html) en un navegador y utiliza **Banco de escenarios**. Incluye los 100 casos originales y funciona sin conexión.
- **Alcance de despliegue.** El modo aula usa HTTP en la red local y está pensado para alias y datos ficticios. El instalador se probó en Windows x64 y Windows 11 ARM. La conectividad debe comprobarse en la red del centro.

## Licencia

Copyright © 2026 Juan Luis Palmés Martín. SIMTELE se distribuye bajo la **GNU Affero General Public License, versión 3.0** (`AGPL-3.0-only`). Consulta [LICENSE](LICENSE). El código fuente correspondiente está en la etiqueta de cada publicación.

## Alcance acordado
- Consola de teleoperador, puesto docente y rol de persona usuaria en prácticas por parejas.
- Al menos 100 expedientes ficticios coherentes y 100 escenarios iniciales ampliables.
- Agenda puntual y recurrente con ejecuciones y trazabilidad separadas.
- Prácticas individuales sin IA y por parejas con audio, más modo evaluación.
- Uso en servidor institucional, ordenador del profesor o equipo individual, sujeto a validación técnica.
- Sin telefonía exterior ni avisos reales a servicios de emergencia.
- La inteligencia artificial se reserva para una versión posterior.

## Prototipo de interfaz

- [Prototipo 0.14.5](prototipo/v0.14.5/index.html): «Crear seguimiento» en el grupo de acciones de la alarma entrante.

- [Prototipo 0.14.4](prototipo/v0.14.4/index.html): identifica recursos pendientes de llamadas cerradas y permite cancelarlos con justificación o actualizar su resultado.

- [Prototipo 0.14.3](prototipo/v0.14.3/index.html): restaura las casillas guardadas al revisar la valoración y permite volver a la llamada con el botón.

- [Prototipo 0.14.2](prototipo/v0.14.2/index.html): alinea en horizontal las casillas del protocolo de valoración.

- [Prototipo 0.14.1](prototipo/v0.14.1/index.html): orden de valoración en alarmas, un único botón de recursos y casillas de protocolo alineadas.

- [Prototipo 0.14.0](prototipo/v0.14/index.html): ficha imprimible de cada valoración, con evidencias, rúbrica y comentario. En «Evaluación formativa», abre una valoración y pulsa «Imprimir valoración».

- [Prototipo 0.13.0](prototipo/v0.13/index.html): sesiones locales por alias, con guardado independiente y recuperación de la sesión anterior como «Alumno 07». Véase [Sesiones locales](docs/sesiones-0.13.md).

- [Prototipo 0.12.2](prototipo/v0.12.2/index.html): acceso directo «Prácticas de expediente» a los seis ejercicios de administración.

- [Prototipo 0.12.1](prototipo/v0.12.1/index.html): progreso visible de la evaluación, acceso a la siguiente revisión e historial por actuación. Conserva las revisiones de la 0.12.0.

- [Prototipo 0.12.0](prototipo/v0.12/index.html): evaluación formativa con pesos configurables, evidencias y revisiones que conservan la rúbrica aplicada. Véase [Evaluación formativa](docs/evaluacion-0.12.md).

- [Prototipo 0.11.0](prototipo/v0.11/index.html): seis prácticas de expediente y revisión de decisiones, propuestas y justificaciones. Véase [Prácticas de expediente](docs/fichas-0.11.md).

- [Prototipo 0.10.0](prototipo/v0.10/index.html): 20 escenarios con guion de llamada saliente o agenda y registro del resultado simulado. Véase [Llamadas salientes y agendas guiadas](docs/salientes-0.10.md).

- [Prototipo 0.9.0](prototipo/v0.9/index.html): 100 expedientes ficticios y banco de 100 escenarios, 74 de ellos disponibles como alarmas entrantes. Véase [Expedientes y escenarios](docs/catalogo-0.9.md).

- [Prototipo 0.8.0](prototipo/v0.8/index.html): alarmas duplicadas, cortes de comunicación, transferencia y escalado con acuse simulado. Véase [Eventos de alarmas entrantes](docs/alarmas-0.8.md).

- [Prototipo 0.7.0](prototipo/v0.7/index.html): seguimiento de recursos con estados auditables después de la llamada. Véase [Seguimiento de recursos simulados](docs/recursos-0.7.md).

- [Prototipo 0.6.0](prototipo/v0.6/index.html): priorización de alarmas, recepción sin expediente, cierre documental independiente y búsqueda de expedientes. Véase la [auditoría y verificación](docs/auditoria-0.6.md).

- [Prototipo 0.5 con gestión de alarmas entrantes](prototipo/v0.5/index.html): descargar HTML y abrir en navegador; clasificación, protocolos docentes, incidencias y auditoría.
- [Prototipo 0.4 con recurrencia de agendas](prototipo/v0.4/index.html): descargar HTML y abrir en navegador. GitHub muestra código, no lo ejecuta.
- [Prototipo 0.3 con persistencia local](prototipo/v0.3/index.html): se conserva intacto como referencia validada en Brave.
- [Prototipo 0.2.3 validado por el usuario](prototipo/v0.2/index.html): conservado intacto como referencia.
- [Prototipo 0.1 de referencia](prototipo/index.html): conservado sin cambios para comparar y detectar regresiones.
- Funciones 0.1 conservadas: ventanas movibles, redimensionables y acoplables; expedientes sintéticos; alarmas; agendas, llamadas simuladas, cierre de llamadas.
- Novedades 0.2: edición de datos autorizados del expediente, notas, nuevos contactos, creación y modificación de agendas, campo de periodicidad, solicitudes de recursos simuladas y agendas de seguimiento.
- Corrección **0.2.1**: botón «Editar expediente» fijo junto al selector de persona (fuera de la zona desplazable), editor con pestañas de domicilio, riesgos e información sociosanitaria y observaciones.
- Ampliación **0.2.2**: seleccionar contacto en «Grupo de contacto» y añadir, modificar o dar de baja sin borrado físico; procedencia y justificación obligatorias y registro de cambios durante la sesión.
- Corrección **0.2.3**: procedencia y justificación visibles en el detalle del contacto, precargadas al reabrir su edición y conservadas en el historial de cambios de la sesión. No es persistencia entre recargas. Se conserva intacta v0.1.
- **La recurrencia 0.2 solo registra la periodicidad**: todavía no genera automáticamente nuevas ocurrencias. Los recursos y seguimientos se registran solo en memoria de la sesión.
- Novedad **0.3**: guardado automático en almacenamiento del navegador (cuando esté disponible), recuperación de sesión, guardar ahora, exportar/importar copia JSON con confirmación y restaurar datos iniciales. Se ha probado la recuperación y restauración en un entorno DOM simulado.
- Novedad **0.5.2**: recepción de escenarios ficticios; identificación y valoración estructuradas; prioridad y protocolo P02–P20 seleccionable entre los apropiados; pasos documentables por protocolo; registro de recepción, atención, valoración, recursos, fin de comunicación y resolución independiente de incidencia; cola de llamadas compatible con concurrencia; persistencia y migración del almacenamiento 0.4 cuando el navegador lo comparte. **No hay teléfono, audio ni servicios reales conectados.**
- Novedad **0.4 / corrección 0.4.2**: reloj docente con avance temporal, agendas recurrentes diarias, semanales y mensuales; ejecuciones independientes, prevención de duplicados e historial de intentos y resultados de llamadas. Al avanzar el reloj se marcan como atrasadas las agendas pendientes cuya fecha ya ha pasado, sin alterar las realizadas o canceladas. Al editar una agenda recurrente, la serie futura se actualiza sin modificar las ejecuciones ya realizadas. Importación de copias JSON de v0.3 y v0.4; migración del almacenamiento de v0.3 cuando el navegador lo comparte.
- **Advertencia:** al abrir archivos mediante `file://`, el almacenamiento local puede variar por navegador, perfil y ruta. No se garantiza migración automática al renombrar o mover el archivo: conservar copia JSON para trasladar datos a una nueva versión. El archivo JSON contiene datos de la práctica en texto legible. No usar información personal real.
- **Limitaciones:** sin audio, servidor, base de datos centralizada, evaluación completa, control de concurrencia ni biblioteca final de 100 expedientes/escenarios.
- Comprobadas sintaxis, inicialización, recurrencia diaria, antduplicados, cálculo mensual (fin de mes) y recuperación en un entorno DOM simulado. **v0.10.0 comprobada por el responsable funcional; v0.4.2 validada funcionalmente en Brave por el usuario; v0.5.2 probada por script con DOM simulado (14 comprobaciones de recepción, concurrencia, incidentes, auditoría, guardado y reinicio). Pendiente navegador real de v0.5.2.**

## Puesto docente

El catálogo del aula contiene 105 casos, incluidos ejercicios de alarmas simultáneas y una pregunta de protocolo de selección única, separada de la valoración general. Las tandas se pueden archivar, restaurar y borrar con confirmación. El [piloto de examen con puestos separados](docs/piloto-aula.md) describe la evolución del modo aula.

### Práctica de turno y revisión

Selecciona **Turno · agendas, alarma y relevo** en el banco del aula. El
alumno organiza las llamadas, documenta una alarma sobrevenida, aplaza
y retoma un recordatorio y entrega el relevo. El servidor conserva la
secuencia de acciones y el docente revisa esa secuencia junto al informe
del alumno. La rúbrica incluye criterios observables según el caso y la
opción **No observado**. Los criterios observados requieren una evidencia.

### Copias del aula

Usa **Aula → Exportar copia del aula** para guardar asignaciones, entregas,
borradores, estados de archivo y revisiones. Para restaurar, cierra el aula
y usa **Aula → Restaurar copia del aula**. Antes de sustituir las prácticas
se guarda una copia del estado anterior en la carpeta de datos.

## Documentación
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
- Aportar, si es posible, capturas legítimas de PNC 8.3 para contrastar la apariencia.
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
