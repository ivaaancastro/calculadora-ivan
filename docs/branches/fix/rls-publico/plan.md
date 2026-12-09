# Plan · fix/rls-publico

Derivado de `spec.md` y `MEMORY.md`. Una sola sesión; PR pequeño hacia `develop`.

1. **Migración** `migrations/009_drop_public_rls.sql` (RF-1) + fila en `migrations/README.md`.
2. **Test** `src/__tests__/unit/rlsPolicies.test.js` (RF-3): parser de CREATE/DROP POLICY con fixtures; comprobar que falla con la política mala.
3. **Script manual** `scripts/check-rls.mjs` (RF-4), sin imprimir filas.
4. **Avatares** (RF-2, si el PM lo aprueba): migración 010 o dentro de 009, y ruta `<uid>/<uuid>` en `ProfilePage.jsx`; test unitario de la ruta si cabe.
5. **Verificar** `npm run verify`.
6. **PR a develop** (sin mergear) y aviso al PM.
7. **Producción** (solo tras tu «sí» explícito): P0 conteos → P1 aplicar 009 → P2 `check-rls.mjs` + `pg_policies` + prueba con sesión real.
8. **Registrar**: CHANGELOG.md, MEMORY.md, spec a «implementada».
9. **Rotación** de tokens: instrucciones al PM; la ejecuta el usuario.

Riesgos: (a) romper un flujo que dependiera del acceso público: descartado por el mapa de §3 y por P0; mitigación: rollback por SQL guardado en la spec. (b) El test solo ve migraciones del repo, no la producción: por eso existe `check-rls.mjs` y P2.
