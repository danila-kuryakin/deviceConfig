package logger

import (
	"fmt"
	"io"
	"log"
	"os"
	"time"
)

var Log *log.Logger

func Init() (*os.File, error) {
	now := time.Now().Format("2006-01-02_15-04-05")
	filename := fmt.Sprintf("app_%s.log", now)

	file, err := os.OpenFile(
		filename,
		os.O_CREATE|os.O_WRONLY|os.O_APPEND,
		0666,
	)
	if err != nil {
		return nil, err
	}

	mw := io.MultiWriter(os.Stdout, file)

	Log = log.New(
		mw,
		"",
		log.LstdFlags|log.Lshortfile,
	)

	Log.Println("logger initialized", filename)

	return file, nil
}
