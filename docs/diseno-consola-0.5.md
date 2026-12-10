# SIMTELE — Diseño detallado de la consola 0.5

**Fecha:** 2026-12-10  
**Estado:** propuesta para validación funcional; sin programación.  
**Responsable funcional:** Juan Luis Palmés Martín.

## Naturaleza de la referencia
Se han revisado ocho capturas aportadas por el responsable funcional, aparentemente de un entorno Tunstall/AgendaNet anterior a PNC 8.3. **No se ha acreditado la versión exacta**, ni que la UI actual sea idéntica. Las capturas son referencia privada de estudio; no se reproducen aquí ni se suben al repositorio, porque podrían incluir datos personales o elementos propietarios. Los textos y datos usados para diseño serán sintéticos.

### Observaciones directamente visibles
- Barra superior, menús y barra lateral de utilidades; varias ventanas de trabajo solapables.
- Vista de agendas activas como **tabla**, con columnas observables: tipo de agenda, activación, retraso, expediente, prioridad, tipología, descripción, esquema y autoridad.
- Detalle de una agenda con identificador de unidad, estado, nombre/apellidos, motivo, fecha de nacimiento, descripción de tarea, modo de programación puntual/según patrón/periódica, tipología, prioridad, activación y retraso.
- Acciones de agenda: volver, realizar llamada, retrasar agenda, cancelar agenda; un diálogo de llamada saliente incluye ID de unidad, autoridad, teléfono, número de línea y protocolo.
- Ficha residente/vivienda con pestañas: resumen, residente, vivienda, grupo de contacto, notas, equipo, histórico de llamadas, auditoría.
- En la ficha se ven clave/detalle para información como salud, avisos, estado de usuario y ayuda domiciliaria; debajo, tabla de contactos/recursos con nombres, teléfonos, direcciones y otras columnas.
- Diálogo de cierre de llamada con motivo y acciones añadidas a una lista; diálogo de salida con categorías/códigos de motivos. Se observan opciones de notas, estación y mantener detalles abiertos; **no está verificado el comportamiento** de estas opciones.
- Ventana de notas e histórico de notas con campos tema, autor y escritura/edición, y texto libre.

### Inferencias que requieren comprobación
La distinción entre 'motivo', 'acciones' y 'resultado' será **una decisión propia del simulador**: la captura demuestra motivo y lista de acciones, pero no confirma dónde ni cómo registra PNC un resultado final. Tampoco se pueden inferir todas las reglas de autoridad, los códigos ni los permisos solo por sus rótulos.

## Principios de interacción
1. Interfaz de escritorio densa y profesional, con tabla de agendas como vista principal; calendario secundario.
2. **Ventanas internas o paneles acoplables**, evitando ventanas emergentes que oculten la alerta o el dato crítico. La llamada activa permanece identificada permanentemente.
3. Zona de trabajo principal + bandeja de comunicaciones persistente + ficha de persona e historial contextual consultables.
4. Escala de tipografía configurable, contraste alto, foco por teclado y controles etiquetados con texto, no solo iconos/color.
5. Datos ficticios, clasificación configurable y trazabilidad de operaciones.
6. Las interacciones urgentes no esperan a completar todos los campos del formulario.

## UI-01 — Ficha operativa de persona usuaria
### Composición
- Cabecera fija: código ficticio de unidad, nombre, estado del servicio, alarma activa, antigüedad de llamada, controles de comunicación.
- Pestañas: Resumen / Residente / Vivienda / Grupo de contacto / Notas / Equipo / Histórico de llamadas / Auditoría, en ese orden conceptual. En SIMTELE podrán añadirse Agendas e Incidencias, distinguiendo adaptación propia.
- Zona superior: tabla de persona(s) residente(s), riesgo/alerta, edad, notas; zona de clave/detalle con Salud, Avisos, Estado usuario, Ayuda domiciliaria y Observaciones.
- Zona inferior: equipo de vivienda, contactos y recursos en tabla priorizable, con relación, teléfono simulado, dirección ficticia, disponibilidad y restricciones. Identificar con claridad contacto familiar frente a recurso profesional.
### Operaciones
Seleccionar un residente actualiza detalles y contactos sin cerrar la llamada. Buscar/contactar un recurso desde la ficha crea un intento vinculado a la intervención. Las notas guardan autor, fechas y modificaciones. El operador puede cambiar solo campos autorizados por perfil; cambios administrativos especiales exigen supervisor.
### Estados
Sin llamada, llamada activa, incidencia en seguimiento, expediente no identificado y datos incompletos. No mostrar datos sensibles fuera del contexto del ejercicio y permisos.

## UI-02 — Agenda operativa
### Vista de lista
Columnas: Tipo de agenda | Activación | Retraso | Expediente | Prioridad | Tipología | Descripción | Esquema | Autoridad. Añadir, como extensión de SIMTELE, Estado e Intentos; permitir ocultar/reordenar columnas, guardar filtros y ordenar. Separar visualmente activas, retrasadas, vencidas, completadas y canceladas. Color solo como redundancia de etiquetas.
### Vista de detalle
Cabecera: unidad y persona, estado, motivo, fecha/hora de activación, prioridad, tipo y descripción/instrucciones. Programación: puntual / según patrón / periódica, con ventanas horarias, calendario simulado y reglas de repetición propias. Botonera: Realizar llamada, Retrasar, Cancelar, Volver, Ver historial.
### Ciclo
Una agenda recurrente define una serie; cada vencimiento produce ocurrencia propia. Un intento de llamada tiene resultado propio y no completa por sí solo la ocurrencia. Retrasar solicita motivo y nuevo vencimiento; permite actuar sobre esta ocurrencia o sobre la serie con confirmación. Cancelar requiere justificación/permisos. El reloj docente no duplica ocurrencias.
### Llamada saliente
Formulario: código de unidad, autoridad/autorizador simulado, teléfono ficticio, línea virtual, protocolo/motivo y botón Marcar. Si la simulación es por parejas, la persona usuaria recibe la llamada en su interfaz. Si es individual sin IA, el resultado se obtiene del guion predefinido, no de llamadas reales.

## UI-03 — Registro y cierre de llamada
### Diálogo
Cabecera: unidad, operador, duración y estado. Campo obligatorio **Motivo de llamada** (catálogo versionado), bloque **Acciones de llamada** (catálogo codificado multiselección con botón Añadir/Quitar), bloque **Resultado** (catálogo propio de SIMTELE a validar), observaciones, recursos movilizados, agendas/seguimientos propuestos.
### Separación de operaciones
- **Finalizar comunicación:** detiene el audio, no cierra automáticamente incidencia ni agenda.
- **Guardar registro:** crea/actualiza el borrador de cierre auditable.
- **Cerrar llamada:** confirma codificación y registro. Puede quedar incidencia abierta.
- **Resolver/cerrar incidencia:** operación aparte con validación de recursos/seguimiento.
Permitir la excepción de cierre administrativo incompleto con motivo, pero conservar evidencia de omisión evaluable; registrar cambios posteriores como rectificaciones.
### Catálogos
Motivos, acciones y resultados almacenados separadamente, con código, etiqueta, ámbito, versión, vigencia y criterios de obligatoriedad. Los códigos de las capturas **no se transcriben como catálogo normativo** ni se presume su semántica. Los protocolos del centro se podrán importar/configurar después de validación.
### Errores
Cierre sin motivo, intento de acción incompatible, llamada interrumpida, pérdida de audio, intervención abierta, cambio de motivo después de cierre. Cada situación recibe una advertencia específica y puede tener consecuencias en la rúbrica.

## Navegación entre las tres pantallas
Desde cola de llamada → ficha (UI-01) → intervención → cierre (UI-03). Desde tabla de agendas (UI-02) → detalle → llamada saliente → ficha (UI-01) → cierre (UI-03) → resultado de ocurrencia (UI-02). Si llamada genera incidencia, esta permanece abierta después de salir de UI-03. Las notas y recursos se consultan sin abandonar el contexto de la llamada.

## Requisitos para prototipo navegable de validación (sin backend)
- Datos exclusivamente ficticios para 3–5 personas y 8–12 agendas de muestra, sin constituir la biblioteca final de 100+100.
- Tabs, filtros, selección de agenda, apertura de ficha, controles de llamada simulada, diálogo de clasificación y navegación de regreso **funcionales en el prototipo**, sin audio ni persistencia real.
- Demostrar un circuito entrante y uno saliente completos en interfaz.
- Simular caso de agenda atrasada y de cierre con incidencia pendiente.
- No usar ni incrustar las capturas originales.
- Probar legibilidad a 1366×768 y 1920×1080; controles activables con teclado.

## Puntos de validación con el profesor
- Composición de la ficha con contactos siempre visibles.
- Denominación exacta de campos, acciones y resultados frente a prácticas docentes.
- Tratamiento de autoridad/autorizador y su interpretación.
- Modo de lista de agendas y retrasos.
- Necesidad de ventanas flotantes frente a paneles acoplables.
- Parámetros de cierre obligatorio y excepciones.
- Comparación con PNC 8.3 cuando haya capturas verificadas.

Este documento es especificación de diseño y no acredita que el prototipo exista ni que PNC 8.3 se comporte exactamente de esta manera.
