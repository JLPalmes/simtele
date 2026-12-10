# SIMTELE 0.9.0 · Expedientes ficticios y banco de escenarios

Responsable funcional: Juan Luis Palmés Martín.

El catálogo contiene 100 expedientes consultables y editables. Conserva los cuatro iniciales y añade 96 combinaciones sintéticas de ocho perfiles de residencia y apoyo. Las nuevas fichas incluyen domicilio ficticio, estado de servicio, riesgo, salud, observaciones, equipo y contactos con extensiones simbólicas. Al restaurar una sesión, se incorporan las fichas que falten conservando las que ya estaban guardadas y sus cambios.

El botón «Banco de escenarios» abre 100 entradas distribuidas en las diez categorías previstas. Cada entrada tiene un identificador, un título, un tipo de ejercicio, una prioridad inicial y un objetivo de categoría. Las 74 entradas de tipo Entrante pueden crear una alarma asociada al identificador del escenario y al expediente que elija el docente. Las 26 entradas de agendas, salientes y expediente son consultables. Quedan pendientes los guiones privados, los resultados y eventos programados específicos por caso y el aislamiento de cada ejecución.

Se comprobó el total de fichas y escenarios, la unicidad de identificadores, el filtro por categoría, el lanzamiento de una alarma crítica y la recuperación de una sesión anterior con cambios en un expediente. Se repitió la regresión de duplicadas, cortes, transferencias y escalados sobre la nueva versión. La prueba automatizada del catálogo se ejecuta con Node.js y jsdom 30 mediante `node pruebas/catalogo.cjs`.
