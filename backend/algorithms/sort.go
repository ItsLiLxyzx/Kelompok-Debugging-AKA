package algorithms

import (
	"math"
	"strings"
	"time"

	"amazon-binary-search-aka/models"
)


type SortStats struct {
	DurationMs  float64
	Comparisons int64
	MaxDepth    int
}


func ProductComparator(field string) func(a, b models.Product) bool {
	switch strings.ToLower(field) {
	case "stars", "rating":
		return func(a, b models.Product) bool {
			if a.Stars != b.Stars {
				return a.Stars < b.Stars
			}
			
			if a.Reviews != b.Reviews {
				return a.Reviews > b.Reviews
			}
			return a.ASIN < b.ASIN
		}
	case "reviews":
		return func(a, b models.Product) bool {
			if a.Reviews != b.Reviews {
				return a.Reviews < b.Reviews
			}
			if a.Stars != b.Stars {
				return a.Stars > b.Stars
			}
			return a.ASIN < b.ASIN
		}
	case "title", "name":
		return func(a, b models.Product) bool {
			al := strings.ToLower(a.Title)
			bl := strings.ToLower(b.Title)
			if al != bl {
				return al < bl
			}
			return a.ASIN < b.ASIN
		}
	default: 
		return func(a, b models.Product) bool {
			if a.Price != b.Price {
				return a.Price < b.Price
			}
			if a.Reviews != b.Reviews {
				return a.Reviews > b.Reviews
			}
			return a.ASIN < b.ASIN
		}
	}
}




func MergeSortIterative(items []models.Product, field string) ([]models.Product, SortStats) {
	n := len(items)
	arr := make([]models.Product, n)
	copy(arr, items)
	if n <= 1 {
		return arr, SortStats{}
	}

	less := ProductComparator(field)
	buf := make([]models.Product, n)
	var comparisons int64

	start := time.Now()
	for width := 1; width < n; width *= 2 {
		for left := 0; left < n; left += 2 * width {
			mid := left + width
			if mid > n {
				mid = n
			}
			right := left + 2*width
			if right > n {
				right = n
			}

			i, j, k := left, mid, left
			for i < mid && j < right {
				comparisons++
				if less(arr[j], arr[i]) {
					buf[k] = arr[j]
					j++
				} else {
					buf[k] = arr[i]
					i++
				}
				k++
			}
			for i < mid {
				buf[k] = arr[i]
				i++
				k++
			}
			for j < right {
				buf[k] = arr[j]
				j++
				k++
			}
		}
		arr, buf = buf, arr
	}
	elapsed := time.Since(start)

	return arr, SortStats{
		DurationMs:  float64(elapsed.Nanoseconds()) / 1e6,
		Comparisons: comparisons,
		MaxDepth:    0,
	}
}




func MergeSortRecursive(items []models.Product, field string) ([]models.Product, SortStats) {
	n := len(items)
	arr := make([]models.Product, n)
	copy(arr, items)
	if n <= 1 {
		return arr, SortStats{}
	}

	less := ProductComparator(field)
	buf := make([]models.Product, n)
	var comparisons int64
	maxDepth := 0

	var sortRec func(left, right, depth int)
	sortRec = func(left, right, depth int) {
		if depth > maxDepth {
			maxDepth = depth
		}
		if right-left <= 1 {
			return
		}
		mid := left + (right-left)/2
		sortRec(left, mid, depth+1)
		sortRec(mid, right, depth+1)

		i, j, k := left, mid, left
		for i < mid && j < right {
			comparisons++
			if less(arr[j], arr[i]) {
				buf[k] = arr[j]
				j++
			} else {
				buf[k] = arr[i]
				i++
			}
			k++
		}
		for i < mid {
			buf[k] = arr[i]
			i++
			k++
		}
		for j < right {
			buf[k] = arr[j]
			j++
			k++
		}
		copy(arr[left:right], buf[left:right])
	}

	start := time.Now()
	sortRec(0, n, 1)
	elapsed := time.Since(start)

	return arr, SortStats{
		DurationMs:  float64(elapsed.Nanoseconds()) / 1e6,
		Comparisons: comparisons,
		MaxDepth:    maxDepth,
	}
}


func DefaultSortSizes(total int) []int {
	if total <= 0 {
		return []int{}
	}
	
	capSize := total
	if capSize > 100000 {
		capSize = 100000
	}
	candidates := []int{100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000}
	out := make([]int, 0, len(candidates))
	for _, s := range candidates {
		if s <= capSize {
			out = append(out, s)
		}
	}
	if len(out) == 0 || out[len(out)-1] < capSize {
		out = append(out, capSize)
	}
	return out
}


func RunSortBenchmark(unsorted []models.Product, field string, sizes []int) models.SortBenchmarkResult {
	if field == "" {
		field = "price"
	}
	if len(sizes) == 0 {
		sizes = DefaultSortSizes(len(unsorted))
	}

	points := make([]models.SortBenchmarkPoint, 0, len(sizes))
	for _, sz := range sizes {
		if sz <= 0 {
			continue
		}
		if sz > len(unsorted) {
			sz = len(unsorted)
		}
		subset := unsorted[:sz]
		iterStats := measureSort(subset, field, MergeSortIterative)
		recStats := measureSort(subset, field, MergeSortRecursive)

		faster := "Seri"
		diffPct := 0.0
		if iterStats.DurationMs < recStats.DurationMs && iterStats.DurationMs > 0 {
			faster = "Iteratif"
			diffPct = ((recStats.DurationMs - iterStats.DurationMs) / recStats.DurationMs) * 100
		} else if recStats.DurationMs < iterStats.DurationMs && recStats.DurationMs > 0 {
			faster = "Rekursif"
			diffPct = ((iterStats.DurationMs - recStats.DurationMs) / iterStats.DurationMs) * 100
		}

		points = append(points, models.SortBenchmarkPoint{
			InputSize:            sz,
			IterativeMs:          roundFloat(iterStats.DurationMs, 3),
			RecursiveMs:          roundFloat(recStats.DurationMs, 3),
			IterativeComparisons: iterStats.Comparisons,
			RecursiveComparisons: recStats.Comparisons,
			IterativeDepth:       iterStats.MaxDepth,
			RecursiveDepth:       recStats.MaxDepth,
			Faster:               faster,
			DiffPercent:          roundFloat(diffPct, 2),
		})
	}

	return models.SortBenchmarkResult{
		Field:       field,
		Algorithm:   "Merge Sort (Iteratif vs Rekursif)",
		TotalLoaded: len(unsorted),
		Points:      points,
		RanAt:       time.Now().Format(time.RFC3339),
	}
}

func measureSort(subset []models.Product, field string, fn func([]models.Product, string) ([]models.Product, SortStats)) SortStats {
	reps := 1
	switch {
	case len(subset) <= 200:
		reps = 40
	case len(subset) <= 1000:
		reps = 10
	case len(subset) <= 2500:
		reps = 4
	}
	var sumMs float64
	var last SortStats
	for i := 0; i < reps; i++ {
		_, last = fn(subset, field)
		sumMs += last.DurationMs
	}
	last.DurationMs = sumMs / float64(reps)
	return last
}

func roundFloat(v float64, places int) float64 {
	if math.IsNaN(v) || math.IsInf(v, 0) {
		return 0
	}
	pow := math.Pow(10, float64(places))
	return math.Round(v*pow) / pow
}
