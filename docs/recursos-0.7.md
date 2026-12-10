# SIMTELE 0.7.0 · Seguimiento de recursos simulados

Responsable funcional: Juan Luis Palmés Martín.

Las solicitudes quedan visibles en Actuaciones. Su estado se puede actualizar después de finalizar la comunicación. Se registran el estado anterior, el nuevo estado, la respuesta y ambas fechas, real y simulada. Las transiciones disponibles son:

| Estado | Siguientes estados |
|---|---|
| Solicitado · pendiente de respuesta | Confirmado, No disponible |
| Confirmado | Movilizado, No disponible |
| Movilizado | Finalizado |
| No disponible, Finalizado | Estado terminal de la solicitud |

Un recurso no disponible permite iniciar otra solicitud durante una intervención activa. La finalización de un recurso conserva el estado de la incidencia. El registro de solicitudes es local y usa datos ficticios.

La regresión `pruebas/recursos.cjs` usa Node.js y jsdom 30. Comprueba el seguimiento después de recargar una sesión, la justificación requerida, la secuencia completa, los estados terminales, la independencia de la incidencia y el flujo de recepción heredado.
