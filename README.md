# Titvo Task CLI Files

Servicio AWS Lambda para la gestión y generación de URLs prefirmadas para archivos CLI.

## Descripción

Este servicio se encarga de generar URLs prefirmadas para la subida de archivos desde la interfaz de línea de comandos (CLI) a un bucket S3. El servicio valida las API keys y genera URLs seguras temporales para permitir la subida de archivos.

## Características

- Validación de API Keys para autenticación
- Generación de URLs prefirmadas para S3
- Manejo de lotes de archivos
- Control de errores robusto
- Registro de actividad

## Tecnologías

- NestJS como framework
- TypeScript para el desarrollo
- AWS Lambda para el despliegue
- AWS S3 para el almacenamiento
- AWS DynamoDB para la persistencia de datos
- Vitest para las pruebas unitarias

## Estructura del proyecto

```
src/
├── app.module.ts            # Módulo principal de la aplicación
├── entrypoint.ts            # Punto de entrada para AWS Lambda
├── infrastructure/          # Implementaciones de infraestructura
│   ├── api-key/             # Módulo de gestión de API keys
│   ├── cli-files/           # Módulo de gestión de archivos CLI
│   └── storage/             # Servicios de almacenamiento (S3)
└── utils/                   # Utilidades generales
```

## Instalación

```bash
# Instalar dependencias
npm install

# Compilar el proyecto
npm run build
```

## Pruebas

```bash
# Ejecutar pruebas unitarias
npm test
```

## Uso

El servicio está diseñado para ser desplegado como una función AWS Lambda y ser invocado mediante un API Gateway. Acepta solicitudes POST con la siguiente estructura:

```json
{
  "source": "source-name",
  "args": {
    "batch_id": "batch-identifier",
    "files": [
      {
        "name": "filename.ext",
        "content_type": "application/type"
      }
    ]
  }
}
```

Todas las solicitudes deben incluir un header `x-api-key` con una API key válida.

## Respuesta

El servicio responde con un objeto JSON que contiene:

```json
{
  "message": "URLs generadas con éxito",
  "presigned_urls": [
    {
      "name": "filename.ext",
      "url": "https://presigned-url.com"
    }
  ]
}
```

## Desarrollo local (MiniStack)

El ambiente [titvo-dev](https://github.com/KaribuLab/titvo-dev) levanta este servicio como
`cli-files` en su `docker-compose.yaml`: espera la infraestructura base, compila con
`npm run dev` (turbowatch) y despliega con Terragrunt usando el root `ministack.hcl` y el stage
`local` (`tvo-task-cli-files-lambda-local`). Cada cambio en `src/` vuelve a compilar y desplegar.

```bash
AWS_STAGE=local TG_ROOT_FILE=ministack.hcl terragrunt run --all --working-dir aws apply
```

## Despliegue

El despliegue a producción lo hace GitHub Actions (`.github/workflows/deploy-to-aws.yml`) en cada push
a `main`. Se autentica por OIDC con el secreto de organización `AWS_TITVO_LAMBDA_ROLE_TO_ASSUME`
(no usa access keys) y despliega en `us-east-2` con `AWS_STAGE=prod`. `AWS_TITVO_ACCOUNT_ID` define
el bucket de state `tvo-task-cli-files-us-east-2-<cuenta>`.

Opcionalmente se puede crear un archivo `common_tags.json` con las etiquetas de los recursos:

```json
{
  "Project": "Titvo Security Scan",
  "Customer": "Titvo",
  "Team": "Area Creacion"
}
```

Despliegue manual equivalente (con credenciales del rol en la sesión):

```bash
npm ci && npm run build
AWS_REGION=us-east-2 AWS_STAGE=prod AWS_ACCOUNT_ID=<cuenta> terragrunt run --all --working-dir aws apply
```

> [!IMPORTANT]
> El state de producción vive en `tvo-task-cli-files-us-east-2-<cuenta>`. Sin `AWS_ACCOUNT_ID`,
> Terragrunt usaría un bucket distinto y vacío, e intentaría crear de nuevo todos los recursos.

## Licencia

Este proyecto está licenciado bajo [Apache License 2.0](LICENSE).

## Despliegue a staging

El workflow `.github/workflows/deploy-to-staging.yml` despliega el componente en el ambiente staging
cuando hay un push a la rama `staging` (o a mano con `workflow_dispatch`). Es una copia de
`deploy-to-aws.yml` (producción, `main`); sólo cambian:

- `AWS_REGION=us-east-1` (producción: `us-east-2`).
- `AWS_STAGE=staging`: los recursos quedan como `*-staging` y leen `/tvo/security-scan/staging/infra/...`.

Usa los mismos secretos de organización que producción: `AWS_TITVO_LAMBDA_ROLE_TO_ASSUME` (rol OIDC) y
`AWS_TITVO_ACCOUNT_ID`. Requiere que la infraestructura base de staging ya esté desplegada.

