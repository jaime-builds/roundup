FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
# Pick up Alpine security fixes newer than the base image
RUN apk upgrade --no-cache
# nginx.conf is a template: the image's entrypoint fills in TRUSTED_PROXY_IP
# and writes /etc/nginx/conf.d/default.conf at start. Empty means no address
# is trusted to send Doorman's Remote-User header.
ENV TRUSTED_PROXY_IP=""
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
