package handlers

import (
	"encoding/json"
	"math"
	"net/http"
	"os"
	"strconv"
	"strings"

	"amazon-binary-search-aka/algorithms"
	"amazon-binary-search-aka/dataset"
	"amazon-binary-search-aka/models"
)

type Server struct {
	Store *dataset.Store
}

func NewServer(store *dataset.Store) *Server {
	return &Server{Store: store}
}

func WithCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		allowedOrigins := strings.TrimSpace(os.Getenv("CORS_ALLOWED_ORIGINS"))
		if allowedOrigins == "" {
			allowedOrigins = "http://localhost:5173,http://127.0.0.1:5173"
		}
		origin := strings.TrimSpace(r.Header.Get("Origin"))
		for _, allowed := range strings.Split(allowedOrigins, ",") {
			if strings.EqualFold(strings.TrimSpace(allowed), origin) {
				w.Header().Set("Access-Control-Allow-Origin", origin)
				w.Header().Add("Vary", "Origin")
				break
			}
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func (s *Server) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("/api/health", s.handleHealth)
	mux.HandleFunc("/api/status", s.handleStatus)
	mux.HandleFunc("/api/dataset/load", s.handleLoadDataset)
	mux.HandleFunc("/api/dataset/upload", s.handleUploadDataset)
	mux.HandleFunc("/api/products", s.handleProducts)
	mux.HandleFunc("/api/search", s.handleSearch)
	mux.HandleFunc("/api/benchmark/search", s.handleSearchBenchmark)
	mux.HandleFunc("/api/benchmark/sort", s.handleSortBenchmark)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "ok",
		"service": "amazon-binary-search-aka-backend",
	})
}

func (s *Server) handleStatus(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, s.Store.Status())
}

func (s *Server) handleLoadDataset(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "gunakan metode POST")
		return
	}
	var req models.LoadDatasetRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid: "+err.Error())
		return
	}
	if req.Field == "" {
		req.Field = "price"
	}

	var (
		st  models.DatasetStatus
		err error
	)
	switch strings.ToLower(strings.TrimSpace(req.Source)) {
	case "local", "csv":
		path := strings.TrimSpace(req.Path)
		if path == "" {
			detected, _ := s.Store.DetectLocalCSV()
			path = detected
		}
		if path == "" {
			writeError(w, http.StatusBadRequest, "file amazon_products.csv tidak ditemukan; letakkan di folder data/ atau isi path file CSV lengkap")
			return
		}
		st, err = s.Store.LoadCSVFile(path, req.MaxRows, req.Field)
	case "sample":
		writeError(w, http.StatusBadRequest, "data contoh dinonaktifkan; unggah file amazon_products.csv")
		return
	default:
		writeError(w, http.StatusBadRequest, "sumber dataset tidak valid")
		return
	}

	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, st)
}

func (s *Server) handleUploadDataset(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "gunakan metode POST")
		return
	}

	if err := r.ParseMultipartForm(32 << 20); err != nil {
		writeError(w, http.StatusBadRequest, "gagal memproses file upload: "+err.Error())
		return
	}
	file, header, err := r.FormFile("file")
	if err != nil {
		writeError(w, http.StatusBadRequest, "field multipart 'file' wajib diisi")
		return
	}
	defer file.Close()

	maxRows := 0
	if mr := strings.TrimSpace(r.FormValue("maxRows")); mr != "" {
		if parsed, convErr := strconv.Atoi(mr); convErr == nil && parsed >= 0 {
			maxRows = parsed
		}
	}
	field := strings.TrimSpace(r.FormValue("field"))
	if field == "" {
		field = "price"
	}

	st, err := s.Store.LoadCSVReader(file, header.Filename, maxRows, field)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, st)
}

func (s *Server) handleProducts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	sortBy := q.Get("sortBy")
	if sortBy == "" {
		sortBy = "price"
	}
	order := strings.ToLower(q.Get("order"))
	if order != "desc" {
		order = "asc"
	}
	page, _ := strconv.Atoi(q.Get("page"))
	if page <= 0 {
		page = 1
	}
	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	minReviews, _ := strconv.Atoi(q.Get("minReviews"))

	sorted := s.Store.GetSorted(sortBy)
	if len(sorted) == 0 {
		writeJSON(w, http.StatusOK, models.ProductsPageResponse{
			SortBy: sortBy, Order: order, Page: page, Limit: limit, Items: []models.Product{},
		})
		return
	}

	if minReviews <= 0 {
		total := len(sorted)
		totalPages := int(math.Ceil(float64(total) / float64(limit)))
		if page > totalPages {
			page = totalPages
		}
		startIdx := (page - 1) * limit
		items := make([]models.Product, 0, limit)
		if order == "asc" {
			endIdx := startIdx + limit
			if endIdx > total {
				endIdx = total
			}
			items = append(items, sorted[startIdx:endIdx]...)
		} else {
			for i := 0; i < limit; i++ {
				idx := total - 1 - (startIdx + i)
				if idx < 0 {
					break
				}
				items = append(items, sorted[idx])
			}
		}
		writeJSON(w, http.StatusOK, models.ProductsPageResponse{
			SortBy:     sortBy,
			Order:      order,
			Page:       page,
			Limit:      limit,
			Total:      total,
			TotalPages: totalPages,
			Items:      items,
		})
		return
	}

	filtered := make([]models.Product, 0, 1024)
	if order == "asc" {
		for _, p := range sorted {
			if p.Reviews >= minReviews {
				filtered = append(filtered, p)
			}
		}
	} else {
		for i := len(sorted) - 1; i >= 0; i-- {
			if sorted[i].Reviews >= minReviews {
				filtered = append(filtered, sorted[i])
			}
		}
	}
	total := len(filtered)
	totalPages := 1
	if total > 0 {
		totalPages = int(math.Ceil(float64(total) / float64(limit)))
	}
	if page > totalPages {
		page = totalPages
	}
	startIdx := (page - 1) * limit
	endIdx := startIdx + limit
	if endIdx > total {
		endIdx = total
	}
	items := []models.Product{}
	if startIdx < total {
		items = filtered[startIdx:endIdx]
	}

	writeJSON(w, http.StatusOK, models.ProductsPageResponse{
		SortBy:     sortBy,
		Order:      order,
		Page:       page,
		Limit:      limit,
		Total:      total,
		TotalPages: totalPages,
		Items:      items,
	})
}

func (s *Server) handleSearch(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "gunakan metode POST")
		return
	}
	var req models.SearchRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid: "+err.Error())
		return
	}
	sorted := s.Store.GetSorted(req.Field)
	if len(sorted) == 0 {
		writeError(w, http.StatusBadRequest, "dataset belum dimuat")
		return
	}
	resp, err := algorithms.ExecuteSearch(sorted, req)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func (s *Server) handleSearchBenchmark(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "gunakan metode POST")
		return
	}
	var req models.SearchBenchmarkRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid: "+err.Error())
		return
	}
	sorted := s.Store.GetSorted(req.Field)
	if len(sorted) == 0 {
		writeError(w, http.StatusBadRequest, "dataset belum dimuat")
		return
	}
	resp := algorithms.RunSearchBenchmark(sorted, req)
	writeJSON(w, http.StatusOK, resp)
}

func (s *Server) handleSortBenchmark(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeError(w, http.StatusMethodNotAllowed, "gunakan metode POST")
		return
	}
	var req models.SortBenchmarkRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid: "+err.Error())
		return
	}
	raw := s.Store.GetRawSample()
	if len(raw) == 0 {
		writeError(w, http.StatusBadRequest, "dataset belum dimuat")
		return
	}
	res := algorithms.RunSortBenchmark(raw, req.Field, req.InputSizes)
	s.Store.UpdateSortBenchmark(res)
	writeJSON(w, http.StatusOK, res)
}
