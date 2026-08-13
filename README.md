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

La aplicación sirve como un playground y herramienta de entrenamiento interactiva que automatiza la inyección de credenciales locales en la terminal e inspecciona el estado de los recursos simulados.

---

## Arquitectura y Stack Tecnológico

*   **Wails (v2)**: Framework principal utilizado para compilar una aplicación nativa híbrida. Facilita la comunicación bidireccional de baja latencia entre el backend en Go y la interfaz gráfica del frontend.
*   **Go (Golang)**: Backend de la aplicación encargado de:
    *   Verificar el estado del entorno en el sistema operativo host.
    *   Interceptar los comandos de Azure CLI ingresados en la consola.
    *   Consultar la API local del emulador para obtener la estructura de los recursos desplegados.
*   **Frontend (HTML5 / Vanilla CSS / Vanilla JS)**: Interfaz de usuario que renderiza la shell de comandos, el autocompletado interactivo (IntelliSense), el visor gráfico de recursos en árbol, el explicador dinámico de parámetros de Azure y la ruta de retos estructurados.
*   **PowerShell (Windows) / Bash (Unix)**: Utilizado por el backend para realizar validaciones nativas de dependencias en el PATH del sistema operativo.

---

## Requisitos de Ejecución

> [!IMPORTANT]
> Al iniciar, la aplicación verifica automáticamente la disponibilidad de las dependencias requeridas en el PATH del sistema. Si faltan, el acceso al playground se bloquea hasta su resolución.

| Componente | Rol en el Proyecto | Guía de Instalación |
| :--- | :--- | :--- |
| **Floci-az (`floci-az`)** | CLI de emulación de servicios de Azure locales. | Consulte el repositorio oficial de **Floci-az**. |
| **Azure CLI (`az`)** | Intérprete oficial requerido para ejecutar las llamadas de Azure. | Consulte la [Guía de Azure CLI de Microsoft](https://learn.microsoft.com/cli/azure/install-azure-cli). |
| **Docker Desktop** | Orquestador de contenedores (requerido por el emulador backend). | Consulte la [Documentación de Docker](https://www.docker.com/products/docker-desktop/). |

---

## Descarga del Ejecutable Compilado

> [!TIP]
> **Pipeline de GitHub Actions:** Cada actualización en la rama principal desencadena una compilación automatizada del binario de Windows en la nube.
>
> Para descargar el ejecutable listo para usar (sin instalar herramientas de desarrollo como Go o Node.js):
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
    *Compila y levanta la aplicación. Los cambios realizados en Go, HTML, CSS o JS se reflejarán instantáneamente en la interfaz.*

*   **Compilación para Producción**:
    ```bash
    wails build
    ```
    *Genera el ejecutable empaquetado y optimizado en `build/bin/floci-az-studio.exe` (~10MB).*

---

## Estructura del Código Fuente

| Archivo / Carpeta | Tipo | Función |
| :--- | :--- | :--- |
| [`app.go`](file:///app.go) | Backend Go | Entrypoint de bindings de Wails, verificación del PATH y apertura de enlaces. |
| [`emulator.go`](file:///emulator.go) | Backend Go | Control de arranque, detención y comprobación de estado de floci. |
| [`executor.go`](file:///executor.go) | Backend Go | Interceptor y parser de comandos de Azure CLI en ejecución. |
| [`visualizer.go`](file:///visualizer.go) | Backend Go | Conexión con la API REST del emulador para la extracción de recursos. |
| [`auth.go`](file:///auth.go) | Backend Go | Descubrimiento dinámico de Connection Strings de la sesión. |
| [`frontend/index.html`](file:///frontend/index.html) | Frontend | Estructura base del Layout de la aplicación. |
| [`frontend/style.css`](file:///frontend/style.css) | Frontend | Estilos globales, diseño responsivo, autocompletado y componentes visuales. |
| [`frontend/js/main.js`](file:///frontend/js/main.js) | Frontend | Lógica de ruteo de inicio y verificación de prerrequisitos. |
| [`frontend/js/tour.js`](file:///frontend/js/tour.js) | Frontend | Motor del tutorial guiado interactivo. |
| [`frontend/js/playbook.js`](file:///frontend/js/playbook.js) | Frontend | Renderizado del mapa de aprendizaje y verificación de retos. |
| [`frontend/js/terminal.js`](file:///frontend/js/terminal.js) | Frontend | Gestión de entrada de la consola, autocompletado e IntelliSense. |
| `wails.json` | Configuración | Parámetros del compilador y metadatos de Wails. |
| `.gitignore` | Configuración | Filtros de exclusión para evitar la subida de ejecutables, caches y logs locales. |
