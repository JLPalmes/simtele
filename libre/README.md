# Práctica Libre · Serie 2 · PL-16

El archivo de distribución es `dist/libre/SIMTELE-Practica-Libre-2-PL-16.html`. Se abre directamente en un navegador de escritorio. No precisa Node, servidor, Ollama ni conexión. Para generar el archivo desde el repositorio, ejecutar `node libre/generar.cjs`. Los módulos utilizados por Aula se integran en el HTML durante la generación. No distribuir los archivos fuente por separado como si fueran la aplicación.

## Autoevaluación formativa de PL-16

La revisión muestra riesgos críticos, aciertos, aspectos pendientes, rectificaciones y hasta tres propuestas para el próximo intento. El desplegable final conserva el detalle por áreas e intervenciones. Cada propuesta remite al identificador de su intervención. No hay calificación automática. Las reglas reconocen expresiones concretas y pueden pasar por alto formulaciones distintas.

Es posible recuperar copias de la Beta 1, PL-15 y PL-16. Los resultados archivados conservan sus recuentos. Al abrirlos se indica si el análisis aplica criterios posteriores. El historial evita comparar cifras de dos versiones de criterios diferentes.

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

| Función anterior | Tratamiento en la beta |
|---|---|
| Perfiles y guardado | Perfiles locales independientes por alias. Intentos separados por caso y modalidad. |
| Expedientes y contactos | Se utilizan la edición y el registro de actuaciones de la consola 2. |
| Agendas recurrentes y seguimientos | Se utilizan la programación, los intentos y las recurrencias de la consola 2. |
| Rúbricas y revisiones | Autoevaluación formativa con evidencia por intervención. Las rúbricas docentes siguen en Aula. |
| Exportación y recuperación | La copia de perfil incluye historial e intentos. El registro del turno es únicamente para consulta. |
| Copias antiguas | No se convierten. Abrirlas en Práctica Libre 1.2.x. El ensayo del hito 13 tampoco constituye una copia de perfil. |

No hay supervisión, envíos al docente, voz en directo ni IA en esta edición. La conversación es por guion. Los recuentos se interpretan con las evidencias. Menos observaciones también puede significar que se han trabajado menos intervenciones. El turno variable puede producir situaciones diferentes en dos intentos.

## Comprobaciones de desarrollo

Ejecutar `npm test`, generar el HTML y ejecutar `node libre/comprobar.cjs chrome` y `node libre/comprobar.cjs msedge`. Se requieren Playwright y los navegadores instalados para esas comprobaciones. Se usa una carpeta temporal creada para cada ejecución, con la red desactivada en el contexto de prueba. Las 152 aperturas por navegador comprueban el inicio de los casos, sin completar todos sus itinerarios. La prueba de equidad se ejecuta con node libre/equidad.cjs chrome y node libre/equidad.cjs msedge. Para comprobar las conversaciones ejecuta también `node libre/dialogos.cjs chrome` y `node libre/dialogos.cjs msedge`. Las pruebas de interacción cubren el turno A, la agenda de aniversario y la caída en el baño.
