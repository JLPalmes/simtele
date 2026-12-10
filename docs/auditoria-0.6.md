# SIMTELE 0.6.0 · Auditoría y verificación

Responsable funcional: Juan Luis Palmés Martín.

## Hallazgos sobre 0.5.2

- La cola seguía el orden del array y no distinguía las alarmas críticas de las altas.
- La recepción exigía un expediente conocido. La ficha y el seguimiento dependían de un identificador de persona.
- Finalizar comunicación exigía clasificar y registrar la llamada en el mismo paso. La primera alarma de demostración no tenía un evento de recepción inicial.
- La aceptación era exclusiva en la pestaña. La persistencia local no coordina operadores ni pestañas.
- Las solicitudes se registraban como resultados puntuales, sin ciclo de estados propio. La validación de la importación solo comprobaba parte de la estructura.
- No hay aplicación de aula, banco de 100 expedientes y 100 escenarios, audio por parejas ni evaluación versionada.

## Alcance implementado

- La cola ordena por prioridad inicial y secuencia de llegada.
- Se puede recibir y atender una alarma sin expediente. Consultar un expediente no cambia la atribución de la alarma.
- La ficha se puede buscar por código, nombre y domicilio sin distinguir tildes.
- Finalizar una comunicación entrante libera la línea. El cierre documental queda pendiente y admite una omisión justificada y auditable.
- Las incidencias permanecen independientes del cierre documental. La solicitud ficticia de recursos está disponible durante la comunicación, incluso antes de la valoración.
- La versión tiene una clave de guardado propia y puede recuperar copias 0.3–0.5.

## Verificación

- En Brave, en una ventana privada, se comprobó la selección «Sin identificar», la atención de la alarma, la ausencia de expediente atribuido y la liberación de la línea con el registro pendiente.
- Regresión reproducible con Node.js y jsdom 30. Desde la raíz del repositorio, ejecutar `node pruebas/alarmas.cjs` en un entorno con jsdom disponible. Cubre prioridad, exclusividad local, expediente, solicitud ficticia sin valoración, incidencias, cierre incompleto, guardado y migración.
- La prueba de migración usa una copia sintética con el esquema de guardado compartido. Quedan por ejecutar una verificación completa con copias originales y la matriz de navegador, tamaños, teclado y dispositivos.

## Pendientes

Completar duplicadas, corte durante la comunicación, transferencia y escalado confirmado. Ampliar expediente, guiones individuales, origen y resultados de llamadas salientes, ciclo de recursos y evaluación; acordar arquitectura de aula, HTTPS y audio antes de implementar operaciones multiusuario. Véanse la especificación, el modelo de datos y el plan de pruebas.
