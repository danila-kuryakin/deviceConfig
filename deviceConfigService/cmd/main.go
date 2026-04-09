package main

import (
	"deviceConfigService/internal/config"
	"deviceConfigService/internal/logger"
	"deviceConfigService/internal/repository/postgres"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"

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

	config.LoadEnv("config/.env")
	cfg := config.LoadConfig("config/config.yml")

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

	repo := repository.NewRepository(db)
	services := service.NewService(repo)
	handlers := handler.NewHandler(services)

	router := handlers.InitRoutes()

	logger.Log.Println(fmt.Sprintf("server started :%s", cfg.Server.Port.Rest))
	if err := http.ListenAndServe(fmt.Sprintf(":%s", cfg.Server.Port.Rest), router); err != nil {
		logger.Log.Println(fmt.Sprintf("Server error: %v", err))
	}

}
