# Práctica Libre · 2.0.0 estable · Reloj de simulación

El archivo de distribución es `dist/libre/SIMTELE-Practica-Libre-2.0.0.html`. Se abre directamente en un navegador de escritorio. No precisa Node, servidor, Ollama ni conexión. Para generar el archivo desde el repositorio, ejecutar `node libre/generar.cjs`. Los módulos utilizados por Aula se integran en el HTML durante la generación. No distribuir los archivos fuente por separado como si fueran la aplicación.

## Saltar al siguiente hito

El botón junto al reloj avanza hasta el primer evento programado o vencimiento de agenda. Los eventos simultáneos se procesan juntos. Cada pulsación respeta las alarmas intermedias, mantiene el ritmo elegido y registra el tiempo adelantado. Si no queda nada programado, se muestra un aviso y el reloj sigue a su ritmo habitual. El avance breve sigue disponible en Sesión. Se admiten copias de RC3.

## Acceso y desplazamientos

En SIM-1001 la hija puede confirmar verbalmente que dispone de llaves propias. Es un dato del guion, independiente de la custodia del servicio. Preguntar por las llaves no activa un viaje. Al solicitar que vaya a abrir, se registra un único desplazamiento de 40 minutos simulados. La UM puede confirmar la salida antes de tener acceso y esperar en el portal. Se admiten copias de RC1 y RC2. Cuando un contacto carece de llaves confirmadas, su viaje termina en el portal. Para conseguir la entrada hay que gestionar el acceso por separado. Los horarios de disponibilidad del contacto se comprueban al marcar.

Para comparar los dos HTML sin conexión, ejecutar `node libre/recursos.cjs chrome` y `node libre/recursos.cjs msedge`. Se necesitan RC1 y 2.0.0 en dist/libre.

La prueba `node libre/coordinar.cjs chrome` o `node libre/coordinar.cjs msedge` recorre los 76 ejercicios. En cada uno parte de la primera comunicación y ensaya por separado los contactos y las finalidades permitidas, los cinco recursos, las consultas, las órdenes negativas y la entrada de UM tras la apertura por Bomberos. Cada alternativa recupera el estado inicial. Es una comprobación funcional de los canales de simulación. El ejercicio y los protocolos determinan qué actuación corresponde en la práctica.

## Seguimiento y reflexión

En Inicio se puede abrir la guía, filtrar por dificultad orientativa, competencia y estado, y consultar Mi progreso. Un ejercicio con un intento abierto figura en curso aunque ya tenga resultados anteriores. El total de realizados cuenta ejercicios distintos con al menos un resultado guardado.

Cada competencia toma hasta tres intentos recientes con evidencias desde RC1. Con menos de dos indica «Sin datos suficientes». Dos o más revisiones indican refuerzo. Si todas las evidencias son aciertos se muestra «Consolidada». En los demás casos se indica «En progreso». Un intento aporta como máximo una evidencia por competencia. Una incidencia pendiente prevalece sobre una rectificación y esta sobre un acierto. Los indicadores describen conductas observables. Por ejemplo, registro comprueba que existe una síntesis, sin juzgar su calidad. El historial conserva el detalle y las rectificaciones. Las sugerencias proponen ejercicios concretos por competencia.

Tras Autoevaluación puedes escribir cuatro reflexiones opcionales (hasta 1200 caracteres cada una). Pulsa **Ver análisis** para consultarlas junto con las evidencias. No afectan al balance. Los resultados antiguos conservan sus recuentos y no aportan indicadores retrospectivos.

Se recomienda exportar con el primer intento, tras cinco intentos modificados o cuando haya cambios y haya pasado una semana desde la última solicitud. La fecha indica cuándo se solicitó la descarga. Comprueba el JSON antes de cambiar de equipo. Esta edición se orienta a ordenadores. Para el puesto completo se recomiendan al menos 1120 píxeles de ancho.

## Autoevaluación formativa

La revisión muestra riesgos críticos, aciertos, aspectos pendientes, rectificaciones y hasta tres propuestas para el próximo intento. El desplegable final conserva el detalle por áreas e intervenciones. Cada propuesta remite al identificador de su intervención. No hay calificación automática. Las reglas reconocen expresiones concretas y pueden pasar por alto formulaciones distintas.

Es posible recuperar copias de la Beta 1, PL-15, PL-16 y RC1 a RC4. Los resultados archivados conservan sus recuentos. Al abrirlos se indica si el análisis aplica criterios posteriores. El historial evita comparar cifras de dos versiones de criterios diferentes.

## Conversación local

Los intentos nuevos de un mismo ejercicio rotan entre seis estilos. El estilo y la reacción ante la presión quedan en el intento. Los turnos con caídas, la caída en el baño y el aniversario permiten ensayar repreguntas. También hay variantes para escucha, presión y disculpas en llamadas compatibles. Los casos con silencio, terceros o necesidades especiales conservan sus propias reglas.

La conversación se basa en frases y reglas locales. Una promesa o un aviso comunicado no demuestran la llegada de un recurso. La aplicación admite copias de perfil de la Beta 1, pero la Beta 1 no reconoce las exportaciones nuevas. Conserva una copia original antes de cambiar de archivo.

## Guía para las pruebas

1. Crea un perfil con un alias ficticio. En un equipo compartido los alias separan el progreso, pero no restringen quién puede abrirlo.
2. Elige un turno, una alarma o una agenda. Busca por código o tema. Cada vez que pulses **Empezar un intento** se creará una práctica nueva.
3. Para interrumpir, termina de guardar cualquier formulario y pulsa **Inicio**. Usa **Continuar** para recuperar el intento. El reloj se guarda periódicamente. Si cierras de golpe pueden perderse los últimos segundos o un texto sin confirmar.
4. Abre **Revisar turno** y **Autoevaluación**. Contrasta los riesgos, las decisiones y las evidencias del diálogo. Puedes volver, corregir y revisar de nuevo. **Guardar en historial** cierra el intento y conserva el resultado. Repite el mismo ejercicio en la misma modalidad para comparar los dos últimos intentos.
5. Pulsa **Exportar perfil** y conserva el JSON. **Restaurar copia** comprueba el formato, la huella y la estructura básica y pide un alias nuevo. Conserva los archivos originales. Las copias y registros contienen los textos escritos durante los ejercicios. Usa exclusivamente datos ficticios.

El guardado automático depende del navegador y su espacio disponible. Mantén una sola pestaña por perfil. Exporta antes de cambiar de nombre o ubicación el HTML, actualizar de versión, cambiar de equipo, usar navegación privada o borrar datos del navegador. Si dos pestañas cambian el mismo perfil, la copia en disco se conserva y se avisa a la segunda. Si aparece «Sin guardado», exporta antes de cerrar. La huella comprueba la integridad accidental, no autentica al autor de una copia. Restaura únicamente archivos propios o de confianza.

## Continuidad con la serie 1

| Función anterior | Tratamiento en la versión estable |
|---|---|
| Perfiles y guardado | Perfiles locales independientes por alias. Intentos separados por caso y modalidad. |
| Expedientes y contactos | Se utilizan la edición y el registro de actuaciones de la consola 2. |
| Agendas recurrentes y seguimientos | Se utilizan la programación, los intentos y las recurrencias de la consola 2. |
| Rúbricas y revisiones | Autoevaluación formativa con evidencia por intervención. Las rúbricas docentes siguen en Aula. |
| Exportación y recuperación | La copia de perfil incluye historial e intentos. El registro del turno es únicamente para consulta. |
| Copias antiguas | No se convierten. Abrirlas en Práctica Libre 1.2.x. El ensayo del hito 13 tampoco constituye una copia de perfil. |

No hay supervisión, envíos al docente, voz en directo ni IA en esta edición. La conversación es por guion. Los recuentos se interpretan con las evidencias. Menos observaciones también puede significar que se han trabajado menos intervenciones. El turno variable puede producir situaciones diferentes en dos intentos.

## Comprobaciones de desarrollo

Ejecutar `npm test`, generar el HTML y ejecutar `node libre/comprobar.cjs chrome` y `node libre/comprobar.cjs msedge`. Se requieren Playwright y los navegadores instalados para esas comprobaciones. Se usa una carpeta temporal creada para cada ejecución, con la red desactivada en el contexto de prueba. Las 152 aperturas por navegador comprueban el inicio de los casos, sin completar todos sus itinerarios. La prueba de equidad se ejecuta con node libre/equidad.cjs chrome y node libre/equidad.cjs msedge. Para comprobar las conversaciones ejecuta también `node libre/dialogos.cjs chrome` y `node libre/dialogos.cjs msedge`. Las pruebas anteriores cubren el turno A, la agenda de aniversario y la caída en el baño.

Ejecutar `node libre/auditoria.cjs chrome` para recorrer el catálogo, comparar cinco pautas de actuación, comprobar copias y probar la interfaz. Se pueden seleccionar bloques con los argumentos recorridos, equidad, copias e interfaz. El bloque copias requiere los HTML históricos de Beta 1, PL-15, PL-16, RC1, RC2, RC3 y RC4 en dist/libre. Solo la versión estable es necesaria para practicar.

La auditoría automatiza una comunicación por ejercicio, cierre, informe, reflexión, análisis y archivo. En turnos con varias incidencias no agota toda la jornada. La comparación usa el turno A con seis estilos, cinco pautas de actuación, dos modalidades y dos condiciones de dolor. Las pruebas detectan regresiones concretas y no sustituyen la revisión pedagógica de diálogos libres.
