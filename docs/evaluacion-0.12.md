# SIMTELE 0.12.0 · Evaluación formativa

Responsable funcional: Juan Luis Palmés Martín.

«Evaluación formativa» permite revisar llamadas cerradas con registro estructurado y prácticas de expediente. La rúbrica inicial usa pesos iguales como punto de partida configurable. Los criterios automáticos se limitan a comprobar si se registró la valoración, si el cierre tiene motivo y resultado, si el resultado anotado corresponde al simulado o si constan procedencia y justificación. Cada actuación usa solo los criterios que le son aplicables. La calidad se valora manualmente y queda fuera del cálculo si el docente no la ha valorado. Un peso de cero también excluye el criterio. El resumen presenta puntos de evidencia, sin convertirlos en una calificación oficial ni inferir la calidad clínica o comunicativa.

Al cambiar los pesos se crea una nueva versión de la rúbrica. Cada revisión conserva la rúbrica aplicada, las evidencias, la valoración manual si existe y el comentario docente. Las versiones previas siguen consultables después de recargar. Los datos se guardan en la sesión local.

Se verificaron los pesos y su validación, el cálculo con criterios no aplicables o excluidos, la valoración manual y la recuperación de una revisión anterior tras cambiar la rúbrica. La prueba `pruebas/evaluacion.cjs` usa Node.js y jsdom 30. También se repitieron los recorridos de expediente y llamadas salientes. Quedan pendientes los perfiles y el aislamiento por alumno, el modo de examen y las reglas de calificación que apruebe el responsable funcional.

## Ajuste de navegación en 0.12.1

El resumen cuenta actuaciones únicas. «Sin revisar» agrupa las que carecen de revisión, «Por completar» las guardadas con valoración docente pendiente y «Valoradas» las que cuentan con una revisión completa. El acceso principal retoma primero una revisión iniciada. Al retomarla se conservan el comentario y la rúbrica correspondientes. Al guardar se vuelve al listado y el historial de cada actuación se consulta desde su valoración. La recuperación de las revisiones de la 0.12.0 y el flujo de progreso se comprueban con `node pruebas/progreso-evaluacion.cjs`.
