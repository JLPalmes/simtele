# SIMTELE — Arquitectura y despliegue 0.4

**Estado:** evaluación técnica previa al desarrollo.

## Requisitos
Una sola base funcional para tres escenarios: (A) servidor autorizado del centro, (B) ordenador del profesor como servidor en LAN, (C) instalación individual sin servidor institucional. Sin consola ni compiladores para alumnado/profesorado.

## Arquitectura candidata
Aplicación web cliente-servidor, servidor local de aplicación, almacenamiento transaccional y comunicación bidireccional de eventos. Las llamadas, incidentes, agendas y evaluación se coordinan en servidor; cliente presenta vistas y solicita transiciones autorizadas.

- Para instalación individual, servidor y base de datos empaquetados con instalador y arranque automático, acceso por navegador o envoltorio.
- Para aula, una instancia central accesible en la LAN con sesiones y permisos por usuario/grupo.
- **No elegir aún** motor de base de datos definitivo: SQLite es candidato para modo individual; en red multiusuario hay que validar concurrencia/cargas y valorar PostgreSQL sin bifurcar lógica.
- Voz por parejas: WebRTC u otra solución equivalente, con señalización y permisos adecuados. Aislamiento por pareja y control de dispositivos, reconexión y latencia.
- **HTTPS o contexto seguro verificado** para micrófono en clientes remotos de aula; localhost puede tratarse como contexto seguro en navegadores, pero no sustituye HTTPS en IP LAN. Certificados y confianza en equipos del centro requieren prueba de TI.
- Funcionamiento offline para práctica individual sin IA, sin servicios externos ni telefonía real.

## Seguridad y operación
Autenticación por perfil, contraseñas cifradas mediante función segura, roles estrictos, sesiones con caducidad, aislamiento de ejecuciones, auditoría de acciones, backups y restauración probada. Cifrado en tránsito para audio y datos en LAN. Limitar exportaciones de informes académicos. No publicar capturas propietarias ni información real de usuarios.

## Matriz de compatibilidad a verificar
Windows/macOS; navegadores del aula; auricular TRRS analógico con adaptadores según puertos, USB, USB-C y Bluetooth, micrófonos integrados. Probar permiso de captura, selección de dispositivos cuando esté soportada, eco y dos puestos simultáneos.

## Riesgos y mitigación
1. No autorización del servidor: arrancar desde equipo docente con autoinstalador.
2. Restricciones de red/puertos: validar conectividad entre dos equipos antes de elegir transporte.
3. HTTPS y certificados: acordar solución de confianza con TI; no desactivar seguridad del navegador.
4. Latencia, ruido y realimentación: pruebas con auriculares y límites de volumen.
5. Pérdida de conexión: servidor conserva cambios confirmados; reconectar a sesión sin duplicar operaciones.
6. Caídas de red mientras varias llamadas concurren: colas transaccionales y reintentos idempotentes.
7. Actualizaciones: migraciones respaldadas y reversión documentada.
8. Escenario local y aula: portabilidad de ejercicios y exportaciones sin mezclar datos de alumnos.

## Puertas de validación técnica
P1: dos equipos del aula acceden por HTTPS y se autentican. P2: micrófono y audio bidireccional. P3: desconexión y recuperación. P4: varios usuarios gestionan alarmas concurrentes sin duplicar toma. P5: instalación individual funciona sin Internet. P6: backup/restauración verificables.

La tecnología concreta, los puertos y los instaladores se decidirán tras comprobar los equipos del centro. No se inicia implementación con este documento.
