# SIMTELE — Modelo conceptual de datos 0.4

**Estado:** esquema lógico, no migraciones ni implementación. Los identificadores son UUID/identificadores opacos. Todos los datos de las personas atendidas son ficticios.

## Entidades principales
- **Organization/Center**: id, nombre, configuración, zona horaria.
- **Course/Group**: id, centro_id, curso, periodo, docente_id.
- **Account**: id, alias, credencial segura, estado; **Membership**: cuenta, grupo, rol.
- **OperatorSession**: id, cuenta, grupo, puesto, inicio/fin reales, estado y transiciones.
- **Person**: id, código ficticio, identidad, nacimiento, ubicación ficticia, convivencia, autonomía, comunicación, riesgos, alertas, estado de servicio, alta/baja, versión.
- **PersonContact**: id, persona_id, identidad ficticia, relación, prioridad, horario, teléfonos simulados, restricciones.
- **Resource**: id, tipo, denominación ficticia, disponibilidad simulada, condiciones.
- **PersonResource**: persona_id, recurso_id, orden/instrucciones.
- **Protocol**: id, clave, versión, vigencia, pasos, criterios de escalado, permisos.
- **ScenarioTemplate**: id, categoría, dificultad, objetivos, datos semilla, guion reservado, eventos, protocolo_version y rúbrica_version.
- **ScenarioRun**: id, plantilla_id, grupo, operadores asignados, modalidad, estado, inicio/fin real y simulado, semilla reproducible, datos aislados.
- **Call**: id, ejecución_id, persona_id opcional, operador_id opcional, dirección, origen, categoría, prioridad inicial, llegada/inicio/fin (reales y simulados), resultado, estado.
- **Incident**: id, ejecución_id, persona_id, llamada_origen_id opcional, clasificación, prioridad, estado, protocolo_version, apertura, resolución y cierre diferenciados.
- **InterventionEvent**: id, ejecución_id, incidente_id opcional, llamada_id opcional, tipo, detalle estructurado, comentario, actor, fecha_real, fecha_simulada, referencia_origen. Registro anexado, no sobrescrito.
- **ContactAttempt**: id, llamada_id, contacto_id/recurso_id, intento_n, medio_simulado, resultado y fechas.
- **ResourceRequest**: id, incidente_id, recurso_id, solicitada, respuesta, estados y resultado.
- **AgendaDefinition**: id, persona_id, tipo, motivo, responsable, fecha_inicio, zona_horaria, ventana, regla_recurrencia, fecha_fin, máximo_intentos, estrategia, estado, versión.
- **AgendaOccurrence**: id, definición_id, fecha_programada, estado, aplazamiento, vínculo_llamada/incident, resultado y cierre; clave única de ocurrencia para evitar duplicados.
- **AgendaAttempt**: id, ocurrencia_id, llamada_id opcional, secuencia, resultado, fecha_real/simulada.
- **Rubric**: id, versión, criterios y pesos; **Assessment**: ejecución_id, rúbrica_version, evidencias, valoración docente, calificación.
- **AuditEvent**: id, actor, entidad, acción, antes/después autorizado, fecha_real, fecha_simulada, correlación y motivo.
- **Attachment/Export**: referencia a informe generado con control de acceso y retención.

## Invariantes
1. Cada llamada pertenece a una ejecución y solo tiene un operador propietario salvo conferencia/transferencia explícita.
2. Una incidencia puede tener múltiples llamadas, contactos, solicitudes de recursos y agendas.
3. Finalizar una llamada no cierra automáticamente una incidencia, y cerrar incidencia no completa automáticamente agendas.
4. Una definición recurrente produce múltiples ocurrencias independientes; el avance temporal no duplica ocurrencias ya generadas.
5. Cada ejecución de escenario tiene una copia aislada de datos de trabajo; la plantilla no se modifica.
6. Las marcas de tiempo reales son inmutables; las simuladas pueden avanzar según reloj del ejercicio.
7. Los eventos de auditoría se anexan. Rectificaciones mediante nuevos eventos que referencian el anterior.
8. Una evaluación conserva las versiones concretas de rúbrica y protocolo.
9. Privacidad: sin pacientes reales y con acceso por grupo/rol; exportaciones restringidas.
10. Guardado transaccional: cambios de estado y eventos asociados se confirman juntos.

## Índices y consultas previstos
Por grupo y operador; código de persona; llamadas por estado/prioridad/llegada; agenda por vencimiento y estado; historial por persona; incidentes abiertos; rúbrica/version. Las fechas almacenadas con zona clara y formato no ambiguo.

## Pendientes
Catálogo exhaustivo de campos de información sociosanitaria, diccionario de clasificaciones, reglas de retención y autenticación, estrategia técnica de partición/aislamiento y esquema físico tras validar flujos.
