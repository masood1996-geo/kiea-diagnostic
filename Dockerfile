FROM node:24-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV PORT=7860
EXPOSE 7860

CMD ["node", "server/space-static.mjs"]
