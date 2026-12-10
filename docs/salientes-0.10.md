# SIMTELE 0.10.0 · Llamadas salientes y agendas guiadas

Responsable funcional: Juan Luis Palmés Martín.

El banco permite preparar 8 llamadas salientes directas y crear agendas puntuales para 12 escenarios. El ejercicio permite seleccionar el expediente y, en una agenda, la fecha simulada. Cada guion define un destinatario ficticio y una respuesta por intento. Tras el último paso, se repite esa respuesta en nuevos intentos de la agenda. En la llamada solo aparece la respuesta del intento actual. Las seis prácticas de edición de expedientes siguen pendientes de ejecución desde el banco.

La simulación conserva su propio resultado junto al resultado documentado. En una agenda con guion, solo una comunicación realmente completada en la simulación y registrada como tal permite marcar la agenda como realizada. Los intentos fallidos mantienen la agenda abierta y la rutina de vencimiento vuelve a calcular su estado. Las llamadas directas se registran sin crear una agenda.

La prueba `pruebas/salientes.cjs` usa Node.js y jsdom 30. Comprueba un intento fallido mal registrado, el reintento tras recarga, el resultado documentado y la llamada directa en la que atiende un tercero. También se repitió la regresión del flujo entrante sobre esta versión. Los guiones son locales, en texto y deterministas.
