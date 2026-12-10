# SIMTELE — Simulador docente de teleasistencia

**Responsable funcional:** Juan Luis Palmés Martín  
**Fase:** especificación y diseño (0.4). **No se ha iniciado la programación.**  
**Referencia funcional y visual:** Tunstall PNC 8.3 (sin código ni recursos propietarios).

SIMTELE es un simulador de un centro de atención de teleasistencia para Formación Profesional. Permitirá practicar recepción y emisión de llamadas, expedientes, agendas, incidencias, protocolos, movilización ficticia de recursos y evaluación configurable.

## Alcance acordado
- Consola de teleoperador, puesto docente y rol de persona usuaria en prácticas por parejas.
- Al menos 100 expedientes ficticios coherentes y 100 escenarios iniciales ampliables.
- Agenda puntual y recurrente con ejecuciones y trazabilidad separadas.
- Prácticas individuales sin IA y por parejas con audio, más modo evaluación.
- Uso en servidor institucional, ordenador del profesor o equipo individual, sujeto a validación técnica.
- Sin telefonía exterior ni avisos reales a servicios de emergencia.
- La inteligencia artificial se reserva para una versión posterior.

## Documentación
- [Especificación funcional](docs/especificacion-funcional.md)
- [Pantallas y navegación](docs/interfaz.md)
- [Modelo de datos](docs/modelo-de-datos.md)
- [Arquitectura y despliegue](docs/arquitectura.md)
- [Protocolos](docs/protocolos.md)
- [Pruebas de aceptación](docs/plan-de-pruebas.md)

## Decisiones pendientes
- D7: confirmar el alcance de la distribución fuera del aula (propuesta: modo autónomo).
- Validar conectividad y permisos del centro, navegadores, micrófonos y auriculares.
- Aportar, si es posible, capturas legítimas de PNC 8.3 para contrastar la apariencia.
- Aprobar licencia: AGPL-3.0 es una **propuesta**, no se ha aplicado.
- Validar el detalle de las pantallas y los campos antes de iniciar la programación.

Los materiales y expedientes utilizarán identidades ficticias. Cualquier documento de terceros se revisará antes de incorporarlo al repositorio.

© Juan Luis Palmés Martín. Licencia pendiente de decisión.
