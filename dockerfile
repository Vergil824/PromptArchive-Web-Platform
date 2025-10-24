FROM node:11-slim
RUN [ "npm", "run", "build" ]
FROM python:3
EXPOSE 