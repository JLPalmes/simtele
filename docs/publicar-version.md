# Publicar una versión de SIMTELE Aula

El flujo **Publicar SIMTELE Aula** lee la versión de `package.json` y comprueba que coincide con `package-lock.json`. Compila los instaladores Docente y Alumno desde el mismo commit, ejecuta las pruebas y verifica su instalación en Windows Server 2022 y Windows 11 antes de publicar. En macOS, `npm run build:macos` genera los DMG para Apple Silicon, verifica su integridad y comprueba la firma local, la versión y la arquitectura de las dos aplicaciones. La firma local no incluye notarización por Apple.

Para probar cinco alumnos en Chrome con un Docente de macOS ya montado, ejecuta `SIMTELE_TEST_EXE="/Volumes/SIMTELE 2 Docente/SIMTELE 2 Docente.app/Contents/MacOS/SIMTELE 2 Docente" node scripts/probar-serie2.cjs`. La prueba usa una carpeta temporal y requiere una red local privada.

## Publicación mediante etiqueta

1. Actualiza la versión de `package.json` y `package-lock.json`, por ejemplo con `npm version 2.0.1 --no-git-tag-version`.
2. Actualiza las referencias de versión y los enlaces del README. Revisa y prueba los cambios.
3. Guarda los cambios en un commit y publica `main`.
4. Crea y publica la etiqueta de esa versión en el commit que deseas distribuir:

   ```sh
   git tag v2.0.1
   git push origin v2.0.1
   ```

La etiqueta debe coincidir exactamente con `v` seguido de la versión del proyecto. GitHub Actions publica la release como versión más reciente, con los cuatro instaladores, `LICENSE` y `SHA256SUMS.txt`. Después descarga los instaladores desde sus enlaces públicos y comprueba sus sumas SHA-256.

## Ejecución manual

En GitHub, abre **Actions → Publicar SIMTELE Aula → Run workflow** y selecciona la rama o etiqueta deseada.

- Activa **solo_validar** para compilar y probar sin publicar. Los instaladores quedan como artefacto de la ejecución.
- Desactívalo para publicar la versión del commit seleccionado. No se sobrescriben releases existentes.

Si falla una prueba, no se publica la release. Si falla la carga de archivos, puede quedar un borrador: revisa la ejecución y el borrador antes de volver a intentarlo. Si falla la verificación posterior a publicar, comprueba los enlaces y las sumas manualmente; una release ya publicada no debe recrearse ni sustituirse automáticamente.

La práctica libre autónoma mantiene su flujo y su versión independientes.
