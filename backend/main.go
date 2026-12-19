package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"amazon-binary-search-aka/dataset"
	"amazon-binary-search-aka/handlers"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	dataDir := findDataDir()
	store := dataset.NewStore(dataDir)

	if csvPath, size := store.DetectLocalCSV(); csvPath != "" {
		log.Printf("Menemukan CSV Kaggle lokal: %s (%.2f MB)", csvPath, float64(size)/(1024*1024))
		loadLimit := 100000
		if mr := os.Getenv("MAX_ROWS"); mr != "" {
			if parsed, err := strconv.Atoi(mr); err == nil && parsed >= 0 {
				loadLimit = parsed
			}
		}
		st, err := store.LoadCSVFile(csvPath, loadLimit, "price")
		if err != nil {
			log.Printf("Gagal memuat CSV lokal: %v", err)
		} else {
			log.Printf("Berhasil memuat %d produk Kaggle dan menjalankan benchmark sorting (%.1f ms)", st.TotalProducts, st.LoadTimeMs)
		}
	} else {
		log.Printf("amazon_products.csv belum ditemukan di folder data/. Dataset menunggu unggahan pengguna.")
	}

	mux := http.NewServeMux()
	api := handlers.NewServer(store)
	api.RegisterRoutes(mux)

	distDir := findFrontendDist()
	if distDir != "" {
		log.Printf("Menyajikan frontend React dari: %s", distDir)
		fs := http.FileServer(http.Dir(distDir))
		mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
			path := filepath.Join(distDir, filepath.Clean(r.URL.Path))
			if info, err := os.Stat(path); err == nil && !info.IsDir() {
				fs.ServeHTTP(w, r)
				return
			}
			http.ServeFile(w, r, filepath.Join(distDir, "index.html"))
		})
	} else {
		mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
			fmt.Fprintf(w, "Amazon Binary Search AKA Backend berjalan di port %s.\nGunakan frontend Vite (http://localhost:5173) atau jalankan build.bat untuk build penuh.\n", port)
		})
	}

	addr := ":" + port
	log.Printf("Server API aktif di http://localhost:%s", port)
	server := &http.Server{
		Addr:              addr,
		Handler:           handlers.WithCORS(mux),
		ReadHeaderTimeout: 15 * time.Second,
		ReadTimeout:       30 * time.Minute,
		WriteTimeout:      30 * time.Minute,
		IdleTimeout:       60 * time.Second,
	}
	if err := server.ListenAndServe(); err != nil {
		log.Fatalf("Server berhenti: %v", err)
	}
}

func findDataDir() string {
	if dataDir := strings.TrimSpace(os.Getenv("DATA_DIR")); dataDir != "" {
		return dataDir
	}
	candidates := []string{
		filepath.Join("/opt", "amazon-search", "data"),
		filepath.Join(".", "data"),
		filepath.Join("..", "data"),
	}
	for _, c := range candidates {
		if info, err := os.Stat(c); err == nil && info.IsDir() {
			return c
		}
	}
	return filepath.Join(".", "data")
}

func findFrontendDist() string {
	candidates := []string{
		filepath.Join(".", "dist"),
		filepath.Join("..", "frontend", "dist"),
		filepath.Join(".", "frontend", "dist"),
	}
	for _, c := range candidates {
		idx := filepath.Join(c, "index.html")
		if info, err := os.Stat(idx); err == nil && !info.IsDir() {
			abs, _ := filepath.Abs(c)
			if abs != "" {
				return abs
			}
			return c
		}
	}
	return ""
}
