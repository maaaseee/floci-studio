# Floci-az Studio — Sandbox de Aprendizaje Azure CLI

<p align="center">
  <img src="build/appicon.png" alt="Floci-az Studio Logo" width="120" height="120" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Wails-v2-red?style=flat-square&logo=wails" alt="Wails Version" />
  <img src="https://img.shields.io/badge/Go-1.21%2B-blue?style=flat-square&logo=go" alt="Go Version" />
  <img src="https://img.shields.io/badge/HTML5-CSS3-orange?style=flat-square&logo=html5" alt="Frontend Tech" />
  <img src="https://img.shields.io/badge/Azure_CLI-Supported-0089D6?style=flat-square&logo=microsoft-azure" alt="Azure CLI" />
</p>

## Propósito y Utilidad

**Floci-az Studio** es una interfaz gráfica de escritorio (GUI) diseñada para la ejecución, análisis y aprendizaje de comandos de **Azure CLI** en un entorno local y gratuito. Mediante la integración transparente con el emulador `floci-az`, permite desplegar y validar servicios de infraestructura de nube de manera offline, eliminando la necesidad de contar con suscripciones activas a Microsoft Azure.

La aplicación sirve como un playground y herramienta de entrenamiento interactiva que automatiza la inyección de credenciales locales en la terminal, inspecciona el estado de los recursos simulados, traduce comandos y ofrece una ruta de aprendizaje gamificada. 

Además, incorpora un **traductor/normalizador inteligente de argumentos cortos** (ej. `-n` $\rightarrow$ `--name`, `-g` $\rightarrow$ `--resource-group`, `-l` $\rightarrow$ `--location`) que garantiza compatibilidad total con la sintaxis abreviada típica de desarrolladores experimentados sin generar fallos en el emulador local.

---

## Arquitectura y Stack Tecnológico

*   **Wails (v2)**: Framework principal utilizado para compilar una aplicación nativa de escritorio. Facilita los bindings bidireccionales rápidos entre el backend en Go y la interfaz web del frontend.
*   **Go (Golang)**: Backend robusto estructurado con un **modelo orientado a objetos (OOP)** para cada recurso de Azure local (VMs, Storage Accounts, Key Vaults, Databases, App Config, y registros de Container Registry). Se encarga de:
    *   Verificar el estado del entorno en el sistema host.
    *   Interceptar los comandos de la CLI e interpolar abreviaciones.
    *   Consultar la API del emulador local (`floci-az`) estructurando los recursos dinámicamente.
*   **Frontend (HTML5 / Vanilla CSS / Vanilla JS)**: Interfaz responsiva que provee la consola de comandos, autocompletado inteligente con metadatos de flags (IntelliSense), panel de explicación interactiva y un **Visor de Recursos en tiempo real** con indicadores de energía (On/Off) y un **Llavero Persistente (Storage Keychain)** en `localStorage` para almacenar las Connection Strings sin perderlas al reiniciar Docker.

---

## Requisitos de Ejecución y Persistencia

> [!IMPORTANT]
> Al iniciar, la aplicación verifica automáticamente la disponibilidad de las dependencias requeridas en el PATH del sistema. Si faltan, el acceso al playground se bloquea hasta su resolución.

| Componente | Rol en el Proyecto | Guía de Instalación |
| :--- | :--- | :--- |
| **Floci-az (`floci-az`)** | CLI de emulación de servicios de Azure locales. | Consulte el repositorio oficial de **Floci-az**. |
| **Azure CLI (`az`)** | Intérprete oficial requerido para ejecutar las llamadas de Azure. | Consulte la [Guía de Azure CLI de Microsoft](https://learn.microsoft.com/cli/azure/install-azure-cli). |
| **Docker Desktop** | Orquestador de contenedores (requerido por el emulador backend). | Consulte la [Documentación de Docker](https://www.docker.com/products/docker-desktop/). |

### Gestión de Persistencia de Datos y Logs

Para evitar la pérdida de los recursos locales (como contenedores en ACR o Blob Storage) al reiniciar contenedores de Docker, se provee un archivo `docker-compose.yml` que orquesta el emulador local de forma persistente. 

*   **Modo de Almacenamiento**: Configurado por defecto en modo **Híbrido** (`hybrid`), procesando en memoria y guardando a disco cada 5 segundos de forma asíncrona.
*   **Volumen de Datos**: Los datos de tus cuentas y recursos se escriben físicamente fuera del contenedor en la carpeta del perfil de tu sistema operativo (`~/.floci-studio/data/`).
*   **Historial de Logs**: Para mantener limpio el directorio del proyecto, los logs detallados del servidor de Wails se guardan centralizados en `~/.floci-studio/studio-execution.log`.

---

## Descarga del Ejecutable Compilado

> [!TIP]
> **Pipeline de GitHub Actions:** Cada actualización en la rama principal desencadena una compilación automatizada del binario de Windows en la nube.
>
> Para descargar el ejecutable listo para usar:
> 1. Acceda a la pestaña **Actions** en el repositorio del proyecto en GitHub.
> 2. Seleccione la ejecución más reciente del flujo **Build Floci-az Studio**.
> 3. Descargue el archivo zip desde la sección **Artifacts** (`floci-az-studio-windows`).
> 4. Descomprima el archivo y ejecute `floci-az-studio.exe`.

---

## Compilación y Desarrollo Local

Para realizar modificaciones en el código fuente de la aplicación:

### 1. Preparación del Entorno
*   **Go (Golang 1.18+)**: Requerido para compilar el backend.
*   **Node.js**: Requerido para procesar los assets del frontend.
*   **Wails CLI**: Instalar globalmente con el comando:
    ```bash
    go install github.com/wailsapp/wails/v2/cmd/wails@latest
    ```

### 2. Comandos de Compilación
Ejecutar dentro del directorio raíz del proyecto (`floci-studio/`):

*   **Entorno de Desarrollo (Hot Reload)**:
    ```bash
    wails dev
    ```
*   **Compilación para Producción**:
    ```bash
    wails build
    ```
    *Genera el ejecutable empaquetado y optimizado en `build/bin/floci-az-studio.exe` (~10MB).*

---

## Estructura del Código Fuente

| Archivo / Carpeta | Tipo | Función |
| :--- | :--- | :--- |
| [`app.go`](file:///app.go) | Backend Go | Entrypoint de bindings de Wails y verificación del PATH. |
| [`emulator.go`](file:///emulator.go) | Backend Go | Control de arranque, detención y salud del contenedor del emulador. |
| [`executor.go`](file:///executor.go) | Backend Go | Interceptor, parser y normalizador de flags cortos de Azure CLI. |
| [`executor_registry.go`](file:///executor_registry.go) | Backend Go | Catálogo de traductores de CLI a REST de Azure (ACR, VMs, KV, Databases). |
| [`visualizer.go`](file:///visualizer.go) | Backend Go | Consulta multi-hilo de la API REST local para la extracción de recursos y su modelado OOP. |
| [`logger.go`](file:///logger.go) | Backend Go | Escritor de logs del sistema centralizados en `~/.floci-studio/studio-execution.log`. |
| [`docker-compose.yml`](file:///docker-compose.yml) | Configuración | Orquestación persistente del emulador local con volúmenes en el home. |
| [`CHANGELOG.md`](file:///CHANGELOG.md) | Documentación | Registro detallado de cambios y evolución del proyecto por versiones. |
| [`frontend/index.html`](file:///frontend/index.html) | Frontend | Estructura base, ruteador de pestañas y layout responsivo. |
| [`frontend/js/visualizer.js`](file:///frontend/js/visualizer.js) | Frontend | Gestión del visor gráfico de recursos (ACR, VMs, DBs) y llavero en `localStorage`. |
| [`frontend/js/terminal.js`](file:///frontend/js/terminal.js) | Frontend | Gestión del intérprete de comandos, IntelliSense, autocompletado y gramática. |
| [`frontend/js/playbook.js`](file:///frontend/js/playbook.js) | Frontend | Renderizado del mapa de aprendizaje y verificación de retos. |
