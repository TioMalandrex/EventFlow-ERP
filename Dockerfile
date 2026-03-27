FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json .npmrc* ./
RUN npm ci
COPY . .
RUN npx prisma generate
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
EXPOSE 3000
RUN chmod +x start.sh
CMD ["sh", "start.sh"]
