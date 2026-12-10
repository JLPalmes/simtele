# SIMTELE — Plan de pruebas y criterios de aceptación 0.4

**Estado:** criterios para revisión del diseño y futura implementación, no pruebas ejecutadas.

## Casos funcionales mínimos
| Caso | Preparación | Resultado esperado |
|---|---|---|
| T01 | Alarma con ID válido | Se abre ficha correcta y se documenta |
| T02 | Llamada sin identificación | Puede operar sin atribución incorrecta |
| T03 | Dos llamadas concurrentes | Aceptación única y prioridades visibles |
| T04 | Llamada saliente atendida | Resultado y conversación registrados |
| T05 | Sin respuesta | Intento guardado; agenda no completada falsamente |
| T06 | Agenda semanal con reloj avanzado | Ocurrencias independientes, sin duplicados |
| T07 | Agenda vencida | Sigue visible hasta resolución |
| T08 | Aplazar una sola ocurrencia | No cambia toda la serie |
| T09 | Solicitud de familiar no disponible | Se registra y permite alternativa |
| T10 | Emergencia con llamada concluida | Incidencia sigue abierta mientras proceda |
| T11 | Pérdida de conectividad | Recupera datos confirmados sin duplicar eventos |
| T12 | Dos alumnos mismo escenario | Entornos aislados |
| T13 | Profesor cambia rúbrica | Evaluaciones previas conservan versión |
| T14 | Falta campo documental en urgencia | No impide movilización inmediata |
| T15 | Cambio expediente permitido | Audit trail completo |
| T16 | Cambio expediente prohibido | Operación rechazada sin alterar datos |
| T17 | Pareja por audio | Ambos se oyen con dispositivos permitidos |
| T18 | Fallo de micrófono | Señalización clara y ruta de recuperación |
| T19 | Modo individual offline | Funciones sin Internet |
| T20 | Backup/restauración | Datos y relaciones recuperados |

## Puertas de aceptación
1. Revisión docente de los flujos E01, S01, A01 e I01.
2. Validación de campos y permisos por pantalla.
3. Prueba de laboratorio con dos puestos y dispositivos diversos.
4. Validación de concurrencia, tiempo simulado y recuperación.
5. Carga inicial mínima: 100 expedientes y 100 escenarios de diez categorías, con comprobación de coherencia.
6. Evaluación configurable y trazabilidad reproducible.
7. Seguridad: sin llamadas ni recursos externos reales.
8. Documentación e instalador de usuario final sin pasos de consola.

## No implementado
No se han ejecutado pruebas ni existe código de aplicación en este hito.
