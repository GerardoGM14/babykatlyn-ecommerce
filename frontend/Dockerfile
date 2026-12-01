# Frontend: workspace npm con tres paquetes
#   packages/ui  → marca y componentes compartidos
#   packages/seed → catálogo inicial (importado de Canva)
#   tienda       → Astro (SSR con Node)
#   admin        → React + Vite (estático, servido por nginx en /admin)

# ---- dependencias (una sola instalación para todo el workspace) ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/ui/package.json packages/ui/
COPY packages/seed/package.json packages/seed/
COPY tienda/package.json tienda/
COPY admin/package.json admin/
RUN npm install --no-audit --no-fund

FROM deps AS source
COPY . .

# ---- desarrollo ----
FROM source AS tienda-dev
WORKDIR /app/tienda
EXPOSE 4321
CMD ["npm", "run", "dev"]

FROM source AS admin-dev
WORKDIR /app/admin
EXPOSE 5174
CMD ["npm", "run", "dev"]

# ---- build ----
FROM source AS tienda-build
# Las variables PUBLIC_* de Astro quedan fijas en el build (se pasan desde el pipeline).
ARG PUBLIC_SITE_URL=http://localhost:8080
ARG PUBLIC_WHATSAPP_NUMBER=51000000000
ENV PUBLIC_SITE_URL=${PUBLIC_SITE_URL} PUBLIC_WHATSAPP_NUMBER=${PUBLIC_WHATSAPP_NUMBER}
RUN npm run build -w tienda

FROM source AS admin-build
ARG VITE_STORE_URL=/
ENV VITE_STORE_URL=${VITE_STORE_URL}
RUN npm run build -w admin

# ---- producción: tienda (servidor Node de Astro) ----
# Solo dependencias de producción de la tienda (sin Vitest, TypeScript ni herramientas de build).
FROM node:22-alpine AS tienda-runtime-deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/ui/package.json packages/ui/
COPY packages/seed/package.json packages/seed/
COPY tienda/package.json tienda/
COPY admin/package.json admin/
# esbuild (binario en Go) solo se usa al compilar; no se ejecuta en el servidor, así que se quita.
RUN npm ci --omit=dev --workspace tienda --no-audit --no-fund \
 && mkdir -p tienda/node_modules \
 && find node_modules tienda/node_modules -type d -path '*/@esbuild/*' -prune -exec rm -rf {} + \
 && find node_modules tienda/node_modules -type f -path '*/esbuild/bin/esbuild' -delete

FROM node:22-alpine AS tienda-prod
# Parches de seguridad del sistema y sin npm/yarn en la imagen final (no se usan en producción).
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=tienda-runtime-deps /app/node_modules ./node_modules
COPY --from=tienda-runtime-deps /app/tienda/node_modules ./tienda/node_modules
COPY --from=tienda-build /app/tienda/package.json ./tienda/
COPY --from=tienda-build /app/tienda/dist ./tienda/dist
WORKDIR /app/tienda
USER node
EXPOSE 4321
CMD ["node", "dist/server/entry.mjs"]

# ---- producción: nginx (admin estático + proxy a tienda y API) ----
FROM nginx:1.30-alpine AS web
RUN apk upgrade --no-cache
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=admin-build /app/admin/dist /usr/share/nginx/html/admin
EXPOSE 80
