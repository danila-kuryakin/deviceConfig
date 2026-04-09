FROM golang:1.25.4-alpine AS builder

WORKDIR /home/src/app/

COPY deviceConfigService/go.mod deviceConfigService/go.sum ./deviceConfigService_run/

WORKDIR /home/src/app/deviceConfigService_run

RUN go mod download

COPY deviceConfigService/ .

EXPOSE 8081
EXPOSE 5432
CMD [ "go", "run", "cmd/main.go" ]