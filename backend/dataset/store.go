package dataset

import (
	"bufio"
	"encoding/csv"
	"fmt"
	"io"
	"math"
	"math/rand"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"amazon-binary-search-aka/algorithms"
	"amazon-binary-search-aka/models"
)

type Store struct {
	mu           sync.RWMutex
	rawSample    []models.Product
	byPrice      []models.Product
	byStars      []models.Product
	byReviews    []models.Product
	byTitle      []models.Product
	status       models.DatasetStatus
	csvSearchDir string
}

func NewStore(csvSearchDir string) *Store {
	return &Store{
		csvSearchDir: csvSearchDir,
	}
}

func (s *Store) DetectLocalCSV() (string, int64) {
	candidates := []string{
		filepath.Join(s.csvSearchDir, "amazon_products.csv"),
		filepath.Join(".", "data", "amazon_products.csv"),
		filepath.Join("..", "data", "amazon_products.csv"),
		filepath.Join(".", "amazon_products.csv"),
		"/opt/amazon-search/data/amazon_products.csv",
		"/opt/amazon-search/amazon_products.csv",
	}
	for _, p := range candidates {
		if info, err := os.Stat(p); err == nil && !info.IsDir() {
			abs, _ := filepath.Abs(p)
			if abs == "" {
				abs = p
			}
			return abs, info.Size()
		}
	}
	return "", 0
}

func (s *Store) Status() models.DatasetStatus {
	s.mu.RLock()
	defer s.mu.RUnlock()
	st := s.status
	csvPath, csvSize := s.DetectLocalCSV()
	st.DetectedCSVPath = csvPath
	st.DetectedCSVSize = csvSize
	return st
}

func (s *Store) GetSorted(field string) []models.Product {
	s.mu.RLock()
	defer s.mu.RUnlock()
	switch strings.ToLower(strings.TrimSpace(field)) {
	case "stars", "rating":
		return s.byStars
	case "reviews":
		return s.byReviews
	case "title", "name":
		return s.byTitle
	default:
		return s.byPrice
	}
}

func (s *Store) GetRawSample() []models.Product {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.rawSample
}

func (s *Store) LoadSample(count int, benchField string) (models.DatasetStatus, error) {
	if count <= 0 {
		count = 25000
	}
	if count > 250000 {
		count = 250000
	}
	start := time.Now()
	products := GenerateSampleProducts(count)
	return s.ingestProducts(products, "Data Simulasi (Skema Kaggle Amazon 2023)", "built-in-generator", benchField, start), nil
}

func (s *Store) LoadCSVFile(csvPath string, maxRows int, benchField string) (models.DatasetStatus, error) {
	start := time.Now()
	f, err := os.Open(csvPath)
	if err != nil {
		return models.DatasetStatus{}, fmt.Errorf("gagal membuka file CSV '%s': %w", csvPath, err)
	}
	defer f.Close()

	catMap := loadCategoriesMap(filepath.Join(filepath.Dir(csvPath), "amazon_categories.csv"))

	products, err := parseAmazonCSV(f, catMap, maxRows)
	if err != nil {
		return models.DatasetStatus{}, err
	}
	if len(products) == 0 {
		return models.DatasetStatus{}, fmt.Errorf("file CSV '%s' tidak memiliki baris data produk yang valid", csvPath)
	}
	absPath, _ := filepath.Abs(csvPath)
	if absPath == "" {
		absPath = csvPath
	}
	return s.ingestProducts(products, "Dataset Kaggle (amazon_products.csv)", absPath, benchField, start), nil
}

func (s *Store) LoadCSVReader(r io.Reader, filename string, maxRows int, benchField string) (models.DatasetStatus, error) {
	start := time.Now()
	products, err := parseAmazonCSV(r, nil, maxRows)
	if err != nil {
		return models.DatasetStatus{}, err
	}
	if len(products) == 0 {
		return models.DatasetStatus{}, fmt.Errorf("file upload '%s' tidak memiliki baris data produk yang valid", filename)
	}
	return s.ingestProducts(products, "Upload CSV ("+filename+")", filename, benchField, start), nil
}

func (s *Store) ingestProducts(products []models.Product, source, filePath, benchField string, start time.Time) models.DatasetStatus {
	if benchField == "" {
		benchField = "price"
	}

	rawCap := len(products)
	if rawCap > 100000 {
		rawCap = 100000
	}
	rawSample := make([]models.Product, rawCap)
	copy(rawSample, products[:rawCap])

	fields := []struct {
		key   string
		label string
	}{
		{"price", "Harga (Price)"},
		{"stars", "Rating (Stars)"},
		{"reviews", "Ulasan (Reviews)"},
		{"title", "Nama Produk (Title)"},
	}

	fieldTimings := make([]models.SortFieldTiming, 0, len(fields))
	var byPrice, byStars, byReviews, byTitle []models.Product

	for _, f := range fields {
		sortedIter, iterStats := algorithms.MergeSortIterative(products, f.key)

		var recMs float64
		benchCount := len(products)
		if len(products) <= 100000 {
			_, recStats := algorithms.MergeSortRecursive(products, f.key)
			recMs = recStats.DurationMs
		} else {
			benchCount = len(rawSample)
			_, iterSubStats := algorithms.MergeSortIterative(rawSample, f.key)
			_, recSubStats := algorithms.MergeSortRecursive(rawSample, f.key)
			iterStats.DurationMs = iterSubStats.DurationMs
			recMs = recSubStats.DurationMs
		}

		fieldTimings = append(fieldTimings, models.SortFieldTiming{
			Field:       f.key,
			Label:       f.label,
			IterativeMs: round2(iterStats.DurationMs),
			RecursiveMs: round2(recMs),
			Count:       benchCount,
		})

		switch f.key {
		case "price":
			byPrice = sortedIter
		case "stars":
			byStars = sortedIter
		case "reviews":
			byReviews = sortedIter
		case "title":
			byTitle = sortedIter
		}
	}

	sortBench := algorithms.RunSortBenchmark(rawSample, benchField, nil)
	sortBench.TotalLoaded = len(products)
	sortBench.FieldTimings = fieldTimings

	minPrice, maxPrice, sumStars := 0.0, 0.0, 0.0
	priceSet := make(map[int]struct{})
	starSet := make(map[int]struct{})
	catSet := make(map[int]struct{})

	for i, p := range products {
		if i == 0 || p.Price < minPrice {
			minPrice = p.Price
		}
		if i == 0 || p.Price > maxPrice {
			maxPrice = p.Price
		}
		sumStars += p.Stars
		priceSet[int(math.Round(p.Price*100))] = struct{}{}
		starSet[int(math.Round(p.Stars*10))] = struct{}{}
		catSet[p.CategoryID] = struct{}{}
	}
	avgStars := 0.0
	if len(products) > 0 {
		avgStars = sumStars / float64(len(products))
	}

	loadMs := float64(time.Since(start).Nanoseconds()) / 1e6
	status := models.DatasetStatus{
		Loaded:          true,
		Source:          source,
		FilePath:        filePath,
		TotalProducts:   len(products),
		UniquePrices:    len(priceSet),
		UniqueStars:     len(starSet),
		MinPrice:        round2(minPrice),
		MaxPrice:        round2(maxPrice),
		AvgStars:        round2(avgStars),
		CategoriesCount: len(catSet),
		LoadTimeMs:      round2(loadMs),
		SortBenchmark:   &sortBench,
		LoadedAt:        time.Now().Format(time.RFC3339),
	}

	s.mu.Lock()
	s.rawSample = rawSample
	s.byPrice = byPrice
	s.byStars = byStars
	s.byReviews = byReviews
	s.byTitle = byTitle
	s.status = status
	s.mu.Unlock()

	csvPath, csvSize := s.DetectLocalCSV()
	status.DetectedCSVPath = csvPath
	status.DetectedCSVSize = csvSize
	return status
}

func (s *Store) UpdateSortBenchmark(res models.SortBenchmarkResult) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.status.SortBenchmark != nil && len(res.FieldTimings) == 0 {
		res.FieldTimings = s.status.SortBenchmark.FieldTimings
	}
	res.TotalLoaded = s.status.TotalProducts
	s.status.SortBenchmark = &res
}

func loadCategoriesMap(path string) map[int]string {
	f, err := os.Open(path)
	if err != nil {
		return nil
	}
	defer f.Close()
	r := csv.NewReader(f)
	header, err := r.Read()
	if err != nil || len(header) < 2 {
		return nil
	}
	cats := make(map[int]string)
	for {
		rec, err := r.Read()
		if err != nil {
			break
		}
		if len(rec) >= 2 {
			id, err := strconv.Atoi(strings.TrimSpace(rec[0]))
			if err == nil {
				cats[id] = strings.TrimSpace(rec[1])
			}
		}
	}
	return cats
}

func parseAmazonCSV(src io.Reader, catMap map[int]string, maxRows int) ([]models.Product, error) {
	br := bufio.NewReaderSize(src, 1<<20)
	reader := csv.NewReader(br)
	reader.FieldsPerRecord = -1
	reader.LazyQuotes = true

	header, err := reader.Read()
	if err != nil {
		return nil, fmt.Errorf("gagal membaca header CSV: %w", err)
	}

	col := make(map[string]int, len(header))
	for i, h := range header {
		clean := strings.TrimPrefix(strings.TrimSpace(h), "\ufeff")
		col[strings.ToLower(clean)] = i
	}

	get := func(rec []string, name string) string {
		idx, ok := col[name]
		if !ok || idx >= len(rec) {
			return ""
		}
		return strings.TrimSpace(rec[idx])
	}

	if _, hasTitle := col["title"]; !hasTitle {
		return nil, fmt.Errorf("format CSV tidak sesuai: kolom 'title' tidak ditemukan. Pastikan menggunakan amazon_products.csv dari Kaggle")
	}

	initialCap := 16384
	if maxRows > 0 && maxRows < 1000000 {
		initialCap = maxRows
	}
	products := make([]models.Product, 0, initialCap)

	for {
		if maxRows > 0 && len(products) >= maxRows {
			break
		}
		rec, err := reader.Read()
		if err == io.EOF {
			break
		}
		if err != nil {

			continue
		}

		title := get(rec, "title")
		if title == "" {
			continue
		}

		price, _ := strconv.ParseFloat(strings.ReplaceAll(strings.TrimPrefix(get(rec, "price"), "$"), ",", ""), 64)
		listPrice, _ := strconv.ParseFloat(strings.ReplaceAll(strings.TrimPrefix(get(rec, "listprice"), "$"), ",", ""), 64)
		stars, _ := strconv.ParseFloat(get(rec, "stars"), 64)
		reviews, _ := strconv.Atoi(strings.ReplaceAll(get(rec, "reviews"), ",", ""))
		catID, _ := strconv.Atoi(get(rec, "category_id"))
		bought, _ := strconv.Atoi(strings.ReplaceAll(get(rec, "boughtinlastmonth"), ",", ""))
		bestStr := strings.ToLower(get(rec, "isbestseller"))
		isBest := bestStr == "true" || bestStr == "1" || bestStr == "yes"

		catName := ""
		if catMap != nil {
			if name, ok := catMap[catID]; ok {
				catName = name
			}
		}
		if catName == "" && catID > 0 {
			catName = fmt.Sprintf("Category #%d", catID)
		}

		products = append(products, models.Product{
			ASIN:              get(rec, "asin"),
			Title:             title,
			ImgURL:            get(rec, "imgurl"),
			ProductURL:        get(rec, "producturl"),
			Stars:             stars,
			Reviews:           reviews,
			Price:             price,
			ListPrice:         listPrice,
			CategoryID:        catID,
			Category:          catName,
			IsBestSeller:      isBest,
			BoughtInLastMonth: bought,
		})
	}

	return products, nil
}

func GenerateSampleProducts(count int) []models.Product {
	rng := rand.New(rand.NewSource(20261219))

	type catDef struct {
		id       int
		name     string
		brands   []string
		nouns    []string
		minPrice float64
		maxPrice float64
	}

	categories := []catDef{
		{1, "Electronics", []string{"Sony", "Samsung", "Anker", "Logitech", "JBL", "Apple", "Lenovo", "HP", "ASUS"}, []string{"Wireless Headphones", "Bluetooth Speaker", "USB-C Charger", "Mechanical Keyboard", "Gaming Mouse", "4K Monitor", "Noise Cancelling Earbuds", "Power Bank 20000mAh", "Webcam HD"}, 12.99, 699.99},
		{2, "Computers & Accessories", []string{"SanDisk", "WD", "Crucial", "TP-Link", "Dell", "Acer", "Razer", "Corsair"}, []string{"NVMe SSD 1TB", "WiFi 6 Router", "DDR5 RAM 16GB", "Laptop Cooling Pad", "External Hard Drive", "HDMI 2.1 Cable", "USB Hub 7-Port", "Ergonomic Desk Mat"}, 9.99, 449.99},
		{3, "Home & Kitchen", []string{"Instant Pot", "Ninja", "KitchenAid", "Keurig", "Philips", "Cuisinart", "Oxo", "Brondell"}, []string{"Air Fryer 5Qt", "Espresso Coffee Maker", "Stainless Steel Kettle", "Nonstick Frying Pan", "Stand Mixer", "Air Purifier HEPA", "Vacuum Insulated Tumbler", "Ceramic Knife Set"}, 11.50, 349.99},
		{4, "Sports & Outdoors", []string{"Under Armour", "Nike", "Adidas", "YETI", "Coleman", "Garmin", "Bowflex", "Fitbit"}, []string{"Insulated Water Bottle", "Yoga Mat Extra Thick", "Adjustable Dumbbells", "GPS Running Watch", "Camping Tent 4-Person", "Resistance Bands Set", "Trail Running Shoes", "Polarized Sunglasses"}, 8.99, 299.99},
		{5, "Beauty & Personal Care", []string{"CeraVe", "Neutrogena", "La Roche-Posay", "Oral-B", "Dyson", "Olaplex", "The Ordinary", "Nivea"}, []string{"Moisturizing Cream", "Electric Toothbrush", "SPF 50 Sunscreen", "Vitamin C Serum", "Hydrating Facial Cleanser", "Hair Dryer Ionic", "Repair Shampoo", "Lip Sleeping Mask"}, 5.49, 189.99},
		{6, "Books", []string{"Penguin", "O'Reilly", "MIT Press", "HarperCollins", "Wiley", "Manning", "No Starch", "Pearson"}, []string{"Introduction to Algorithms", "Designing Data-Intensive Apps", "Clean Code Handbook", "System Design Interview", "Go Programming Blueprint", "React Patterns Guide", "Deep Learning Basics", "Discrete Mathematics"}, 14.99, 89.99},
		{7, "Toys & Games", []string{"LEGO", "Hasbro", "Mattel", "Ravensburger", "Nintendo", "Fisher-Price", "Bandai"}, []string{"Building Blocks Set", "Strategy Board Game", "1000-Piece Jigsaw Puzzle", "Remote Control Car", "STEM Robotics Kit", "Card Game Family Edition", "Plush Collectible"}, 6.99, 159.99},
		{8, "Office Products", []string{"Pilot", "Moleskine", "Sharpie", "3M", "Brother", "Epson", "Steelcase", "Fellowes"}, []string{"Gel Ink Pens 12-Pack", "Hardcover Notebook", "Label Maker Portable", "Monitor Riser Stand", "Desk Organizer Mesh", "Paper Shredder", "Whiteboard Magnetic"}, 4.99, 249.99},
		{9, "Clothing & Shoes", []string{"Levi's", "Champion", "Columbia", "Carhartt", "Patagonia", "Vans", "Brooks"}, []string{"Cotton Hoodie Unisex", "Waterproof Rain Jacket", "Slim Fit Jeans", "Running Sneakers", "Merino Wool Socks", "Canvas Backpack", "Breathable Polo Shirt"}, 12.99, 179.99},
		{10, "Pet Supplies", []string{"Purina", "KONG", "Furminator", "Blue Buffalo", "PetSafe", "YETI"}, []string{"Orthopedic Dog Bed", "Interactive Cat Toy", "Deshedding Brush", "Automatic Water Fountain", "Grain-Free Dog Treats", "Heavy Duty Leash"}, 7.99, 119.99},
		{11, "Tools & Home Improvement", []string{"DeWalt", "Bosch", "Makita", "Milwaukee", "Stanley", "Black+Decker"}, []string{"Cordless Drill Kit", "Laser Level Self-Leveling", "LED Work Light", "Precision Screwdriver Set", "Tape Measure 25ft", "Smart Dimmer Switch"}, 9.99, 279.99},
		{12, "Cell Phones & Accessories", []string{"Spigen", "OtterBox", "Belkin", "ESR", "Mophie", "Baseus"}, []string{"MagSafe Phone Case", "Tempered Glass Protector", "Wireless Charging Pad", "Car Phone Mount", "Braided USB-C Cable 6ft", "Ring Light Tripod"}, 6.49, 129.99},
	}

	adjectives := []string{"Pro", "Max", "Ultra", "Lite", "Plus", "2026 Edition", "Classic", "Compact", "Heavy Duty", "Smart", "Premium", "Essential"}
	colors := []string{"Black", "White", "Silver", "Space Gray", "Navy Blue", "Graphite", "Midnight", "Titanium"}
	starChoices := []float64{5.0, 4.9, 4.8, 4.7, 4.6, 4.5, 4.4, 4.3, 4.2, 4.1, 4.0, 3.8, 3.5, 3.2, 3.0, 2.5, 2.0, 1.5, 1.0}
	starWeights := []int{6, 10, 12, 13, 14, 12, 9, 6, 4, 3, 3, 2, 1, 1, 1, 1, 1, 0, 1}
	starPool := make([]float64, 0, 100)
	for i, w := range starWeights {
		for j := 0; j < w; j++ {
			starPool = append(starPool, starChoices[i])
		}
	}

	products := make([]models.Product, count)
	for i := 0; i < count; i++ {
		cat := categories[rng.Intn(len(categories))]
		brand := cat.brands[rng.Intn(len(cat.brands))]
		noun := cat.nouns[rng.Intn(len(cat.nouns))]
		adj := adjectives[rng.Intn(len(adjectives))]
		col := colors[rng.Intn(len(colors))]

		title := fmt.Sprintf("%s %s %s - %s", brand, noun, adj, col)
		if rng.Intn(3) == 0 {
			title = fmt.Sprintf("%s %s (%s, Gen %d)", brand, noun, col, 2+rng.Intn(5))
		}

		u := rng.Float64()
		price := cat.minPrice + (cat.maxPrice-cat.minPrice)*(u*u*0.75+u*0.25)
		price = math.Round(price*100) / 100

		if rng.Intn(5) < 2 {
			endings := []float64{0.00, 0.49, 0.99}
			price = math.Floor(price) + endings[rng.Intn(len(endings))]
		}

		listPrice := price
		if rng.Intn(10) < 4 {
			listPrice = round2(price * (1.1 + rng.Float64()*0.35))
		}

		stars := starPool[rng.Intn(len(starPool))]

		revScale := rng.Float64()
		reviews := int(math.Pow(revScale, 3.2) * 85000)
		if reviews < 1 {
			reviews = rng.Intn(25)
		}

		bought := int(math.Pow(rng.Float64(), 2.8) * 15000)
		bought = (bought / 50) * 50

		asin := fmt.Sprintf("B0%08X", 0x10000000+i*7)
		products[i] = models.Product{
			ASIN:              asin,
			Title:             title,
			ImgURL:            "",
			ProductURL:        "https://www.amazon.com/dp/" + asin,
			Stars:             stars,
			Reviews:           reviews,
			Price:             price,
			ListPrice:         listPrice,
			CategoryID:        cat.id,
			Category:          cat.name,
			IsBestSeller:      stars >= 4.6 && reviews > 5000 && rng.Intn(5) == 0,
			BoughtInLastMonth: bought,
		}
	}

	return products
}

func round2(v float64) float64 {
	return math.Round(v*100) / 100
}
