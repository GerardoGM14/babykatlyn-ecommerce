# CI/CD y despliegue en el VPS

Un solo workflow, **Pipeline** (`.github/workflows/ci.yml`), con todas las etapas:

| Cómo se ejecuta | Etapas que corren |
|---|---|
| **Push a `main`** (automático) | Frontend (tipos, Vitest, build), backend (ruff, pytest), Trivy (código) y SonarQube; si todo está en verde, construye las imágenes, las analiza con Trivy y **despliega en el VPS**. |
| **Pull request** (automático) | Solo las validaciones. Contenedores y despliegue aparecen **omitidos**. |
| **Manual**: Actions → *Pipeline* → *Run workflow* | Pipeline completo, útil para redesplegar. Desmarca *Desplegar* para solo construir las imágenes. |

```mermaid
flowchart LR
  subgraph AUTO["Validaciones (push, pull request y manual)"]
    F[Frontend<br/>tipos · Vitest · build] --> S[SonarQube]
    B[Backend<br/>ruff · pytest] --> S
    T[Trivy<br/>dependencias · secretos · config]
  end
  subgraph ENTREGA["Push a main o Run workflow"]
    BUILD[Contenedores<br/>backend · tienda · web<br/>→ GHCR] --> SCAN[Trivy<br/>imágenes]
    SCAN -->|"si marcaste Desplegar"| DEPLOY[Despliegue<br/>runner en el VPS]
  end
  AUTO --> BUILD
```

Reglas:

- Trivy **falla solo con vulnerabilidades o secretos CRÍTICOS**; los hallazgos ALTOS se muestran en el log sin bloquear.
  Para aceptar uno conscientemente, agrégalo a `.trivyignore` con su motivo.
- Sonar espera el *Quality Gate* (`sonar.qualitygate.wait=true`): si el gate falla, el job falla.
- Las imágenes se publican en GitHub Container Registry (privadas):
  `ghcr.io/gerardogm14/babykatlyn-{backend,tienda,web}` con etiquetas `sha-<commit>` y `latest`.
- El despliegue usa la etiqueta `sha-<commit>`: para volver a una versión anterior, ejecuta el Pipeline a mano desde ese commit.
- Cada push a `main` llega a producción si pasa todas las etapas: trabaja en ramas y usa pull requests para cambios que aún no deben publicarse.
- Si SonarQube aún no está configurado (sin `SONAR_HOST_URL`), su etapa se omite y no bloquea los contenedores.

## Configuración en GitHub

*Settings → Secrets and variables → Actions*

| Tipo | Nombre | Ejemplo / uso |
|---|---|---|
| Variable | `PUBLIC_SITE_URL` | Actual: `https://babykatlyn.77-216-161-201.sslip.io` · solo IP: `http://IP-DEL-VPS:8080` · con dominio: `https://www.tu-dominio.pe` |
| Variable | `WHATSAPP_NUMBER` | `51999999999` — se compila en la tienda |
| Variable | `DEPLOY_DIR` | `/opt/babykatlyn` (opcional; es el valor por defecto) |
| Variable | `SONAR_HOST_URL` | `http://127.0.0.1:9000` (SonarQube en el VPS; el análisis lo corre el runner del VPS). **Si no existe, el job de Sonar se omite.** |
| Variable | `SONAR_ORGANIZATION` | Solo si algún día se usa SonarQube Cloud; con SonarQube propio no se define |
| Secreto | `SONAR_TOKEN` | Token de análisis generado en SonarQube (ver paso 5) |

*Settings → Environments* → crear **`production`**. En planes que lo permiten, agrega *Required reviewers* para aprobar cada despliegue.

## Preparar el VPS (una sola vez)

Requisitos: Linux con Docker Engine, el plugin `docker compose` y `unzip`, `curl` y `jq`
(`unzip` lo usa la acción de SonarQube para instalar su scanner; lo descarga solo la primera vez y luego lo reutiliza
desde la caché del runner, `_work/_tool`).

```bash
sudo apt-get install -y docker-compose-v2 unzip curl jq
```

1. **Usuario para el runner** (sin contraseña de root en el pipeline):

   ```bash
   sudo useradd -m -s /bin/bash deploy
   sudo usermod -aG docker deploy
   sudo mkdir -p /opt/babykatlyn && sudo chown deploy:deploy /opt/babykatlyn
   ```

2. **Variables de producción**: copia `deploy/.env.example` a `/opt/babykatlyn/.env`, completa las claves y protégelo.
   `ADMIN_EMAIL` y `ADMIN_PASSWORD` crean la cuenta del panel en el primer arranque del backend (solo si aún no hay
   usuarios); sin ellas nadie puede entrar a `/admin`:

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

   El runner solo recibe el análisis de SonarQube y el despliegue (`runs-on: [self-hosted, vps]`); las pruebas y builds corren en los runners de GitHub.
   No necesita puertos abiertos: el runner se conecta hacia GitHub.

4. **Acceso a la tienda**
   - **Por IP (sin dominio, configuración actual):** en `.env`, `WEB_BIND=0.0.0.0`, `WEB_PORT=8080` y
     `PUBLIC_SITE_URL=http://IP-DEL-VPS:8080`. Abre el puerto: `sudo ufw allow 8080/tcp`. La tienda queda en
     `http://IP-DEL-VPS:8080` y el admin en `http://IP-DEL-VPS:8080/admin/`. Cambia `WEB_PORT` si el 8080 lo usa el otro proyecto.
   - **HTTPS sin comprar dominio (configuración actual):** el Caddy que ya corre en el VPS (proyecto SentinelData,
     `/home/deploy/app-sentinel-data/Caddyfile`, puertos 80/443) atiende `babykatlyn.77-216-161-201.sslip.io` con
     certificado automático y reenvía al nginx de la tienda por la puerta de enlace de su red Docker:

     ```caddyfile
     babykatlyn.77-216-161-201.sslip.io {
     	encode gzip
     	reverse_proxy 172.18.0.1:8080
     }
     ```

     Recargar sin cortar SentinelData: `docker exec sentineldata-prod-caddy-1 caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile`.
     Agregar líneas con `>>` (un editor que reemplace el archivo rompe el montaje en el contenedor).
     `PUBLIC_SITE_URL=https://babykatlyn.77-216-161-201.sslip.io` en `.env` y en la variable de GitHub.
     `WEB_BIND` debe seguir en `0.0.0.0` (Caddy entra por la IP del host, no por 127.0.0.1).
   - **Con dominio propio (más adelante):** `WEB_BIND=127.0.0.1` y el proxy del VPS (nginx, Caddy o Traefik) reenvía el dominio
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

6. **Primer despliegue**: Actions → *Pipeline* → *Run workflow* (rama `main`, *Desplegar* marcado).

## Operación

```bash
cd /opt/babykatlyn
docker compose ps                 # estado
docker compose logs -f backend    # logs
cat .last-deploy                  # versión desplegada
```

- **Mantenimiento**: `MAINTENANCE_MODE=true` en `.env` y `docker compose up -d backend`.
- **Base de datos**: vive en el volumen `babykatlyn_pgdata`. Pendiente: respaldo diario con `pg_dump`.
- **Fotos y vouchers**: viven en el volumen `babykatlyn_media` (fotos subidas desde el admin y capturas de
  pago de los pedidos). Respáldalo junto con la base: sin él, los productos nuevos quedan sin foto.
