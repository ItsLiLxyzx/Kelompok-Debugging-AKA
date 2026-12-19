package models



type Product struct {
	ASIN              string  `json:"asin"`
	Title             string  `json:"title"`
	ImgURL            string  `json:"imgUrl"`
	ProductURL        string  `json:"productURL"`
	Stars             float64 `json:"stars"`
	Reviews           int     `json:"reviews"`
	Price             float64 `json:"price"`
	ListPrice         float64 `json:"listPrice"`
	CategoryID        int     `json:"categoryId"`
	Category          string  `json:"category"`
	IsBestSeller      bool    `json:"isBestSeller"`
	BoughtInLastMonth int     `json:"boughtInLastMonth"`
}


type SortBenchmarkPoint struct {
	InputSize            int     `json:"inputSize"`
	IterativeMs          float64 `json:"iterativeMs"`
	RecursiveMs          float64 `json:"recursiveMs"`
	IterativeComparisons int64   `json:"iterativeComparisons"`
	RecursiveComparisons int64   `json:"recursiveComparisons"`
	IterativeDepth       int     `json:"iterativeDepth"`
	RecursiveDepth       int     `json:"recursiveDepth"`
	Faster               string  `json:"faster"`
	DiffPercent          float64 `json:"diffPercent"`
}


type SortFieldTiming struct {
	Field       string  `json:"field"`
	Label       string  `json:"label"`
	IterativeMs float64 `json:"iterativeMs"`
	RecursiveMs float64 `json:"recursiveMs"`
	Count       int     `json:"count"`
}


type SortBenchmarkResult struct {
	Field        string               `json:"field"`
	Algorithm    string               `json:"algorithm"`
	TotalLoaded  int                  `json:"totalLoaded"`
	Points       []SortBenchmarkPoint `json:"points"`
	FieldTimings []SortFieldTiming    `json:"fieldTimings"`
	RanAt        string               `json:"ranAt"`
}


type DatasetStatus struct {
	Loaded          bool                 `json:"loaded"`
	Source          string               `json:"source"`
	FilePath        string               `json:"filePath"`
	TotalProducts   int                  `json:"totalProducts"`
	UniquePrices    int                  `json:"uniquePrices"`
	UniqueStars     int                  `json:"uniqueStars"`
	MinPrice        float64              `json:"minPrice"`
	MaxPrice        float64              `json:"maxPrice"`
	AvgStars        float64              `json:"avgStars"`
	CategoriesCount int                  `json:"categoriesCount"`
	LoadTimeMs      float64              `json:"loadTimeMs"`
	DetectedCSVPath string               `json:"detectedCsvPath"`
	DetectedCSVSize int64                `json:"detectedCsvSize"`
	SortBenchmark   *SortBenchmarkResult `json:"sortBenchmark"`
	LoadedAt        string               `json:"loadedAt"`
}


type SearchTraceStep struct {
	Step     int    `json:"step"`
	Low      int    `json:"low"`
	Mid      int    `json:"mid"`
	High     int    `json:"high"`
	MidValue string `json:"midValue"`
	MidTitle string `json:"midTitle"`
	Decision string `json:"decision"`
	Depth    int    `json:"depth"`
}


type SingleSearchRun struct {
	Algorithm    string            `json:"algorithm"`
	Found        bool              `json:"found"`
	Index        int               `json:"index"`
	Steps        int               `json:"steps"`
	MaxDepth     int               `json:"maxDepth"`
	DurationNs   float64           `json:"durationNs"`
	DurationUs   float64           `json:"durationUs"`
	SpaceBigO    string            `json:"spaceBigO"`
	TimeBigO     string            `json:"timeBigO"`
	Repeats      int               `json:"repeats"`
	Trace        []SearchTraceStep `json:"trace"`
	MatchedCount int               `json:"matchedCount"`
}


type SearchRequest struct {
	Algorithm  string `json:"algorithm"`  
	Field      string `json:"field"`      
	Query      string `json:"query"`      
	InputSize  int    `json:"inputSize"`  
	MinReviews int    `json:"minReviews"` 
	MatchMode  string `json:"matchMode"`  
	Repeats    int    `json:"repeats"`    
	MaxResults int    `json:"maxResults"` 
}


type SearchResponse struct {
	Field           string           `json:"field"`
	Query           string           `json:"query"`
	InputSize       int              `json:"inputSize"`
	TotalAvailable  int              `json:"totalAvailable"`
	MatchMode       string           `json:"matchMode"`
	MinReviews      int              `json:"minReviews"`
	Iterative       *SingleSearchRun `json:"iterative,omitempty"`
	Recursive       *SingleSearchRun `json:"recursive,omitempty"`
	ComparisonNote  string           `json:"comparisonNote,omitempty"`
	MatchedCount    int              `json:"matchedCount"`
	Results         []Product        `json:"results"`
	FilteredByRev   bool             `json:"filteredByRev"`
}


type SearchBenchmarkRequest struct {
	Field      string `json:"field"`      
	Scenario   string `json:"scenario"`   
	InputSizes []int  `json:"inputSizes"` 
	Repeats    int    `json:"repeats"`    
}


type SearchBenchmarkPoint struct {
	InputSize      int     `json:"inputSize"`
	Scenario       string  `json:"scenario"`
	TargetLabel    string  `json:"targetLabel"`
	TheoreticalLog float64 `json:"theoreticalLog"`
	IterativeSteps int     `json:"iterativeSteps"`
	RecursiveSteps int     `json:"recursiveSteps"`
	RecursiveDepth int     `json:"recursiveDepth"`
	IterativeNs    float64 `json:"iterativeNs"`
	RecursiveNs    float64 `json:"recursiveNs"`
	DiffPercent    float64 `json:"diffPercent"`
	Faster         string  `json:"faster"`
	Found          bool    `json:"found"`
}


type SearchBenchmarkResponse struct {
	Field          string                 `json:"field"`
	Scenario       string                 `json:"scenario"`
	Repeats        int                    `json:"repeats"`
	TotalAvailable int                    `json:"totalAvailable"`
	Points         []SearchBenchmarkPoint `json:"points"`
	Summary        BenchmarkSummary       `json:"summary"`
	RanAt          string                 `json:"ranAt"`
}


type BenchmarkSummary struct {
	IterativeWins   int     `json:"iterativeWins"`
	RecursiveWins   int     `json:"recursiveWins"`
	AvgIterativeNs  float64 `json:"avgIterativeNs"`
	AvgRecursiveNs  float64 `json:"avgRecursiveNs"`
	AvgSpeedupRatio float64 `json:"avgSpeedupRatio"` 
	MaxIterativeNs  float64 `json:"maxIterativeNs"`
	MaxRecursiveNs  float64 `json:"maxRecursiveNs"`
}


type SortBenchmarkRequest struct {
	Field      string `json:"field"`      
	InputSizes []int  `json:"inputSizes"` 
}


type LoadDatasetRequest struct {
	Source  string `json:"source"`  
	Path    string `json:"path"`    
	MaxRows int    `json:"maxRows"` 
	Field   string `json:"field"`   
}


type ProductsPageResponse struct {
	SortBy     string    `json:"sortBy"`
	Order      string    `json:"order"`
	Page       int       `json:"page"`
	Limit      int       `json:"limit"`
	Total      int       `json:"total"`
	TotalPages int       `json:"totalPages"`
	Items      []Product `json:"items"`
}
