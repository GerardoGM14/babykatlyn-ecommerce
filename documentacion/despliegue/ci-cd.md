# CI/CD y despliegue en el VPS

Dos workflows en `.github/workflows/`:

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| **CI** (`ci.yml`) | Automático en cada push a `main` y en cada pull request | Tipos, Vitest, build, ruff, pytest, Trivy (código) y SonarQube. **No** construye ni despliega. |
| **Build y despliegue** (`release.yml`) | **Solo a mano**: Actions → *Build y despliegue* → *Run workflow* | Repite el CI; si todo está en verde construye las imágenes, las analiza con Trivy y despliega en el VPS (casilla *Desplegar*). |

```mermaid
flowchart LR
  subgraph CI["CI (automático y reutilizado)"]
    F[Frontend<br/>tipos · Vitest · build] --> S[SonarQube]
    B[Backend<br/>ruff · pytest] --> S
    T[Trivy<br/>dependencias · secretos · config]
  end
  CI --> BUILD[Construir imágenes<br/>backend · tienda · web<br/>→ GHCR]
  BUILD --> SCAN[Trivy<br/>imágenes]
  SCAN -->|"si marcaste Desplegar"| DEPLOY[Despliegue<br/>runner en el VPS]
```

Reglas:

- Trivy **falla solo con vulnerabilidades o secretos CRÍTICOS**; los hallazgos ALTOS se muestran en el log sin bloquear.
  Para aceptar uno conscientemente, agrégalo a `.trivyignore` con su motivo.
- Sonar espera el *Quality Gate* (`sonar.qualitygate.wait=true`): si el gate falla, el job falla.
- Las imágenes se publican en GitHub Container Registry (privadas):
  `ghcr.io/gerardogm14/babykatlyn-{backend,tienda,web}` con etiquetas `sha-<commit>` y `latest`.
- El despliegue usa la etiqueta `sha-<commit>`: para volver a una versión anterior, ejecuta el workflow desde ese commit.

## Configuración en GitHub

*Settings → Secrets and variables → Actions*

| Tipo | Nombre | Ejemplo / uso |
|---|---|---|
| Variable | `PUBLIC_SITE_URL` | Sin dominio: `http://IP-DEL-VPS:8080` · con dominio: `https://www.tu-dominio.pe` |
| Variable | `WHATSAPP_NUMBER` | `51999999999` — se compila en la tienda |
| Variable | `DEPLOY_DIR` | `/opt/babykatlyn` (opcional; es el valor por defecto) |
| Variable | `SONAR_HOST_URL` | `http://127.0.0.1:9000` (SonarQube en el VPS; el análisis lo corre el runner del VPS). **Si no existe, el job de Sonar se omite.** |
| Variable | `SONAR_ORGANIZATION` | Solo si algún día se usa SonarQube Cloud; con SonarQube propio no se define |
| Secreto | `SONAR_TOKEN` | Token de análisis generado en SonarQube (ver paso 5) |

*Settings → Environments* → crear **`production`**. En planes que lo permiten, agrega *Required reviewers* para aprobar cada despliegue.

## Preparar el VPS (una sola vez)

Requisitos: Linux con Docker Engine y el plugin `docker compose`.

1. **Usuario para el runner** (sin contraseña de root en el pipeline):

   ```bash
   sudo useradd -m -s /bin/bash deploy
   sudo usermod -aG docker deploy
   sudo mkdir -p /opt/babykatlyn && sudo chown deploy:deploy /opt/babykatlyn
   ```

2. **Variables de producción**: copia `deploy/.env.example` a `/opt/babykatlyn/.env`, completa las claves y protégelo:

   ```bash
   sudo -u deploy nano /opt/babykatlyn/.env
   sudo chmod 600 /opt/babykatlyn/.env
   ```

3. **Runner de GitHub Actions** — en GitHub: *Settings → Actions → Runners → New self-hosted runner → Linux*.
   Copia los comandos que muestra esa página (descarga y token) y ejecútalos como `deploy` dentro de `/home/deploy/actions-runner`.
   Al configurarlo, agrega la etiqueta **`vps`**:

   ```bash
   ./config.sh --url https://github.com/GerardoGM14/babykatlyn-ecommerce --token <TOKEN> \
     --name vps-babykatlyn --labels vps --unattended
   sudo ./svc.sh install deploy   # servicio que arranca con el servidor
   sudo ./svc.sh start
   ```

   El runner solo recibe el job de despliegue (`runs-on: [self-hosted, vps]`); las pruebas y builds corren en los runners de GitHub.
   No necesita puertos abiertos: el runner se conecta hacia GitHub.

4. **Acceso a la tienda**
   - **Por IP (sin dominio, configuración actual):** en `.env`, `WEB_BIND=0.0.0.0`, `WEB_PORT=8080` y
     `PUBLIC_SITE_URL=http://IP-DEL-VPS:8080`. Abre el puerto: `sudo ufw allow 8080/tcp`. La tienda queda en
     `http://IP-DEL-VPS:8080` y el admin en `http://IP-DEL-VPS:8080/admin/`. Cambia `WEB_PORT` si el 8080 lo usa el otro proyecto.
   - **Con dominio (más adelante):** `WEB_BIND=127.0.0.1` y el proxy del VPS (nginx, Caddy o Traefik) reenvía el dominio
     con HTTPS a `http://127.0.0.1:8080`. Actualiza `PUBLIC_SITE_URL` aquí y en GitHub, y vuelve a desplegar.

5. **SonarQube propio** (en `/opt/sonarqube`, separado de la tienda):

   ```bash
   # Requisitos del kernel para Elasticsearch (embebido en SonarQube)
   echo -e "vm.max_map_count=524288\nfs.file-max=131072" | sudo tee /etc/sysctl.d/99-sonarqube.conf
   sudo sysctl --system

   sudo mkdir -p /opt/sonarqube && sudo chown deploy:deploy /opt/sonarqube
   # Copiar deploy/sonarqube/docker-compose.yml y deploy/sonarqube/.env.example (como .env, completado)
   cd /opt/sonarqube && docker compose up -d
   sudo ufw allow 9000/tcp   # solo si quieres entrar desde el navegador
   ```

   - Entra a `http://IP-DEL-VPS:9000` (usuario `admin` / `admin`) y **cambia la contraseña**.
   - Crea el proyecto manualmente con la clave **`babykatlyn-ecommerce`** y genera un token de análisis.
   - En GitHub: secreto `SONAR_TOKEN` = ese token y variable `SONAR_HOST_URL` = `http://127.0.0.1:9000`.
   - La edición Community analiza solo `main`: el job corre en cada push a `main` y en el pipeline manual, no en pull requests.
   - Necesita unos 2 GB de RAM libres; si el VPS tiene poca memoria, revisa `docker stats` tras levantarlo.

6. **Primer despliegue**: Actions → *Build y despliegue* → *Run workflow* (rama `main`, *Desplegar* marcado).

## Operación

```bash
cd /opt/babykatlyn
docker compose ps                 # estado
docker compose logs -f backend    # logs
cat .last-deploy                  # versión desplegada
```

- **Mantenimiento**: `MAINTENANCE_MODE=true` en `.env` y `docker compose up -d backend`.
- **Base de datos**: vive en el volumen `babykatlyn_pgdata`. Pendiente: respaldo diario con `pg_dump`.
