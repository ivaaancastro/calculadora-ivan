# Plan — fix/graficas-tactiles

1. **Dominios con holgura:** función pequeña y testeada (`chartDomain`) usada por pistas del detalle, Evolución y Salud.
2. **Táctil:** `touch-pan-y` en Evolución y comprobar las pistas; márgenes superiores.
3. **Pruebas:** unitarias del dominio y E2E de DOM (`touch-action`, holgura).
4. **Verificación visual:** `npm run verify`; Simulador con datos simulados (arrastre) y capturas a 390 y 1440 px en claro y oscuro.
5. **Barra superior:** intentar reproducir el primer arranque en el Simulador; documentar el resultado en `tasks.md`.
6. **Registro:** CHANGELOG, MEMORY; PR a `develop`; CI y merge (autorizado si el CI está en verde).

Riesgo: `touch-pan-y` en iOS puede dejar al navegador capturar el gesto si empieza diagonal; se comprueba en el Simulador.
