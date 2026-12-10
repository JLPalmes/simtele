# SIMTELE 0.8.0 · Eventos de alarmas entrantes

Responsable funcional: Juan Luis Palmés Martín.

- **Duplicadas.** Durante la atención se puede vincular el aviso a una alarma anterior ya atendida y documentar la coincidencia. Se conservan ambos registros y, si sigue abierta, se reutiliza la incidencia original. El vínculo depende de la valoración del operador.
- **Cortes.** Se anota lo observado, se libera la línea unitaria y se conserva la incidencia abierta. El resultado «Comunicación interrumpida» queda preseleccionado para el cierre documental.
- **Transferencia y escalado.** Se registra el destino ficticio, la información mínima y el acuse en un paso separado. La transferencia con acuse libera la línea local. El escalado confirmado no termina la comunicación. Si la comunicación termina antes del acuse de transferencia, queda registrada la cancelación. Las incidencias quedan disponibles para seguimiento.

Todos los destinos son ficticios. El prototipo se ejecuta en una pestaña, sin audio, telefonía efectiva ni transferencia entre puestos. La copia local usa una nueva clave y puede recuperar sesiones anteriores.

## Pruebas

Con Node.js y jsdom 30 disponibles, ejecutar desde la raíz `node pruebas/eventos-alarmas.cjs`. Incluye duplicadas, corte antes del acuse, seguimiento después del final de la comunicación, recuperación y transferencia confirmada. Se repitieron también las regresiones de las versiones 0.6 y 0.7.
