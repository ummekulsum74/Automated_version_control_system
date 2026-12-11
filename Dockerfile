
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY server.js .
COPY index.html .
COPY style.css .
COPY script.js .

EXPOSE 3000

CMD ["npm", "start"]