# LAST TIME — Versión modular (sin base de datos)

Proyecto separado en múltiples archivos para que sea más fácil de mantener, editar y usar.

## Estructura de archivos
- `index.html`: estructura principal de la aplicación.
- `styles.css`: estilos y diseño responsivo en modo oscuro.
- `js/app.js`: lógica principal (contador, estadísticas, buscador, crear/editar/eliminar).
- `js/storage.js`: guardado local en `localStorage`, migración automática desde v1, exportación e importación de respaldos JSON.
- `js/utils.js`: funciones auxiliares de fechas, formato y seguridad.
- `manifest.json`: configuración básica para instalar como acceso directo / app.

## ¿Cómo se guarda todo sin base de datos?
1. Automáticamente en **`localStorage`** del navegador (no requiere servidor ni base de datos).
2. Con el botón **Exportar JSON** puedes descargar una copia de seguridad de tus registros.
3. Con **Importar JSON** puedes restaurarlos o pasarlos a otro navegador/dispositivo.

## Cómo abrirlo
Como usa módulos ES (`type="module"`), lo ideal es abrir la carpeta con un servidor local (por ejemplo, la extensión *Live Server* en VS Code o `python -m http.server 8000` y luego entrar a `http://localhost:8000`).
