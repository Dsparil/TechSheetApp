FROM node:20-alpine

WORKDIR /app

# Quelques outils utiles
RUN apk add --no-cache bash git

# 💡 On installe ngrok pour que Expo puisse utiliser les tunnels sans poser de question
RUN npm install -g @expo/ngrok@^4.1.0

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 19000 19001 19002

CMD ["npm", "start"]
