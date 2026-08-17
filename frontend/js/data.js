// =============================================================================
// data.js — Datos estáticos: diccionario CLI, sugerencias y misiones del Playbook
// =============================================================================

// --- Diccionario semántico del Azure CLI ---
const CLI_DICTIONARY = {
    "az": "Comando principal de la CLI de Azure. Permite interactuar con todos los servicios en la nube.",
    "group": "Módulo de Grupos de Recursos. Permite agrupar lógicamente servicios (Storage, VMs, DBs).",
    "create": "Acción para crear un nuevo recurso en la nube.",
    "storage": "Módulo de Servicios de Almacenamiento de Azure (Blobs, Tables, Queues, Files).",
    "account": "Administración de Cuentas de Almacenamiento (Storage Accounts), la entidad base para guardar datos.",
    "container": "Módulo de contenedores. Permite crear carpetas de blobs (Storage Container) o correr instancias Docker (ACI).",
    "blob": "Módulo para la gestión de archivos y objetos binarios grandes (blobs) en cuentas de almacenamiento.",
    "upload": "Acción para subir archivos locales hacia el almacenamiento en la nube.",
    "service-properties": "Configuración global de las propiedades del servicio de almacenamiento.",
    "update": "Acción para actualizar la configuración de un recurso existente.",
    "delete": "Acción para eliminar un recurso de forma permanente de tu cuenta.",
    "list": "Acción para listar todos los recursos del tipo especificado en la suscripción.",
    "keyvault": "Módulo de Key Vault. Almacén seguro para guardar tokens, secretos y certificados cifrados.",
    "secret": "Módulo para gestionar contraseñas y claves (secretos) dentro de un Key Vault.",
    "set": "Acción para crear o actualizar el valor de un elemento (ej: secretos o variables).",
    "cosmosdb": "Módulo de Cosmos DB. Base de datos NoSQL multiplataforma ultra-rápida.",
    "sql": "Submódulo de Cosmos DB que utiliza el motor relacional e interactúa mediante dialecto SQL.",
    "database": "Estructura lógica que organiza las colecciones y documentos de Cosmos DB.",
    "appconfig": "Módulo de App Configuration. Permite centralizar configuraciones y feature flags de microservicios.",
    "kv": "Submódulo de App Configuration para administrar pares Clave-Valor de configuración.",
    "vm": "Módulo de Virtual Machines. Permite crear y administrar servidores virtuales con Windows o Linux.",
    "--name": "Nombre único que le asignarás al recurso dentro de tu infraestructura.",
    "-n": "Nombre único que le asignarás al recurso dentro de tu infraestructura (abreviación).",
    "--location": "Región física del centro de datos (datacenter) donde se creará el recurso (ej. eastus).",
    "-l": "Región física del centro de datos donde se creará el recurso (abreviación).",
    "--resource-group": "Nombre del grupo de recursos que contendrá u organizará este elemento.",
    "-g": "Nombre del grupo de recursos que contendrá u organizará este elemento (abreviación).",
    "--account-name": "Nombre de la cuenta de almacenamiento de Azure a la cual va dirigida esta operación.",
    "--connection-string": "Cadena de autenticación que combina el endpoint de red y la clave secreta.",
    "--static-website": "Activa el modo Jamstack (servidor de archivos estático) para desplegar frontend Vue/Nuxt.",
    "--index-document": "Página principal que se servirá por defecto en la web (usualmente index.html).",
    "--error-document": "Página que se mostrará en caso de una petición fallida o ruta no encontrada (ej: 404.html).",
    "--file": "Ruta local del archivo en tu computadora que deseas subir.",
    "-f": "Ruta local del archivo en tu computadora que deseas subir (abreviación).",
    "--image": "Nombre de la imagen de Docker o sistema operativo (ej. Win2022Datacenter) a desplegar.",
    "--ports": "Puerto o puertos del contenedor que serán expuestos al tráfico de red.",
    "--vault-name": "Nombre del almacén Key Vault al cual va dirigida esta operación.",
    "--value": "El valor textual o secreto que se almacenará en el recurso.",
    "--key": "La clave o nombre identificador único de la variable de configuración."
};

// --- Ecosistema de autocompletado pedagógico del Azure CLI ---
const CLI_SUGGESTIONS = {
    "az": [
        { token: "group", desc: "Administrar grupos de recursos locales" },
        { token: "storage", desc: "Administrar almacenamiento de Azure (blobs, static sites)" },
        { token: "keyvault", desc: "Administrar almacenes de secretos seguros (Key Vault)" },
        { token: "cosmosdb", desc: "Administrar bases de datos NoSQL Cosmos DB" },
        { token: "appconfig", desc: "Administrar configuraciones y feature flags en App Configuration" },
        { token: "vm", desc: "Desplegar y gestionar servidores virtuales (Virtual Machines)" },
        { token: "acr", desc: "Administrar registros de contenedores privados (ACR)" }
    ],
    "az group": [
        { token: "create", desc: "Crear un nuevo grupo de recursos" },
        { token: "delete", desc: "Eliminar un grupo de recursos y sus elementos" },
        { token: "list", desc: "Listar los grupos de recursos locales activos" }
    ],
    "az storage": [
        { token: "account", desc: "Gestionar Cuentas de Almacenamiento (Storage Accounts)" },
        { token: "container", desc: "Gestionar carpetas internas de blobs (Blob Containers)" },
        { token: "blob", desc: "Gestionar archivos, objetos e imágenes individuales (Blobs)" }
    ],
    "az storage account": [
        { token: "create", desc: "Crear una nueva cuenta de almacenamiento local" },
        { token: "list", desc: "Listar todas las cuentas de almacenamiento creadas" }
    ],
    "az storage container": [
        { token: "create", desc: "Crear un contenedor para alojar archivos" },
        { token: "list", desc: "Listar los contenedores creados dentro de la cuenta" }
    ],
    "az storage blob": [
        { token: "upload", desc: "Subir un archivo local de imagen o datos" },
        { token: "list", desc: "Listar archivos dentro de un contenedor específico" },
        { token: "service-properties", desc: "Administrar propiedades del servicio global" }
    ],
    "az storage blob service-properties": [
        { token: "update", desc: "Actualizar configuración (ej. habilitar static website)" }
    ],
    "az keyvault": [
        { token: "create", desc: "Crear un nuevo almacén seguro Key Vault" },
        { token: "secret", desc: "Gestionar contraseñas y claves (secretos) en el almacén" },
        { token: "list", desc: "Listar todos los Key Vaults del grupo" }
    ],
    "az keyvault secret": [
        { token: "set", desc: "Crear o actualizar un secreto cifrado" },
        { token: "show", desc: "Mostrar el valor de un secreto existente" },
        { token: "list", desc: "Listar las claves registradas en el almacén" }
    ],
    "az cosmosdb": [
        { token: "create", desc: "Crear una nueva cuenta de servidor Cosmos DB NoSQL" },
        { token: "sql", desc: "Gestionar bases de datos y colecciones SQL en Cosmos DB" },
        { token: "list", desc: "Listar las instancias de Cosmos DB creadas" }
    ],
    "az cosmosdb sql": [
        { token: "database", desc: "Gestionar bases de datos lógicas de Cosmos DB" }
    ],
    "az cosmosdb sql database": [
        { token: "create", desc: "Crear una nueva base de datos SQL" },
        { token: "list", desc: "Listar bases de datos creadas en la cuenta" }
    ],
    "az appconfig": [
        { token: "create", desc: "Crear un almacén central de App Configuration" },
        { token: "kv", desc: "Administrar pares clave-valor y feature flags" },
        { token: "list", desc: "Listar almacenes de configuración activos" }
    ],
    "az appconfig kv": [
        { token: "set", desc: "Crear o actualizar una variable o feature flag" },
        { token: "list", desc: "Listar todas las variables registradas en el almacén" }
    ],
    "az vm": [
        { token: "create", desc: "Crear un nuevo servidor virtual (Virtual Machine)" },
        { token: "list", desc: "Listar máquinas virtuales activas en local" },
        { token: "show", desc: "Obtener detalles de una máquina virtual" },
        { token: "start", desc: "Encender una máquina virtual" },
        { token: "stop", desc: "Detener una máquina virtual" },
        { token: "restart", desc: "Reiniciar una máquina virtual" },
        { token: "resize", desc: "Cambiar el tamaño de cómputo (CPU/RAM) de la VM" },
        { token: "update", desc: "Actualizar tags u otras propiedades de la VM" },
        { token: "delete", desc: "Eliminar una máquina virtual" }
    ],
    "az acr": [
        { token: "create", desc: "Crear un nuevo registro de contenedores (ACR)" },
        { token: "list", desc: "Listar los registros de contenedores creados" },
        { token: "show", desc: "Obtener detalles de un ACR" },
        { token: "update", desc: "Actualizar propiedades o etiquetas de un ACR" },
        { token: "delete", desc: "Eliminar un ACR y liberar recursos" },
        { token: "credential", desc: "Gestionar las credenciales de administración del ACR" },
        { token: "import", desc: "Importar una imagen de contenedor desde otro registro" },
        { token: "show-usage", desc: "Ver el uso de cuota y almacenamiento del ACR" },
        { token: "check-name", desc: "Verificar la disponibilidad del nombre del ACR" }
    ],
    "az acr credential": [
        { token: "show", desc: "Mostrar las credenciales del registro de contenedores" },
        { token: "renew", desc: "Renovar/regenerar contraseñas de acceso al registro" }
    ]
};

const FLAG_SUGGESTIONS = {
    "az group create": [
        { token: "--name sandbox-rg", desc: "Nombre del grupo de recursos" },
        { token: "--location eastus", desc: "Región del datacenter emulado" }
    ],
    "az storage account create": [
        { token: "--name devstoreaccount1", desc: "Nombre de la cuenta de storage" },
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos asociado" },
        { token: "--location eastus", desc: "Región del datacenter" }
    ],
    "az storage container create": [
        { token: "--name imagenes-hardware", desc: "Nombre del contenedor de destino" },
        { token: "--account-name devstoreaccount1", desc: "Nombre de la cuenta de storage" }
    ],
    "az storage blob upload": [
        { token: "--account-name devstoreaccount1", desc: "Cuenta de storage" },
        { token: "--container-name imagenes-hardware", desc: "Contenedor destino" },
        { token: "--file ./docs/resources/gpu-rtx4070.jpg", desc: "Archivo a subir" },
        { token: "--name rtx4070.jpg", desc: "Nombre con el que se guardará" }
    ],
    "az storage blob service-properties update": [
        { token: "--account-name devstoreaccount1", desc: "Cuenta de storage" },
        { token: "--static-website", desc: "Bandera para activar Jamstack" },
        { token: "--index-document index.html", desc: "Archivo de index de la web" },
        { token: "--error-document 404.html", desc: "Archivo para error 404" }
    ],
    "az keyvault create": [
        { token: "--name sandbox-kv", desc: "Nombre único del Key Vault" },
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos asociado" },
        { token: "--location eastus", desc: "Región del datacenter" }
    ],
    "az keyvault secret set": [
        { token: "--vault-name sandbox-kv", desc: "Nombre del almacén" },
        { token: "--name database-password", desc: "Identificador del secreto" },
        { token: "--value 'sandboxSuperPass'", desc: "Contraseña secreta" }
    ],
    "az cosmosdb create": [
        { token: "--name sandbox-cosmos-nosql", desc: "Nombre del servidor Cosmos" },
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" }
    ],
    "az cosmosdb sql database create": [
        { token: "--account-name sandbox-cosmos-nosql", desc: "Nombre del servidor" },
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name logs-db", desc: "Nombre de la base de datos SQL" }
    ],
    "az appconfig create": [
        { token: "--name sandbox-config", desc: "Nombre del App Configuration" },
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--location eastus", desc: "Región" }
    ],
    "az appconfig kv set": [
        { token: "--name sandbox-config", desc: "Nombre del almacén" },
        { token: "--key 'FeatureFlags:BetaMode'", desc: "Nombre de la variable" },
        { token: "--value 'true'", desc: "Valor a asignar" },
        { token: "--yes", desc: "Confirmar acción automáticamente" }
    ],
    "az vm create": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" },
        { token: "--image Win2022Datacenter", desc: "Imagen de sistema operativo" },
        { token: "--admin-username azureuser", desc: "Usuario administrador" },
        { token: "--admin-password 'SecretPass123!'", desc: "Contraseña de acceso" }
    ],
    "az vm start": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" }
    ],
    "az vm stop": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" }
    ],
    "az vm restart": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" }
    ],
    "az vm show": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" }
    ],
    "az vm resize": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" },
        { token: "--size Standard_DS2_v2", desc: "Nuevo tamaño de cómputo (size)" }
    ],
    "az vm update": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" },
        { token: "--set tags.env=dev", desc: "Establecer propiedades o tags" }
    ],
    "az vm delete": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandbox-servidor", desc: "Nombre de la máquina virtual" },
        { token: "--yes", desc: "Confirmar eliminación automática" }
    ],
    "az acr create": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandboxacr", desc: "Nombre del Container Registry" },
        { token: "--sku Standard", desc: "Nivel de precios (Basic, Standard, Premium)" }
    ],
    "az acr list": [
        { token: "--resource-group sandbox-rg", desc: "Filtrar por grupo de recursos" }
    ],
    "az acr show": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandboxacr", desc: "Nombre del registro" }
    ],
    "az acr delete": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandboxacr", desc: "Nombre del registro" }
    ],
    "az acr update": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandboxacr", desc: "Nombre del registro" },
        { token: "--set tags.env=dev", desc: "Establecer tags o propiedades" }
    ],
    "az acr credential show": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandboxacr", desc: "Nombre del registro" }
    ],
    "az acr credential renew": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandboxacr", desc: "Nombre del registro" },
        { token: "--password-name password", desc: "Nombre de contraseña (password o password4)" }
    ],
    "az acr import": [
        { token: "--name sandboxacr", desc: "Nombre del registro destino" },
        { token: "--source docker.io/library/nginx:alpine", desc: "Imagen de origen" },
        { token: "--image nginx:alpine", desc: "Nombre y etiqueta de destino" }
    ],
    "az acr show-usage": [
        { token: "--resource-group sandbox-rg", desc: "Grupo de recursos" },
        { token: "--name sandboxacr", desc: "Nombre del registro" }
    ],
    "az acr check-name": [
        { token: "--name sandboxacr", desc: "Nombre del registro a verificar" }
    ]
};

// --- Playbook de Desafíos (Gamificación) ---
const MISSIONS = {
    "1": {
        id: "1",
        title: "Crear un Grupo de Recursos",
        desc: "El primer paso en Azure es crear un grupo de recursos que contendrá de manera organizada tus servidores, bases de datos o cuentas de almacenamiento. En este emulador local utilizaremos la región 'eastus'.",
        goals: [
            { id: "g1_1", text: "Crear un grupo de recursos llamado 'sandbox-rg'", checkKey: "sandbox-rg", checked: false }
        ],
        hint: "El comando base es: 'az group create --name sandbox-rg --location eastus'",
        baseCmd: "group create --name sandbox-rg --location eastus"
    },
    "2": {
        id: "2",
        title: "Crear Cuenta de Almacenamiento",
        desc: "Las Cuentas de Almacenamiento (Storage Accounts) te permiten guardar datos en la nube (tablas, colas, archivos y blobs). Despliega una cuenta en tu grupo de recursos creado previamente.",
        goals: [
            { id: "g2_1", text: "Crear cuenta de almacenamiento 'devstoreaccount1'", checkKey: "devstoreaccount1", checked: false }
        ],
        hint: "Comando recomendado: 'az storage account create --name devstoreaccount1 --resource-group sandbox-rg --location eastus'",
        baseCmd: "storage account create --name devstoreaccount1 --resource-group sandbox-rg --location eastus"
    },
    "3": {
        id: "3",
        title: "Crear Contenedor de Imágenes",
        desc: "Dentro de la cuenta de almacenamiento, los archivos (blobs) no se suben sueltos; se organizan en carpetas lógicas públicas o privadas llamadas 'Containers'. Crea un contenedor para las imágenes de hardware.",
        goals: [
            { id: "g3_1", text: "Crear contenedor de blobs llamado 'imagenes-hardware'", checkKey: "imagenes-hardware", checked: false }
        ],
        hint: "Ejecuta: 'az storage container create --name imagenes-hardware --account-name devstoreaccount1'",
        baseCmd: "storage container create --name imagenes-hardware --account-name devstoreaccount1"
    },
    "4": {
        id: "4",
        title: "Habilitar Static Website",
        desc: "Las cuentas de almacenamiento de Azure tienen una función potente y barata llamada Jamstack: servir archivos estáticos (HTML/CSS/JS) directamente. Activa esta configuración en tu cuenta de almacenamiento.",
        goals: [
            { id: "g4_1", text: "Activar static website en la cuenta 'devstoreaccount1'", checkKey: "$web", checked: false }
        ],
        hint: "Comando clave: 'az storage blob service-properties update --account-name devstoreaccount1 --static-website --index-document index.html --error-document 404.html'",
        baseCmd: "storage blob service-properties update --account-name devstoreaccount1 --static-website --index-document index.html --error-document 404.html"
    },
    "5": {
        id: "5",
        title: "Key Vault & Secretos",
        desc: "Key Vault centraliza el almacenamiento de secretos para proteger contraseñas y claves de API de filtraciones en tus códigos de GitHub. Crea un Key Vault y registra la contraseña de tu base de datos.",
        goals: [
            { id: "g5_1", text: "Crear un almacén Key Vault llamado 'sandbox-kv'", checkKey: "sandbox-kv", checked: false },
            { id: "g5_2", text: "Registrar el secreto 'database-password'", checkKey: "database-password", checked: false }
        ],
        hint: "Comandos:\n1. 'az keyvault create --name sandbox-kv --resource-group sandbox-rg --location eastus'\n2. 'az keyvault secret set --vault-name sandbox-kv --name database-password --value sandboxSuperPass'",
        baseCmd: "keyvault create --name sandbox-kv --resource-group sandbox-rg --location eastus"
    },
    "6": {
        id: "6",
        title: "Base de Datos Cosmos DB",
        desc: "Cosmos DB es la base de datos NoSQL de Azure con soporte de documentos SQL y MongoDB. Despliega una cuenta Cosmos DB en local y crea una colección SQL de telemetría.",
        goals: [
            { id: "g6_1", text: "Crear cuenta Cosmos DB 'sandbox-cosmos-nosql'", checkKey: "sandbox-cosmos-nosql", checked: false },
            { id: "g6_2", text: "Crear la base de datos SQL 'logs-db'", checkKey: "logs-db", checked: false }
        ],
        hint: "Comandos:\n1. 'az cosmosdb create --name sandbox-cosmos-nosql --resource-group sandbox-rg'\n2. 'az cosmosdb sql database create --account-name sandbox-cosmos-nosql --resource-group sandbox-rg --name logs-db'",
        baseCmd: "cosmosdb create --name sandbox-cosmos-nosql --resource-group sandbox-rg"
    },
    "7": {
        id: "7",
        title: "App Config & Flags",
        desc: "App Configuration te permite cambiar variables de entorno y feature flags del frontend o backend en caliente. Crea un panel de configuración y una bandera para descuentos.",
        goals: [
            { id: "g7_1", text: "Crear App Configuration 'sandbox-config'", checkKey: "sandbox-config", checked: false },
            { id: "g7_2", text: "Registrar la feature flag 'FeatureFlags:BetaMode'", checkKey: "FeatureFlags:BetaMode", checked: false }
        ],
        hint: "Comandos:\n1. 'az appconfig create --name sandbox-config --resource-group sandbox-rg --location eastus'\n2. 'az appconfig kv set --name sandbox-config --key \"FeatureFlags:BetaMode\" --value \"true\" --yes'",
        baseCmd: "appconfig create --name sandbox-config --resource-group sandbox-rg --location eastus"
    }
};
