# SIMTELE 0.13.0 · Sesiones locales

Responsable funcional: Juan Luis Palmés Martín.

El botón «Sesión» muestra el alias activo y permite crear o abrir otro. Cada alias guarda por separado su reloj, actividades, revisiones y rúbrica. Al cambiar de sesión se guarda primero la actual, incluida una llamada en curso. El historial de versiones anteriores se recupera como «Alumno 07» si el navegador comparte el almacenamiento. La importación explícita de una copia JSON se aplica a la sesión que se indica en el diálogo.

Las sesiones se almacenan en el navegador y están pensadas para uso secuencial en una pestaña. Cualquier persona que utilice ese navegador puede abrir otro alias. La coordinación entre puestos, la autenticación y el modo de examen siguen pendientes.

La prueba `pruebas/sesiones.cjs` con Node.js y jsdom 30 cubre la migración, la creación de alias, nombres duplicados, conservación de una llamada activa al cambiar y recuperación al volver a abrir la aplicación. Se repitió la regresión del progreso de evaluación.
