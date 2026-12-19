package algorithms

import (
	"fmt"
	"math"
	"strconv"
	"strings"
	"time"

	"amazon-binary-search-aka/models"
)


var benchmarkSink int






func compareAt(p models.Product, field string, numTarget float64, strTarget string, matchMode string) int {
	switch field {
	case "stars", "rating":
		diff := p.Stars - numTarget
		if math.Abs(diff) < 1e-9 {
			return 0
		}
		if diff < 0 {
			return -1
		}
		return 1
	case "reviews":
		t := int(math.Round(numTarget))
		if p.Reviews < t {
			return -1
		}
		if p.Reviews > t {
			return 1
		}
		return 0
	case "title", "name":
		val := strings.ToLower(p.Title)
		if matchMode == "prefix" {
			if strings.HasPrefix(val, strTarget) {
				return 0
			}
		}
		if val < strTarget {
			return -1
		}
		if val > strTarget {
			return 1
		}
		return 0
	default: 
		diff := p.Price - numTarget
		if math.Abs(diff) < 0.005 {
			return 0
		}
		if diff < 0 {
			return -1
		}
		return 1
	}
}

func formatFieldValue(p models.Product, field string) string {
	switch field {
	case "stars", "rating":
		return fmt.Sprintf("%.1f ★ (%d ulasan)", p.Stars, p.Reviews)
	case "reviews":
		return fmt.Sprintf("%d ulasan", p.Reviews)
	case "title", "name":
		if len(p.Title) > 42 {
			return p.Title[:42] + "..."
		}
		return p.Title
	default:
		return fmt.Sprintf("$%.2f", p.Price)
	}
}

func truncateTitle(t string) string {
	if len(t) > 55 {
		return t[:55] + "..."
	}
	return t
}




func BinarySearchIterative(
	sorted []models.Product,
	field string,
	numTarget float64,
	strTarget string,
	matchMode string,
	recordTrace bool,
) (found bool, index int, steps int, trace []models.SearchTraceStep) {
	low := 0
	high := len(sorted) - 1
	index = -1

	for low <= high {
		steps++
		mid := low + (high-low)/2
		cmp := compareAt(sorted[mid], field, numTarget, strTarget, matchMode)

		if cmp == 0 {
			if recordTrace {
				trace = append(trace, models.SearchTraceStep{
					Step:     steps,
					Low:      low,
					Mid:      mid,
					High:     high,
					MidValue: formatFieldValue(sorted[mid], field),
					MidTitle: truncateTitle(sorted[mid].Title),
					Decision: "FOUND",
					Depth:    0,
				})
			}
			return true, mid, steps, trace
		}

		if cmp < 0 {
			if recordTrace && len(trace) < 40 {
				trace = append(trace, models.SearchTraceStep{
					Step:     steps,
					Low:      low,
					Mid:      mid,
					High:     high,
					MidValue: formatFieldValue(sorted[mid], field),
					MidTitle: truncateTitle(sorted[mid].Title),
					Decision: "RIGHT (mid < target)",
					Depth:    0,
				})
			}
			low = mid + 1
		} else {
			if recordTrace && len(trace) < 40 {
				trace = append(trace, models.SearchTraceStep{
					Step:     steps,
					Low:      low,
					Mid:      mid,
					High:     high,
					MidValue: formatFieldValue(sorted[mid], field),
					MidTitle: truncateTitle(sorted[mid].Title),
					Decision: "LEFT (mid > target)",
					Depth:    0,
				})
			}
			high = mid - 1
		}
	}

	return false, -1, steps, trace
}




func BinarySearchRecursive(
	sorted []models.Product,
	field string,
	numTarget float64,
	strTarget string,
	matchMode string,
	recordTrace bool,
) (found bool, index int, steps int, maxDepth int, trace []models.SearchTraceStep) {
	var rec func(low, high, depth int) (bool, int)
	rec = func(low, high, depth int) (bool, int) {
		if low > high {
			return false, -1
		}
		if depth > maxDepth {
			maxDepth = depth
		}
		steps++
		mid := low + (high-low)/2
		cmp := compareAt(sorted[mid], field, numTarget, strTarget, matchMode)

		if cmp == 0 {
			if recordTrace {
				trace = append(trace, models.SearchTraceStep{
					Step:     steps,
					Low:      low,
					Mid:      mid,
					High:     high,
					MidValue: formatFieldValue(sorted[mid], field),
					MidTitle: truncateTitle(sorted[mid].Title),
					Decision: "FOUND",
					Depth:    depth,
				})
			}
			return true, mid
		}

		if cmp < 0 {
			if recordTrace && len(trace) < 40 {
				trace = append(trace, models.SearchTraceStep{
					Step:     steps,
					Low:      low,
					Mid:      mid,
					High:     high,
					MidValue: formatFieldValue(sorted[mid], field),
					MidTitle: truncateTitle(sorted[mid].Title),
					Decision: "RIGHT (mid < target)",
					Depth:    depth,
				})
			}
			return rec(mid+1, high, depth+1)
		}

		if recordTrace && len(trace) < 40 {
			trace = append(trace, models.SearchTraceStep{
				Step:     steps,
				Low:      low,
				Mid:      mid,
				High:     high,
				MidValue: formatFieldValue(sorted[mid], field),
				MidTitle: truncateTitle(sorted[mid].Title),
				Decision: "LEFT (mid > target)",
				Depth:    depth,
			})
		}
		return rec(low, mid-1, depth+1)
	}

	if len(sorted) == 0 {
		return false, -1, 0, 0, nil
	}
	ok, idx := rec(0, len(sorted)-1, 1)
	return ok, idx, steps, maxDepth, trace
}


func ParseSearchTarget(field, query string) (numTarget float64, strTarget string, err error) {
	q := strings.TrimSpace(query)
	switch field {
	case "price", "stars", "rating":
		cleaned := strings.ReplaceAll(strings.TrimPrefix(q, "$"), ",", "")
		val, parseErr := strconv.ParseFloat(cleaned, 64)
		if parseErr != nil {
			return 0, "", fmt.Errorf("input '%s' harus berupa angka yang valid untuk pencarian %s", query, field)
		}
		return val, "", nil
	case "reviews":
		cleaned := strings.ReplaceAll(q, ",", "")
		val, parseErr := strconv.ParseFloat(cleaned, 64)
		if parseErr != nil {
			return 0, "", fmt.Errorf("input '%s' harus berupa angka jumlah ulasan", query)
		}
		return val, "", nil
	case "title", "name":
		if q == "" {
			return 0, "", fmt.Errorf("kata kunci nama produk tidak boleh kosong")
		}
		return 0, strings.ToLower(q), nil
	default:
		return 0, "", fmt.Errorf("field pencarian tidak dikenal: %s", field)
	}
}


func findNearestIndex(sorted []models.Product, field string, numTarget float64) int {
	n := len(sorted)
	if n == 0 {
		return -1
	}
	low, high := 0, n-1
	for low < high {
		mid := low + (high-low)/2
		val := numericValue(sorted[mid], field)
		if val < numTarget {
			low = mid + 1
		} else {
			high = mid
		}
	}
	if low > 0 {
		prevDiff := math.Abs(numericValue(sorted[low-1], field) - numTarget)
		currDiff := math.Abs(numericValue(sorted[low], field) - numTarget)
		if prevDiff < currDiff {
			return low - 1
		}
	}
	return low
}

func numericValue(p models.Product, field string) float64 {
	switch field {
	case "stars", "rating":
		return p.Stars
	case "reviews":
		return float64(p.Reviews)
	default:
		return p.Price
	}
}


func CollectMatches(
	sorted []models.Product,
	foundIdx int,
	field string,
	numTarget float64,
	strTarget string,
	matchMode string,
	minReviews int,
	maxResults int,
) (results []models.Product, totalMatched int) {
	if foundIdx < 0 || foundIdx >= len(sorted) {
		return nil, 0
	}
	if maxResults <= 0 {
		maxResults = 50
	}

	if matchMode == "nearest" && field != "title" && field != "name" {
		
		start := foundIdx - 4
		if start < 0 {
			start = 0
		}
		end := foundIdx + 5
		if end >= len(sorted) {
			end = len(sorted) - 1
		}
		for i := start; i <= end; i++ {
			if sorted[i].Reviews >= minReviews {
				totalMatched++
				if len(results) < maxResults {
					results = append(results, sorted[i])
				}
			}
		}
		return results, totalMatched
	}

	
	left := foundIdx
	scanLimit := 50000
	steps := 0
	for left > 0 && steps < scanLimit && compareAt(sorted[left-1], field, numTarget, strTarget, matchMode) == 0 {
		left--
		steps++
	}
	right := foundIdx
	steps = 0
	for right < len(sorted)-1 && steps < scanLimit && compareAt(sorted[right+1], field, numTarget, strTarget, matchMode) == 0 {
		right++
		steps++
	}

	for i := left; i <= right; i++ {
		if sorted[i].Reviews >= minReviews {
			totalMatched++
			if len(results) < maxResults {
				results = append(results, sorted[i])
			}
		}
	}
	return results, totalMatched
}


func ExecuteSearch(sorted []models.Product, req models.SearchRequest) (models.SearchResponse, error) {
	field := normalizeField(req.Field)
	alg := strings.ToLower(strings.TrimSpace(req.Algorithm))
	if alg == "" {
		alg = "both"
	}
	matchMode := strings.ToLower(strings.TrimSpace(req.MatchMode))
	if matchMode == "" {
		if field == "title" {
			matchMode = "prefix"
		} else {
			matchMode = "exact"
		}
	}
	repeats := req.Repeats
	if repeats <= 0 {
		repeats = 1000
	}
	if repeats > 50000 {
		repeats = 50000
	}
	maxResults := req.MaxResults
	if maxResults <= 0 {
		maxResults = 40
	}

	numTarget, strTarget, err := ParseSearchTarget(field, req.Query)
	if err != nil {
		return models.SearchResponse{}, err
	}

	totalAvail := len(sorted)
	inputSize := req.InputSize
	if inputSize <= 0 || inputSize > totalAvail {
		inputSize = totalAvail
	}
	slice := sorted[:inputSize]

	resp := models.SearchResponse{
		Field:          field,
		Query:          req.Query,
		InputSize:      inputSize,
		TotalAvailable: totalAvail,
		MatchMode:      matchMode,
		MinReviews:     req.MinReviews,
		FilteredByRev:  req.MinReviews > 0,
	}

	var matchedIdx = -1
	var matchedFound = false

	if alg == "iterative" || alg == "both" {
		
		found, idx, steps, trace := BinarySearchIterative(slice, field, numTarget, strTarget, matchMode, true)
		
		for w := 0; w < 200; w++ {
			_, ti, _, _ := BinarySearchIterative(slice, field, numTarget, strTarget, matchMode, false)
			benchmarkSink += ti
		}
		avgNs, actualRepeats := measureAvgNs(repeats, func() int {
			_, ti, _, _ := BinarySearchIterative(slice, field, numTarget, strTarget, matchMode, false)
			return ti
		})

		resp.Iterative = &models.SingleSearchRun{
			Algorithm:  "Binary Search Iteratif",
			Found:      found,
			Index:      idx,
			Steps:      steps,
			MaxDepth:   0,
			DurationNs: roundFloat(avgNs, 2),
			DurationUs: roundFloat(avgNs/1000.0, 4),
			SpaceBigO:  "O(1)",
			TimeBigO:   "O(log n)",
			Repeats:    actualRepeats,
			Trace:      trace,
		}
		matchedFound = found
		matchedIdx = idx
	}

	if alg == "recursive" || alg == "both" {
		found, idx, steps, depth, trace := BinarySearchRecursive(slice, field, numTarget, strTarget, matchMode, true)
		for w := 0; w < 200; w++ {
			_, ti, _, _, _ := BinarySearchRecursive(slice, field, numTarget, strTarget, matchMode, false)
			benchmarkSink += ti
		}
		avgNs, actualRepeats := measureAvgNs(repeats, func() int {
			_, ti, _, _, _ := BinarySearchRecursive(slice, field, numTarget, strTarget, matchMode, false)
			return ti
		})

		resp.Recursive = &models.SingleSearchRun{
			Algorithm:  "Binary Search Rekursif",
			Found:      found,
			Index:      idx,
			Steps:      steps,
			MaxDepth:   depth,
			DurationNs: roundFloat(avgNs, 2),
			DurationUs: roundFloat(avgNs/1000.0, 4),
			SpaceBigO:  "O(log n)",
			TimeBigO:   "O(log n)",
			Repeats:    actualRepeats,
			Trace:      trace,
		}
		if !matchedFound {
			matchedFound = found
			matchedIdx = idx
		}
	}

	
	if matchedFound {
		items, count := CollectMatches(slice, matchedIdx, field, numTarget, strTarget, matchMode, req.MinReviews, maxResults)
		resp.Results = items
		resp.MatchedCount = count
	} else if matchMode == "nearest" && field != "title" && len(slice) > 0 {
		nearestIdx := findNearestIndex(slice, field, numTarget)
		items, count := CollectMatches(slice, nearestIdx, field, numTarget, strTarget, "nearest", req.MinReviews, maxResults)
		resp.Results = items
		resp.MatchedCount = count
	}

	if resp.Iterative != nil {
		resp.Iterative.MatchedCount = resp.MatchedCount
	}
	if resp.Recursive != nil {
		resp.Recursive.MatchedCount = resp.MatchedCount
	}

	if resp.Iterative != nil && resp.Recursive != nil {
		if resp.Iterative.DurationNs < resp.Recursive.DurationNs && resp.Recursive.DurationNs > 0 {
			pct := ((resp.Recursive.DurationNs - resp.Iterative.DurationNs) / resp.Recursive.DurationNs) * 100
			resp.ComparisonNote = fmt.Sprintf("Iteratif %.1f%% lebih cepat dari Rekursif (rata-rata terukur stabil, adaptif ≥5 ms) dengan memori konstan O(1).", pct)
		} else if resp.Recursive.DurationNs < resp.Iterative.DurationNs && resp.Iterative.DurationNs > 0 {
			pct := ((resp.Iterative.DurationNs - resp.Recursive.DurationNs) / resp.Iterative.DurationNs) * 100
			resp.ComparisonNote = fmt.Sprintf("Rekursif %.1f%% lebih cepat pada run ini, namun membutuhkan stack frame O(log n) sedalam %d.", pct, resp.Recursive.MaxDepth)
		} else {
			resp.ComparisonNote = "Kedua algoritma memiliki running time yang hampir identik pada ukuran input ini."
		}
	}

	return resp, nil
}


func RunSearchBenchmark(sorted []models.Product, req models.SearchBenchmarkRequest) models.SearchBenchmarkResponse {
	field := normalizeField(req.Field)
	scenario := strings.ToLower(strings.TrimSpace(req.Scenario))
	if scenario == "" {
		scenario = "worst"
	}
	repeats := req.Repeats
	if repeats <= 0 {
		repeats = 2000
	}
	if repeats > 50000 {
		repeats = 50000
	}

	sizes := req.InputSizes
	if len(sizes) == 0 {
		sizes = defaultSearchSizes(len(sorted))
	}

	scenarios := []string{scenario}
	if scenario == "all" {
		scenarios = []string{"best", "average", "worst"}
	}

	points := make([]models.SearchBenchmarkPoint, 0, len(sizes)*len(scenarios))
	var iterWins, recWins int
	var sumIter, sumRec, maxIter, maxRec float64

	for _, sc := range scenarios {
		for _, sz := range sizes {
			if sz <= 0 || len(sorted) == 0 {
				continue
			}
			actualSize := sz
			if actualSize > len(sorted) {
				actualSize = len(sorted)
			}
			slice := sorted[:actualSize]

			numTarget, strTarget, mode, label := pickScenarioTarget(slice, field, sc)

			
			iterFound, _, iterSteps, _ := BinarySearchIterative(slice, field, numTarget, strTarget, mode, false)
			_, _, recSteps, recDepth, _ := BinarySearchRecursive(slice, field, numTarget, strTarget, mode, false)

			
			for w := 0; w < 200; w++ {
				_, idx, _, _ := BinarySearchIterative(slice, field, numTarget, strTarget, mode, false)
				benchmarkSink += idx
				_, idx2, _, _, _ := BinarySearchRecursive(slice, field, numTarget, strTarget, mode, false)
				benchmarkSink += idx2
			}

			
			iterNs, _ := measureAvgNs(repeats, func() int {
				_, idx, _, _ := BinarySearchIterative(slice, field, numTarget, strTarget, mode, false)
				return idx
			})

			
			recNs, _ := measureAvgNs(repeats, func() int {
				_, idx, _, _, _ := BinarySearchRecursive(slice, field, numTarget, strTarget, mode, false)
				return idx
			})

			faster := "Seri"
			diffPct := 0.0
			if iterNs < recNs && recNs > 0 {
				faster = "Iteratif"
				diffPct = ((recNs - iterNs) / recNs) * 100
				iterWins++
			} else if recNs < iterNs && iterNs > 0 {
				faster = "Rekursif"
				diffPct = ((iterNs - recNs) / iterNs) * 100
				recWins++
			}

			sumIter += iterNs
			sumRec += recNs
			if iterNs > maxIter {
				maxIter = iterNs
			}
			if recNs > maxRec {
				maxRec = recNs
			}

			theoLog := 1.0
			if actualSize > 1 {
				theoLog = math.Floor(math.Log2(float64(actualSize))) + 1
			}

			points = append(points, models.SearchBenchmarkPoint{
				InputSize:      actualSize,
				Scenario:       sc,
				TargetLabel:    label,
				TheoreticalLog: theoLog,
				IterativeSteps: iterSteps,
				RecursiveSteps: recSteps,
				RecursiveDepth: recDepth,
				IterativeNs:    roundFloat(iterNs, 2),
				RecursiveNs:    roundFloat(recNs, 2),
				DiffPercent:    roundFloat(diffPct, 2),
				Faster:         faster,
				Found:          iterFound,
			})
		}
	}

	avgIter, avgRec, ratio := 0.0, 0.0, 1.0
	if len(points) > 0 {
		avgIter = sumIter / float64(len(points))
		avgRec = sumRec / float64(len(points))
		if avgIter > 0 {
			ratio = avgRec / avgIter
		}
	}

	return models.SearchBenchmarkResponse{
		Field:          field,
		Scenario:       scenario,
		Repeats:        repeats,
		TotalAvailable: len(sorted),
		Points:         points,
		Summary: models.BenchmarkSummary{
			IterativeWins:   iterWins,
			RecursiveWins:   recWins,
			AvgIterativeNs:  roundFloat(avgIter, 2),
			AvgRecursiveNs:  roundFloat(avgRec, 2),
			AvgSpeedupRatio: roundFloat(ratio, 3),
			MaxIterativeNs:  roundFloat(maxIter, 2),
			MaxRecursiveNs:  roundFloat(maxRec, 2),
		},
		RanAt: time.Now().Format(time.RFC3339),
	}
}

func pickScenarioTarget(slice []models.Product, field, scenario string) (numTarget float64, strTarget string, mode string, label string) {
	n := len(slice)
	mid := (n - 1) / 2
	mode = "exact"

	switch scenario {
	case "best":
		p := slice[mid]
		if field == "title" {
			return 0, strings.ToLower(p.Title), "exact", "Mid: " + truncateTitle(p.Title)
		}
		v := numericValue(p, field)
		return v, "", "exact", fmt.Sprintf("Mid (%s)", formatFieldShort(v, field))

	case "average":
		idx := n / 4
		if idx >= n {
			idx = n - 1
		}
		p := slice[idx]
		if field == "title" {
			return 0, strings.ToLower(p.Title), "exact", "Q1: " + truncateTitle(p.Title)
		}
		v := numericValue(p, field)
		return v, "", "exact", fmt.Sprintf("Q1 (%s)", formatFieldShort(v, field))

	default: 
		if field == "title" {
			return 0, "zzzzzzzz_tidak_ditemukan", "exact", "Tidak Ada (Max+)"
		}
		if field == "stars" {
			return 9.9, "", "exact", "Tidak Ada (9.9★)"
		}
		if field == "reviews" {
			maxRev := slice[n-1].Reviews + 999999
			return float64(maxRev), "", "exact", fmt.Sprintf("Tidak Ada (%d)", maxRev)
		}
		maxPrice := slice[n-1].Price + 9999.99
		return maxPrice, "", "exact", fmt.Sprintf("Tidak Ada ($%.2f)", maxPrice)
	}
}

func formatFieldShort(v float64, field string) string {
	switch field {
	case "stars", "rating":
		return fmt.Sprintf("%.1f★", v)
	case "reviews":
		return fmt.Sprintf("%d", int(math.Round(v)))
	default:
		return fmt.Sprintf("$%.2f", v)
	}
}

func defaultSearchSizes(total int) []int {
	candidates := []int{1, 10, 20, 50, 100, 500, 1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000}
	out := make([]int, 0, len(candidates))
	for _, s := range candidates {
		if s <= total {
			out = append(out, s)
		}
	}
	if total > 0 && (len(out) == 0 || out[len(out)-1] < total) {
		out = append(out, total)
	}
	return out
}

func normalizeField(field string) string {
	switch strings.ToLower(strings.TrimSpace(field)) {
	case "stars", "rating":
		return "stars"
	case "title", "name":
		return "title"
	case "reviews":
		return "reviews"
	default:
		return "price"
	}
}



func measureAvgNs(minRepeats int, fn func() int) (float64, int) {
	if minRepeats < 1000 {
		minRepeats = 1000
	}
	const minWindow = 5 * time.Millisecond
	const maxRepeats = 500000

	n := minRepeats
	for {
		start := time.Now()
		for i := 0; i < n; i++ {
			benchmarkSink += fn()
		}
		elapsed := time.Since(start)
		if elapsed >= minWindow || n >= maxRepeats {
			return float64(elapsed.Nanoseconds()) / float64(n), n
		}
		
		next := n * 4
		if next > maxRepeats {
			next = maxRepeats
		}
		n = next
	}
}
