# ---------- Stage 1: build ----------
FROM node:20-alpine AS builder

WORKDIR /app

# копируем package файлы
COPY package*.json ./

# устанавливаем зависимости
RUN npm install

# копируем проект
COPY . .

# билдим SPA
RUN npm run build


# ---------- Stage 2: nginx ----------
FROM nginx:stable-alpine

# удаляем дефолт конфиг
RUN rm -rf /etc/nginx/conf.d/*

# копируем наш nginx конфиг
COPY nginx.conf /etc/nginx/conf.d/default.conf

# копируем билд из stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]