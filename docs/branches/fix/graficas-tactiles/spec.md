# Gráficas amigables en móvil: deslizar con el dedo y aire arriba

## 1. Identificación
- **ID:** `fix-graficas-tactiles`
- **Autor:** sesión PM
- **Fecha:** 2026-12-02
- **Estado:** aprobada el 2026-12-02

## 2. Objetivo
Que las gráficas se manejen cómodamente con el dedo y se lean sin que la línea toque el borde superior.

## 3. Contexto (probado por el usuario en iPhone 17 Pro, producción del 2026-12-01)
1. **Inicio:** la gráfica de evolución no se puede recorrer deslizando. `EvolutionChart` usa `touch-manipulation`, que deja al navegador desplazar la página: al arrastrar, iOS cancela el gesto y el cursor casi no se mueve.
2. **Líneas pegadas arriba:** en las gráficas el máximo de la serie toca el borde superior.
   - Pistas del detalle (`ActivityCharts`): dominio `dataMin…dataMax` en ritmo y potencia, margen superior de 4 px.
   - Evolución: eje automático y margen superior de 8 px.
   - Tendencia de Salud (`HistoryTrendChart`): margen superior de 10 px y dominio fijo.
3. **Barra superior, solo la primera vez tras añadir el icono:** al cerrar y reabrir se arregla. En el Simulador (iOS 27) no se reproduce tras instalar. Posible rareza de iOS en el primer arranque; sin causa confirmada.

## 4. Requisitos
- [ ] **RF-1.** En pantallas táctiles, arrastrar en horizontal sobre la gráfica de evolución mueve el cursor y el día señalado; arrastrar en vertical sigue desplazando la página. Un toque señala el día.
- [ ] **RF-2.** Lo mismo en las pistas del detalle: el arrastre horizontal ya mueve el cursor (B2); se comprueba que no compite con el desplazamiento y se corrige si compite.
- [ ] **RF-3.** Aire superior: ninguna línea o área toca el borde superior. Dominio con ~10 % de holgura por arriba en las pistas del detalle (ritmo, potencia y los demás), en Evolución y en Salud; margen superior ≥ 12 px.
- [ ] **RF-4.** El eje de ritmo mantiene su sentido (más rápido arriba) y los valores de las lecturas no cambian.
- [ ] **RF-5 (barra superior).** Investigar el primer arranque: intentar reproducirlo en el Simulador (instalar y abrir sin reiniciar). Si se encuentra causa, corregirla; si no, dejarlo documentado como comportamiento de iOS, sin cambios.

## 5. Criterios de aceptación
- [ ] En el Simulador de iOS, deslizar el dedo sobre Evolución mueve el cursor y la lectura; deslizar en vertical desplaza la página.
- [ ] A 390 y 1440 px, claro y oscuro, hay holgura visible sobre el máximo en todas las gráficas citadas.
- [ ] Lint, tests, build y CI en verde.

## 6. Diseño técnico
- `EvolutionChart.jsx`: `touch-pan-y` en la figura (en lugar de `touch-manipulation`); dominio del panel de carga con holgura; margen superior mayor.
- `ActivityCharts.jsx`: dominios con holgura relativa por arriba (ritmo, potencia); `SyncedAreaTrack.jsx`: margen superior de 8 px y `touch-pan-y` si hace falta.
- `HistoryTrendChart.jsx`: margen superior y dominio con holgura.
- Sin cambios de datos, colores ni textos.

## 7. Pruebas
- **Unitarias:** función de dominio con holgura (valores, ritmo invertido, serie plana).
- **E2E (DOM):** la figura de Evolución tiene `touch-action: pan-y`; la línea más alta queda a ≥ 8 px del borde superior en las pistas.
- **Revisión visual:** Simulador de iOS (arrastre real) y navegador a 390 y 1440 px.

## 8. Notas
No se prueba el arrastre en iPhone físico desde aquí; la prueba final es del usuario.
