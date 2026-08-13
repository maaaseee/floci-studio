# Floci-az Studio — Sandbox de Aprendizaje Azure CLI

<p align="center">
  <img src="https://img.shields.io/badge/Wails-v2-red?style=for-the-badge&logo=wails" alt="Wails Version" />
  <img src="https://img.shields.io/badge/Go-1.18%2B-blue?style=for-the-badge&logo=go" alt="Go Version" />
  <img src="https://img.shields.io/badge/HTML5-CSS3-orange?style=for-the-badge&logo=html5" alt="Frontend Tech" />
  <img src="https://img.shields.io/badge/Azure_CLI-Supported-0089D6?style=for-the-badge&logo=microsoft-azure" alt="Azure CLI" />
</p>

¡Bienvenido a **Floci-az Studio**! Este es un entorno de escritorio interactivo, visual y ultra-liviano diseñado para aprender, practicar y validar comandos de **Azure CLI** de forma 100% local, gratuita y sin necesidad de una suscripción de Azure o conexión a internet.

La aplicación utiliza **Go** y **Wails** en el backend, con una interfaz web moderna en el frontend basada en tecnologías limpias (HTML5, Vanilla CSS y Javascript). Se ejecuta nativamente en tu sistema operativo utilizando el WebView del sistema (WebView2 en Windows).

---

## 🛠️ Requisitos Previos Obligatorios

> [!IMPORTANT]
> Para poder abrir y utilizar Floci-az Studio, el sistema requiere los siguientes componentes configurados en tu máquina. La aplicación validará estos requisitos al arrancar:

| Requisito | Propósito | ¿Cómo obtenerlo? |
| :--- | :--- | :--- |
| **Floci-az (`floci-az`)** | Emulador local de los servicios de Azure (Storage, Cosmos DB, Key Vault, App Config). | Sigue las instrucciones oficiales de instalación en el repositorio oficial de **Floci-az**. |
| **Azure CLI (`az`)** | Intérprete oficial de comandos necesario para procesar las llamadas de Azure. | Sigue la [guía de instalación de Microsoft Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli). |
| **Docker Desktop** | Orquestador de contenedores. Requerido si ejecutas el emulador en contenedores. | Descárgalo de la [página oficial de Docker](https://www.docker.com/products/docker-desktop/). |

> [!CAUTION]
> **Bloqueo de Seguridad:** Si la aplicación no detecta el ejecutable `floci` o `floci-az` en tu PATH del sistema, bloqueará por completo el acceso a las herramientas del playground y te redirigirá a la página de instalación oficial para evitar fallos de ejecución.

---

## 🚀 Características Principales

*   **🧭 Guía Introductoria (Tour Interactivo)**: Un tour flotante con globos informativos que te muestra paso a paso la terminal, el visor de recursos, la cheatsheet y la ruta de aprendizaje, cambiando de pestañas automáticamente por ti. 
*   **💻 Terminal & Playground con IntelliSense**: Ejecuta comandos `az` reales. Intercepta los comandos y los redirige automáticamente a tu emulador local. Cuenta con un dropdown IntelliSense controlado por teclado (`Tab`, flechas, `Enter`) que lee los nombres reales de tus recursos activos de la caché del visor para sugerir parámetros dinámicos.
*   **📖 Explicador Dinámico de Comandos**: Desglosa en tiempo real el comando que estás escribiendo, analizando cada parámetro (`--name`, `--location`, `--sku`, etc.) en un lenguaje comprensible para acelerar tu curva de aprendizaje.
*   **🌳 Visor de Recursos en Árbol**: Clasifica dinámicamente tu infraestructura local en carpetas fijas de servicios (Storage Accounts, Cosmos DB, Key Vaults, App Config, VMs, Containers). Se actualiza automáticamente cada vez que ejecutas un comando con éxito.
*   **🎯 Ruta de Aprendizaje**: Un camino gamificado de 7 misiones consecutivas dibujadas con curvas Bézier dinámicas y checks vectoriales. Permite desplegar un panel lateral para cargar el comando base y verificar si has configurado correctamente los recursos en el emulador local.

> [!TIP]
> **Repetir el Tour:** Si deseas volver a realizar el tour interactivo en cualquier momento, haz clic en el botón **"Guía de Uso"** ubicado en la parte inferior del menú lateral (footer).

---

## 📦 Descarga Directa (Sin compilar localmente)

> [!TIP]
> **GitHub Actions Automatizado:** No necesitas tener Go, Node.js ni Wails instalados en tu máquina local para usar la app. Cada vez que se realiza un push al repositorio, un pipeline de **GitHub Actions** compila la aplicación automáticamente.
> 
> Para descargar el ejecutable listo para usar:
> 1. Ve a la pestaña **Actions** en la página de este repositorio en GitHub.
> 2. Haz clic en la ejecución más reciente del workflow llamado **Build Floci-az Studio**.
> 3. En la sección inferior **Artifacts**, haz clic para descargar `floci-az-studio-windows`.
> 4. Descomprime el archivo zip descargado y ejecuta directamente `floci-az-studio.exe` sin dependencias de desarrollo adicionales.

---

## 💻 Desarrollo y Compilación local

Si deseas realizar modificaciones al código del Studio o compilarlo en tu máquina:

### 1. Preparación del Entorno
*   **Go (Golang 1.18+)**: Descárgalo de [golang.org](https://golang.org/dl/).
*   **Node.js**: Necesario para compilar recursos del frontend en caliente.
*   **Wails CLI**: Instálalo globalmente ejecutando en tu terminal:
    ```bash
    go install github.com/wailsapp/wails/v2/cmd/wails@latest
    ```

### 2. Comandos Útiles de Compilación
Dentro de la carpeta `tools/floci-studio/`:

*   **Modo Desarrollo (Hot Reload)**:
    Inicia la app en modo depuración. Cualquier cambio en archivos de Go o en el frontend (`js`, `css`, `html`) recargará la interfaz al instante.
    ```bash
    wails dev
    ```
*   **Compilar para Producción**:
    Compila el frontend y backend en un único binario liviano y optimizado (aproximadamente 10MB) listo para distribuir.
    ```bash
    wails build
    ```
    El ejecutable final se guardará en `build/bin/floci-az-studio.exe`.

> [!NOTE]
> Al compilar con `wails build` en Windows, Wails ocultará automáticamente las ventanas de consola de comandos secundarias en segundo plano, proporcionando una experiencia limpia y fluida para el usuario final.

---

## 📂 Estructura de Archivos del Proyecto

Al realizar contribuciones en este subproyecto, asegúrate de mantener e incluir en tus commits los siguientes archivos fundamentales organizados en esta estructura:

| Archivo / Directorio | Tipo | Propósito |
| :--- | :--- | :--- |
| [`app.go`](file:///tools/floci-studio/app.go) | Backend Go | Configuración principal y bindings de Wails (verificador de floci y apertura de URL). |
| [`emulator.go`](file:///tools/floci-studio/emulator.go) | Backend Go | Control de arranque, apagado y estados del contenedor. |
| [`executor.go`](file:///tools/floci-studio/executor.go) | Backend Go | Interceptor de ejecución de comandos. |
| [`visualizer.go`](file:///tools/floci-studio/visualizer.go) | Backend Go | Consulta a la API del emulador para refrescar la infraestructura. |
| [`auth.go`](file:///tools/floci-studio/auth.go) | Backend Go | Descubrimiento del Connection String de la sesión activa. |
| [`frontend/index.html`](file:///tools/floci-studio/frontend/index.html) | Frontend | Maquetación general y componentes de onboarding/bloqueo. |
| [`frontend/style.css`](file:///tools/floci-studio/frontend/style.css) | Frontend | Estilos globales, autocompletado, mapa Duolingo y globos flotantes. |
| [`frontend/js/main.js`](file:///tools/floci-studio/frontend/js/main.js) | Frontend | Inicializador y ruteador de chequeo de prerrequisitos. |
| [`frontend/js/tour.js`](file:///tools/floci-studio/frontend/js/tour.js) | Frontend | Lógica de la guía interactiva por pasos. |
| [`frontend/js/playbook.js`](file:///tools/floci-studio/frontend/js/playbook.js) | Frontend | Renderizador del mapa y verificación de misiones. |
| [`frontend/js/terminal.js`](file:///tools/floci-studio/frontend/js/terminal.js) | Frontend | Motor del IntelliSense de comandos. |
| `wails.json` | Config | Archivo de configuración de Wails (parámetros de build). |
| `.gitignore` | Config | Exclusor de binarios, logs temporales y dependencias no versionadas. |
