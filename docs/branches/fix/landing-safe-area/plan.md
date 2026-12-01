# Plan — fix/landing-safe-area

1. Test unitario que falle por la falta de zona segura.
2. Cambios de clases de la spec (cabecera, hero, ancla, enlace y diálogo).
3. Lint, tests y build; revisión en navegador con y sin zona segura.
4. `CHANGELOG.md` y `MEMORY.md`; PR a `develop` y merge con CI en verde.
5. Llevar `develop` a `release/oleadas-1-3` para que el PR #213 y su vista previa lo incluyan.
6. Nueva prueba en iPhone. El merge a `main` sigue necesitando aprobación.
