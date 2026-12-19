package algorithms

import (
	"testing"

	"amazon-binary-search-aka/models"
)

func sampleTestProducts() []models.Product {
	return []models.Product{
		{ASIN: "B003", Title: "Sony Headphones", Price: 199.99, Stars: 4.7, Reviews: 1200},
		{ASIN: "B001", Title: "Anker USB Charger", Price: 19.99, Stars: 4.8, Reviews: 4500},
		{ASIN: "B005", Title: "Apple AirPods", Price: 129.00, Stars: 4.8, Reviews: 9800},
		{ASIN: "B002", Title: "Logitech Mouse", Price: 49.99, Stars: 4.5, Reviews: 3200},
		{ASIN: "B004", Title: "Samsung Monitor", Price: 299.50, Stars: 4.4, Reviews: 850},
		{ASIN: "B006", Title: "Belkin Cable", Price: 19.99, Stars: 4.2, Reviews: 300},
	}
}

func TestMergeSortIterativeAndRecursiveMatch(t *testing.T) {
	items := sampleTestProducts()
	for _, field := range []string{"price", "stars", "reviews", "title"} {
		iterSorted, iterStats := MergeSortIterative(items, field)
		recSorted, recStats := MergeSortRecursive(items, field)

		if len(iterSorted) != len(recSorted) || len(iterSorted) != len(items) {
			t.Fatalf("field %s: length mismatch", field)
		}
		less := ProductComparator(field)
		for i := 0; i < len(iterSorted); i++ {
			if iterSorted[i].ASIN != recSorted[i].ASIN {
				t.Fatalf("field %s index %d: iter=%s rec=%s", field, i, iterSorted[i].ASIN, recSorted[i].ASIN)
			}
			if i > 0 && less(iterSorted[i], iterSorted[i-1]) {
				t.Fatalf("field %s: not sorted at index %d", field, i)
			}
		}
		if iterStats.Comparisons == 0 || recStats.Comparisons == 0 {
			t.Fatalf("field %s: expected non-zero comparisons", field)
		}
		if recStats.MaxDepth <= 0 {
			t.Fatalf("field %s: expected positive recursion depth", field)
		}
	}
}

func TestBinarySearchIterativeAndRecursive(t *testing.T) {
	items := sampleTestProducts()
	byPrice, _ := MergeSortIterative(items, "price")

	
	iFound, iIdx, iSteps, _ := BinarySearchIterative(byPrice, "price", 129.00, "", "exact", true)
	rFound, rIdx, rSteps, rDepth, _ := BinarySearchRecursive(byPrice, "price", 129.00, "", "exact", true)
	if !iFound || !rFound || iIdx != rIdx {
		t.Fatalf("expected match for $129.00: iter=(%v,%d) rec=(%v,%d)", iFound, iIdx, rFound, rIdx)
	}
	if iSteps != rSteps || rDepth != rSteps {
		t.Fatalf("step/depth mismatch: iSteps=%d rSteps=%d rDepth=%d", iSteps, rSteps, rDepth)
	}

	
	iFound, _, iSteps, _ = BinarySearchIterative(byPrice, "price", 9999.99, "", "exact", false)
	rFound, _, rSteps, _, _ = BinarySearchRecursive(byPrice, "price", 9999.99, "", "exact", false)
	if iFound || rFound || iSteps != rSteps {
		t.Fatalf("expected not found for $9999.99: iter=(%v,%d) rec=(%v,%d)", iFound, iSteps, rFound, rSteps)
	}

	
	byTitle, _ := MergeSortIterative(items, "title")
	iFound, iIdx, _, _ = BinarySearchIterative(byTitle, "title", 0, "app", "prefix", true)
	rFound, rIdx, _, _, _ = BinarySearchRecursive(byTitle, "title", 0, "app", "prefix", true)
	if !iFound || !rFound || byTitle[iIdx].ASIN != "B005" || iIdx != rIdx {
		t.Fatalf("expected Apple AirPods for prefix 'app': iter=(%v,%d) rec=(%v,%d)", iFound, iIdx, rFound, rIdx)
	}
}
