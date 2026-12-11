# SIMTELE Aula · Primer arranque en Windows 11

Responsable funcional: Juan Luis Palmés Martín.

Esta prueba se realiza únicamente en el PC anfitrión. Para el piloto entre dos equipos, el centro debe proporcionar acceso HTTPS y cuentas provisionales. El lanzador local no abre puertos a la red.

1. Instalar Node.js 22 con el instalador oficial de Windows adecuado para el equipo (x64 o ARM64).
2. Descargar el ZIP del repositorio privado desde GitHub y extraerlo. Mantener junta la carpeta `aula`.
3. Dentro de `aula`, abrir `Abrir-SIMTELE-Aula.cmd` con doble clic. Guardar las tres claves generadas que muestra la ventana la primera vez. Las claves no vuelven a mostrarse.
4. En el navegador del mismo PC, abrir `http://127.0.0.1:8787`. Probar los puestos de docente y alumnado en perfiles de navegador diferentes. Mantener abierta la ventana de SIMTELE durante la prueba.

Las cuentas y entregas se conservan en `%LOCALAPPDATA%\\SIMTELE-Aula` del usuario de Windows que inicia el piloto. La prueba automatizada se ha realizado sobre Node.js. El doble clic y el arranque en Windows 11 quedan pendientes de validación en ese sistema.

## Detección de Node.js

El lanzador comprueba el ejecutable junto al lanzador, en las rutas habituales de instalación de Windows y en el PATH. Si Node.js se instaló en una ubicación personalizada y acabas de instalarlo, vuelve a iniciar sesión en Windows antes de repetir la prueba.

## Prueba equivalente en macOS

Extrae el ZIP y abre `aula/Abrir-SIMTELE-Aula.command` con doble clic. El lanzador busca Node.js también en Homebrew y en la ruta habitual de fnm. Guarda las claves iniciales y abre `http://127.0.0.1:8787`. En macOS los datos quedan en `~/Library/Application Support/SIMTELE-Aula`. Se verificó el arranque del lanzador y una respuesta HTTP en macOS. El doble clic desde Finder y el lanzador de Windows siguen pendientes de comprobación en sus interfaces respectivas.
