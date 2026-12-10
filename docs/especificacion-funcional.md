# SIMTELE — Especificación funcional 0.4 (borrador)

Responsable funcional: **Juan Luis Palmés Martín**. Fecha: 2026-12-10. Referencia: **Tunstall PNC 8.3**. Estado: diseño no aprobado para implementación.

## Propósito y límites
Simulación docente del centro de teleasistencia para el módulo profesional 0831. Sin IA en v1; sin conexión con telefonía, terminales ni emergencias reales. Funcionalidad original inspirada en los flujos de PNC, sin afirmar reproducción exacta de pantallas ni protocolos propietarios.

## Actores
- **Operador/alumno**: consulta expedientes asignados, atiende y emite llamadas, actualiza observaciones y datos autorizados, gestiona agendas y registra actuaciones. No altera auditoría, permisos ni catálogos generales.
- **Profesor**: administra cursos, grupos, ejercicios, bibliotecas ficticias, eventos, simulación temporal y rúbricas; supervisa y evalúa.
- **Supervisor**: autoriza escalados y cambios restringidos; lo puede asumir el profesor.
- **Usuario simulado**: segundo alumno con instrucciones privadas del caso y audio por parejas.

## Modos
Libre, práctica con ayudas y evaluación con trazabilidad y rúbricas configurables. Misma consola operativa. Aislamiento de ejecuciones por alumno/grupo; cada ejercicio se inicia desde plantilla inmutable.

## Flujos operativos
### E01: recepción
Alarma en cola → identificación disponible → aceptación atómica de llamada → expediente → valoración/clasificación → protocolo/actuaciones → finalización de audio → resolución, seguimiento o cierre documental. Registrar automática y separadamente llegada, atención, fin de comunicación y cierre de incidencia. Admitir desconocido, silencio, corte, duplicada, concurrencia, transferencia y escalado. Una emergencia nunca debe quedar bloqueada por un campo administrativo incompleto.
### S01: emisión
Iniciar desde agenda/expediente/incidencia/orden docente → comprobar destinatario y motivo → intento → resultado (contactado, no responde, comunica, tercero, rechazo, fallo técnico) → registro → seguimiento/reintento o cierre. Un intento no equivale a agenda completada.
### A01: agendas
Definición de periodicidad separada de instancias de ejecución; agenda puntual, diaria, semanal, mensual o personalizada. Estados: programada, pendiente, en curso, realizada, aplazada, vencida, cancelada; los intentos fallidos se anotan como intentos, no como resolución. Editar solo ocurrencia o serie con confirmación; no duplicar ocurrencias ante saltos del reloj simulado; mantener pendientes vencidas. Una llamada puede generar incidencia y agenda relacionada sin confundir sus ciclos.
### I01: incidencias/recursos
Detección → clasificación y valoración → contacto o escalado → solicitud simulada de recurso → acuse/respuesta → seguimiento → resolución y cierre, con tareas que pueden persistir después de la llamada. Estados de recurso separados de los de la incidencia.

## Requisitos cuantificados
Al menos **100 expedientes ficticios completos** y **100 escenarios iniciales** ampliables, repartidos entre emergencias sanitarias, sociales, emocionales, alarmas no urgentes, técnicas, agendas, comunicaciones con terceros, comunicación compleja, administración y situaciones combinadas. Los expedientes tendrán continuidad histórica entre actuaciones de una misma simulación.

## Evaluación y auditoría
Rúbricas configurables (criterios, pesos, penalizaciones, errores críticos, niveles), evaluación objetiva de eventos y valoración cualitativa del profesor. Guardar autor, fecha/hora real, tiempo simulado, origen y cambios sin sobrescribir entradas previas. Historial de cambios y versiones de protocolo/rúbrica. Evitar confundir cierre de llamada, incidencia, tarea y agenda.

## Permisos
Ajustables por perfil para reproducir las operaciones habituales de un operador según la entidad. Supervisión para cambios administrativos, escalado y excepciones.

## Pendientes para aprobar implementación
D7 modalidad individual fuera del aula; selección definitiva del servidor, motor de audio y soporte HTTPS; validación en red del centro; fotografías/capturas de PNC 8.3 opcionales; licenciamiento; validación de campos y wireframes. Esta versión no autoriza comenzar código.
