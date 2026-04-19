package config

import (
	"bufio"
	"deviceConfigService/internal/logger"
	"os"
	"strings"

	"gopkg.in/yaml.v2"
)

type Config struct {
	Server   ServerConfig   `yaml:"server"`
	Database DatabaseConfig `yaml:"database"`
}

type ServerConfig struct {
	Port Ports `yaml:"port"`
}

type Ports struct {
	Rest string `yaml:"rest"`
}
type DatabaseConfig struct {
	Host    string `yaml:"host"`
	Port    int    `yaml:"port"`
	Name    string `yaml:"dbname"`
	SSLMode string `yaml:"sslmode"`
}

// LoadConfig загружает конфигурацию из YAML файла
func LoadConfig(path string) *Config {
	file, err := os.ReadFile(path)
	if err != nil {
		logger.Log.Println(err)
	}

	var cfg Config
	if err := yaml.Unmarshal(file, &cfg); err != nil {
		logger.Log.Println(err)
	}

	return &cfg
}

// LoadEnv загружает .env.example файл в окружение. Строки .env.example файла:
// POSTGRES_USER - Имя пользователя
// POSTGRES_PASSWORD - Пароль
func LoadEnv(path string) {
	file, err := os.Open(path)
	if err != nil {
		logger.Log.Println(err)
	}
	defer func(file *os.File) {
		err := file.Close()
		if err != nil {
			logger.Log.Printf("error closing file: %v", err)
		}
	}(file)

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())

		// пропускаем комментарии и пустые строки
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		parts := strings.SplitN(line, "=", 2)
		if len(parts) != 2 {
			continue
		}

		key := strings.TrimSpace(parts[0])
		value := strings.TrimSpace(parts[1])

		err := os.Setenv(key, value)
		if err != nil {
			logger.Log.Printf("Failed to set env var: %s=%s", key, value)
			return
		}
	}
}
