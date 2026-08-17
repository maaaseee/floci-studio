# Changelog — Floci-az Studio

Todos los cambios notables realizados en el proyecto **Floci-az Studio** serán documentados en este archivo.

---

## [0.2.0] - 2026-08-17

### Añadido
* **Soporte Completo para Azure Container Registry (ACR)**: 
  * Se añadieron traductores CLI a REST en el backend ([`executor_registry.go`](file:///executor_registry.go)) para comandos `az acr` (`create`, `delete`, `show`, `update`, `list`, `credential show`, `credential renew`, `import`, `show-usage`, `check-name`).
  * Integración en el visor gráfico jerárquico del frontend ([`visualizer.js`](file:///frontend/js/visualizer.js)).
  * Acciones interactivas añadidas al Drawer lateral para copiar credenciales de ACR e importar imágenes en consola de forma ágil.
  * Añadida la generación IaC de ACR en la herramienta de exportación de scripts bash.
* **Llavero Persistente de Cuentas de Storage**:
  * Panel gráfico en la sección del Visor que almacena las cuentas detectadas en el `localStorage` de la aplicación.
  * Botón interactivo para recuperar y copiar la cadena de conexión (`Connection String`) de desarrollo local sin necesidad de recordar los nombres ni consultar la memoria de Docker.
* **Docker Compose y Modo Híbrido**:
  * Archivo [`docker-compose.yml`](file:///docker-compose.yml) para automatizar el levantamiento del contenedor del emulador con montajes de volumen persistentes.
  * Redirección de la base de datos y blobs del emulador a la ruta del Home del usuario host (`~/.floci-studio/data`) para evitar la pérdida de recursos.
  * Configuración del modo `hybrid` por defecto (guarda los datos a disco en background de manera asíncrona cada 5 segundos).

### Cambiado
* **Reemplazo Completo de ACI (Container Instances) por ACR**:
  * Desestimado el módulo de ACI que fallaba con error HTTP 404 en el emulador local.
  * Actualizado [`visualizer.go`](file:///visualizer.go) para consultar el proveedor `Microsoft.ContainerRegistry/registries` en lugar de `Microsoft.ContainerInstance/containerGroups`.
  * Modificadas las referencias, ayudas de IntelliSense, gramática y ficheros de cheatsheet para reflejar ACR.
* **Centralización de Logs del Sistema**:
  * Redirigida la salida de [`logger.go`](file:///logger.go) desde la carpeta del binario ejecutable hacia `~/.floci-studio/studio-execution.log` para mantener un directorio de trabajo limpio.

### Arreglado
* **Soporte de Flags Cortos de Azure CLI**:
  * Implementado parseo e interpolación en [`executor.go`](file:///executor.go) de flags comunes abreviados (`-n`, `-g`, `-l`) a su forma canónica larga (`--name`, `--resource-group`, `--location`) para corregir fallos silenciosos en comandos de borrado o redimensionado.
* **Normalización de Estados de Energía**:
  * Ajustados los estados de energía para Bases de Datos (PostgreSQL, MySQL, Cosmos) removiendo el prefijo `"VM "` redundante en el backend ([`models/database.go`](file:///models/database.go)).
* **Resolución del Estado Vacío del Visor**:
  * Eliminada la inyección de claves vacías `"Sin Grupo"` del backend ([`visualizer.go`](file:///visualizer.go)) cuando no existían recursos.
  * Rediseñada la pantalla vacía en el frontend ([`visualizer.js`](file:///frontend/js/visualizer.js)) con un banner de advertencia elegante y un bloque interactivo con el comando `az group create` para guiar al usuario.
