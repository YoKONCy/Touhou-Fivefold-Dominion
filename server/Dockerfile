# 多阶段构建极简 Go 联机服务端镜像（最终体积约 10MB）
FROM golang:1.24-alpine AS builder
WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/touhou-h4-server ./cmd/server

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=builder /out/touhou-h4-server /app/touhou-h4-server

ENV ADDR=:8787
EXPOSE 8787

ENTRYPOINT ["/app/touhou-h4-server"]
