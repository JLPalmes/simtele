# SIMTELE Aula · Primer circuito de examen

Responsable funcional: Juan Luis Palmés Martín.

El puesto docente asigna uno de 32 ejercicios: 12 de agenda, 8 de llamada saliente, 6 alarmas entrantes y 6 prácticas de expediente y revisa el resultado y la actuación documentada. Cada puesto de alumno muestra únicamente sus propias asignaciones. Cada caso admite una entrega. Los ejercicios de llamada admiten tantos intentos como pasos tenga su guion. En alarmas se documentan clasificación, prioridad y actuación. En expediente se documentan decisión, procedencia y justificación. Cada intento registra en el servidor su respuesta y fecha. El alumno recibe la respuesta de cada intento al iniciarlo. Los formularios desactualizados se rechazan para evitar consumir intentos por duplicado. El resultado esperado se muestra en el puesto docente al consultar la entrega.

El servidor verifica el rol y la propiedad de las asignaciones. Las cuentas se provisionan en un archivo local con alias, rol, salt aleatorio de 16 bytes en hexadecimal y derivado scrypt de 64 bytes en hexadecimal. Las sesiones se mantienen en memoria y las asignaciones y entregas se guardan en disco mediante sustitución atómica, en una sola instancia del servidor. El servidor escucha en la interfaz local. Para clientes de aula se requiere un frontal HTTPS autorizado, cookies Secure, revisión de controles de acceso y una prueba de red entre equipos. No se han incorporado credenciales al repositorio.

## Prueba de desarrollo

`node --test aula/server.test.cjs` ejecuta la prueba HTTP con un docente y dos alumnos ficticios, permisos por rol, intento de entrega de otro alumno, secuencia de reintentos, entrega única, persistencia y cierre de sesión. El piloto aún no integra la consola completa, el resto de escenarios entrantes, el audio por parejas ni un instalador.

## Cierre del piloto

El panel docente distingue los ejercicios sin entregar, las entregas por revisar y las revisadas. El docente asignador guarda un comentario por entrega. El comentario se muestra al alumno titular y queda asociado a la fecha de revisión. La prueba HTTP verifica permisos, conteos, persistencia y que otro alumno no recibe ese comentario. Se repitieron también las regresiones de sesiones e impresión del prototipo local 0.14.

El piloto de desarrollo está cerrado. Para el piloto presencial hacen falta un equipo servidor autorizado, HTTPS de confianza en los puestos y una prueba real con dos equipos de la red del centro. Siguen fuera de este piloto la integración completa de la consola y el audio por parejas.
