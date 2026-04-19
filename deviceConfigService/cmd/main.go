package main

import (
	"context"
	"deviceConfigService/internal/config"
	"deviceConfigService/internal/logger"
	"deviceConfigService/internal/repository/postgres"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	_ "github.com/lib/pq"

	"deviceConfigService/internal/handler"
	"deviceConfigService/internal/repository"
	"deviceConfigService/internal/service"
)

func main() {
	file, err := logger.Init()
	if err != nil {
		log.Fatal(err)
	}
	defer func(file *os.File) {
		err := file.Close()
		if err != nil {
			log.Fatal(err)
		}
	}(file)

	config.LoadEnv("./config/.env.example")
	cfg := config.LoadConfig("./config/config.yml")

	// Конфигурация и подключение к PostgreSQL по настройкам файлов конфигурации
	postgresConf := postgres.PostgresConfig{
		Username: os.Getenv("DB_USER"),
		Password: os.Getenv("DB_PASSWORD"),
		Host:     cfg.Database.Host,
		Port:     strconv.Itoa(cfg.Database.Port),
		Name:     cfg.Database.Name,
		SSLMode:  cfg.Database.SSLMode,
	}
	db := postgres.NewPostgresDB(postgresConf)

	// Инициализация слоев
	repo := repository.NewRepository(db)
	services := service.NewService(repo)
	handlers := handler.NewHandler(services)

	// Создание сервера и инициализация роутов
	srv := &http.Server{Addr: fmt.Sprintf(":%s", cfg.Server.Port.Rest)}
	srv.Handler = handlers.InitRoutes()
	// Запуск сервера
	go func() {
		logger.Log.Println(fmt.Sprintf("server started :%s", cfg.Server.Port.Rest))
		if err := srv.ListenAndServe(); err != nil {
			logger.Log.Println(fmt.Sprintf("Server error: %v", err))
		}
	}()

	// Это конструкция ждёт нажатия Ctrl+C
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, os.Interrupt, syscall.SIGTERM)
	<-quit

	// Завершение работы сервера, ждёт 20 сек, пока клиент закончит свою работу
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		logger.Log.Fatal("Server stop error:", err)
	}

	logger.Log.Println("Server shutdown successfully")
}
