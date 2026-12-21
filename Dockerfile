FROM node:22-slim

WORKDIR /app

# Salin manifest workspace terlebih dahulu agar layer npm ci ter-cache rapi
COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json

RUN npm ci --include=dev

# Salin seluruh source code & build client + server
COPY client ./client
COPY server ./server

RUN npm run build

# Hugging Face Spaces merutekan HTTP & WebSocket ke port 7860
ENV NODE_ENV=production
ENV PORT=7860
EXPOSE 7860

CMD ["npm", "start"]
