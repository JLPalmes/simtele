# SIMTELE — Diseño de interfaz y navegación 0.4

**Estado:** propuesta preliminar. Se han recibido ocho capturas de referencia, de versión exacta no confirmada. Véase [diseño detallado de consola 0.5](diseno-consola-0.5.md); este documento mantiene la cobertura global de diez pantallas.

## Patrones comunes
Diseño de escritorio priorizado; alto contraste, texto legible, foco de teclado visible y avisos no dependientes solo del color. Cabecera persistente: sesión, operador, estado disponible/ocupado/postllamada/pausa, reloj real y simulado, conexión y audio. Navegación sin perder contexto de intervención. Modal de confirmación en acciones destructivas; emergencia sin bloqueo por validaciones administrativas.

## P01 — Inicio de sesión y puesto
Campos: usuario, clave, contexto curso/grupo, puesto, dispositivo entrada, dispositivo salida, prueba de audio. Estados: desconectado, iniciando, disponible, error audio. Acciones: iniciar/cerrar sesión, comprobar micrófono, iniciar turno. Al entrar: pendientes del turno.

## P02 — Consola operativa
Cabecera: estado de operador y comunicación. Columna izquierda: cola ordenable por prioridad y llegada, tipo, identificación, espera, origen, estado. Centro: llamada activa, controles atender/finalizar/transferir/contactar, temporizador, resultado provisional. Derecha: resumen de expediente y alertas. Panel inferior: actuaciones y notas cronológicas. No permitir doble aceptación de la misma llamada. Indicadores de otras llamadas pendientes durante atención.

## P03 — Expediente
Búsqueda por código/nombre/domicilio ficticio. Pestañas: identificación, convivencia y necesidades, alertas, contactos priorizados, recursos, historial, agendas, cambios. Campos sensibles visibles según permisos y necesidad de atención. Edición permitida con motivo/fuente y auditoría.

## P04 — Intervención
Cabecera: identificador, llamada vinculada, inicio, clasificación y prioridad, estado. Secciones: valoración, protocolo disponible, línea de tiempo, contactos/recursos, observaciones, seguimiento. Acciones: clasificar, registrar, escalar, movilizar, crear agenda, finalizar llamada, resolver y cerrar incidencia (distintos botones/estados). Exigir datos de cierre solo al finalizar administrativamente.

## P05 — Agendas
Vistas listado hoy, vencidas, futuras, por expediente y calendario opcional. Filtros tipo/prioridad/estado/operador. Editor: motivo, usuario, inicio, zona horaria, ventana permitida, frecuencia, fin de repetición, instrucciones, número de intentos y regla de seguimiento. Vista de ejecución: intento, resultado, nueva tarea o cierre. Editar una ocurrencia o toda la serie diferenciadamente.

## P06 — Recursos
Directorio de familiares y recursos simulados; prioridad, disponibilidad ficticia y restricciones; contacto y solicitud; estados solicitado, confirmado, no disponible, movilizado, finalizado. Historia de comunicaciones y respuesta.

## P07 — Historial e informes
Filtros por usuario, alumno, tipo, intervalo, estado y escenario. Línea temporal de llamadas, agendas, incidencias y cambios. Vista/impresión/exportación PDF con permisos. No borrar auditoría.

## P08 — Consola docente
Grupos y alumnos, biblioteca de escenarios, ejecución individual/parejas, creación de alarmas, eventos y avance del reloj, estado por puesto, interrupción controlada. Información reservada del guion nunca visible al operador salvo regla explícita.

## P09 — Evaluación
Editor de rúbricas (criterio, peso, umbral, error crítico, evidencia, manual/automático); revisión de línea temporal, comentarios, nota, exportación. Conservar versión de la rúbrica usada.

## P10 — Administración
Roles/permisos, protocolos versionados, catálogos de clasificación, importación de expedientes ficticios, backups, configuración de seguridad/despliegue, trazas de operación. Acceso restringido.

## Contratos de navegación
Desde alarma → expediente y P04 sin abandonar la llamada; desde agenda → llamada saliente → registro de intento → volver a agenda; desde incidencia → recursos → retornar a incidencia; desde historial → apertura de registros de solo lectura. Cambios no guardados: aviso claro, guardado de borradores cuando proceda.

## Escalas de pantalla y audio
Objetivo: monitor de sobremesa, con degradación a portátil. Compatibilidad con micrófonos/auriculares TRRS con adaptador cuando sea necesario, USB, USB-C y Bluetooth según SO y navegador. Lista y prueba de entrada/salida cuando API permita selección; si no, informar cómo elegir dispositivo en sistema operativo.

## Validación pendiente
Wireframes de alta fidelidad y contraste con capturas autorizadas de PNC 8.3, sin incorporar imágenes propietarias al código ni al repositorio público.
