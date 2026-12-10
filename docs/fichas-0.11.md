# SIMTELE 0.11.0 · Prácticas de expediente

Responsable funcional: Juan Luis Palmés Martín.

Las seis prácticas del banco plantean un caso ficticio de domicilio, alta o baja de contacto, rectificación del riesgo, horario de contacto o solicitud de titularidad. En cada ejercicio se elige un expediente y se registra una decisión con procedencia y justificación. Cuando se propone un cambio, el registro captura el valor de partida y la propuesta. Cada práctica trabaja sobre una propuesta aislada: los expedientes del catálogo y sus contactos conservan sus datos.

Una solicitud de titularidad sin autorización acreditada admite rechazo o derivación a supervisión. El alta de contacto exige una extensión simbólica. «Revisar prácticas» permite consultar las actuaciones guardadas, con alumno de demostración y fecha simulada. Esta versión guarda evidencias para revisión y no asigna una nota.

Prueba reproducible con Node.js y jsdom 30 mediante `node pruebas/fichas.cjs`. Cubre los seis casos, las validaciones, la conservación de los expedientes y la recuperación del historial. Se repitió también la regresión de llamadas salientes y reintentos sobre la nueva versión.
