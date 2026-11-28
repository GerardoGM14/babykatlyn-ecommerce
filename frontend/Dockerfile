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
RUN npm run build -w tienda

FROM source AS admin-build
RUN npm run build -w admin

# ---- producción: tienda (servidor Node de Astro) ----
FROM node:22-alpine AS tienda-prod
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
COPY --from=deps /app/package.json ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=tienda-build /app/tienda/dist ./dist
USER node
EXPOSE 4321
CMD ["node", "dist/server/entry.mjs"]

# ---- producción: nginx (admin estático + proxy a tienda y API) ----
FROM nginx:1.27-alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=admin-build /app/admin/dist /usr/share/nginx/html/admin
EXPOSE 80
