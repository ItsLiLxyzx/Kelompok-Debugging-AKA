import React, { useState, useEffect } from 'react';
import {
  Search,
  Star,
  ExternalLink,
  GitBranch,
  Repeat,
  CheckCircle2,
  XCircle,
  Award,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { api, formatNumber, formatPrice } from '../api';
import SearchBarVisualizer from './SearchBarVisualizer';

const DEFAULT_QUERIES = {
  price: '49.99',
  stars: '4.5',
  title: 'Sony',
  reviews: '1000',
};

export default function SearchSection({ totalProducts, datasetLoaded = true, onOpenDataset }) {
  const [algorithm, setAlgorithm] = useState('both'); 
  const [field, setField] = useState('price'); 
  const [query, setQuery] = useState('49.99');
  const [inputSize, setInputSize] = useState(totalProducts || 25000);
  const [minReviews, setMinReviews] = useState(0);
  const [matchMode, setMatchMode] = useState('nearest');
  const [repeats, setRepeats] = useState(1000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [showTrace, setShowTrace] = useState(true);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [vizAlgo, setVizAlgo] = useState('iterative');
  const [searchVersion, setSearchVersion] = useState(0);

  useEffect(() => {
    if (totalProducts > 0) {
      setInputSize(totalProducts);
    }
  }, [totalProducts]);

  const handleFieldChange = (newField) => {
    setField(newField);
    setQuery(DEFAULT_QUERIES[newField] || '');
    setMatchMode(newField === 'title' ? 'prefix' : 'nearest');
    setResult(null);
    setError('');
  };

  const runSearch = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await api.search({
        algorithm,
        field,
        query: query.trim(),
        inputSize: Number(inputSize) || totalProducts,
        minReviews: Number(minReviews) || 0,
        matchMode,
        repeats: Number(repeats) || 1000,
        maxResults: 40,
      });
      setResult(data);
      setActiveStepIdx(0);
      setVizAlgo(algorithm === 'recursive' ? 'recursive' : 'iterative');
      setSearchVersion((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sizePresets = [100, 1000, 5000, 10000, 25000, 50000, totalProducts]
    .filter((v, i, a) => v > 0 && v <= totalProducts && a.indexOf(v) === i)
    .sort((a, b) => a - b);

  const iterTrace = result?.iterative?.trace || [];
  const recTrace = result?.recursive?.trace || [];
  const activeTrace =
    vizAlgo === 'recursive'
      ? (recTrace.length > 0 ? recTrace : iterTrace)
      : (iterTrace.length > 0 ? iterTrace : recTrace);

  if (!datasetLoaded) {
    return (
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center', padding: '38px 20px' }}>
          <h3 style={{ margin: '12px 0 6px', fontSize: '1rem' }}>Dataset belum dimuat</h3>
          <p style={{ margin: '0 0 16px', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            Unggah file <code>amazon_products.csv</code> sebelum menjalankan pencarian.
          </p>
          <button type="button" className="btn btn-primary" onClick={onOpenDataset}>
            <Search size={15} /> Pilih Dataset CSV
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <h2>
              <Search size={19} color="#0b4f58" />
              Pencarian Produk dengan Binary Search
            </h2>
            <p>
              Pilih <strong>Iteratif</strong>, <strong>Rekursif</strong>, atau bandingkan keduanya.
              {' '}Tentukan nilai target dan ukuran data (<code>n</code>) pada kumpulan yang telah diurutkan.
            </p>
          </div>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${algorithm === 'iterative' ? 'active-iter' : ''}`}
              onClick={() => setAlgorithm('iterative')}
            >
              <Repeat size={14} /> Iteratif
            </button>
            <button
              type="button"
              className={`seg-btn ${algorithm === 'recursive' ? 'active-rec' : ''}`}
              onClick={() => setAlgorithm('recursive')}
            >
              <GitBranch size={14} /> Rekursif
            </button>
            <button
              type="button"
              className={`seg-btn ${algorithm === 'both' ? 'active' : ''}`}
              onClick={() => setAlgorithm('both')}
            >
              Bandingkan Keduanya
            </button>
          </div>
        </div>

        <div className="card-body">
          <form onSubmit={runSearch}>
            <div className="form-grid">
              <div className="field">
                <label>Atribut yang Dicari</label>
                <select className="select" value={field} onChange={(e) => handleFieldChange(e.target.value)}>
                  <option value="price">Harga Produk ($)</option>
                  <option value="stars">Rating Produk (1.0 - 5.0 ★)</option>
                  <option value="reviews">Jumlah Ulasan</option>
                  <option value="title">Nama Produk (A–Z)</option>
                </select>
              </div>

              <div className="field">
                <label>
                  {field === 'price' && 'Target Harga ($)'}
                  {field === 'stars' && 'Target Rating (★)'}
                  {field === 'reviews' && 'Target Jumlah Ulasan'}
                  {field === 'title' && 'Awalan / Nama Produk'}
                </label>
                <input
                  className="input mono"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={DEFAULT_QUERIES[field]}
                  required
                />
              </div>

              <div className="field">
                <label>Mode Pencocokan</label>
                <select className="select" value={matchMode} onChange={(e) => setMatchMode(e.target.value)}>
                  {field === 'title' ? (
                    <>
                      <option value="prefix">Awalan nama</option>
                      <option value="exact">Nama yang sama persis</option>
                    </>
                  ) : (
                    <>
                      <option value="nearest">Nilai sama atau terdekat</option>
                      <option value="exact">Nilai yang sama persis</option>
                    </>
                  )}
                </select>
              </div>

              <div className="field">
                <label>Ukuran Input (n)</label>
                <input
                  type="number"
                  min={1}
                  max={totalProducts || 1000000}
                  className="input mono"
                  value={inputSize}
                  onChange={(e) => setInputSize(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Jumlah Ulasan Minimum</label>
                <input
                  type="number"
                  min={0}
                  className="input mono"
                  value={minReviews}
                  onChange={(e) => setMinReviews(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="field">
                <label>Jumlah Pengulangan Pengukuran</label>
                <select className="select" value={repeats} onChange={(e) => setRepeats(Number(e.target.value))}>
                  <option value={500}>500 kali</option>
                  <option value={1000}>1.000 kali</option>
                  <option value={5000}>5.000 kali</option>
                  <option value={10000}>10.000 kali</option>
                </select>
              </div>

              <div className="field">
                <button
                  type="submit"
                  className={`btn btn-primary search-run-button ${loading ? 'is-loading' : ''}`}
                  disabled={loading || !totalProducts}
                  style={{ height: 39 }}
                >
                  <Search size={15} />
                  {loading ? 'Sedang mencari...' : 'Jalankan Binary Search'}
                </button>
              </div>
            </div>

            <div className="preset-row">
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', alignSelf: 'center', marginRight: 2 }}>
                Ukuran cepat:
              </span>
              {sizePresets.map((sz) => (
                <button
                  type="button"
                  key={sz}
                  className={`chip-btn mono ${Number(inputSize) === sz ? 'active' : ''}`}
                  onClick={() => setInputSize(sz)}
                >
                  {sz === totalProducts ? `Max (${formatNumber(sz)})` : formatNumber(sz)}
                </button>
              ))}
            </div>
          </form>

          {error && <div className="alert alert-error" style={{ marginTop: 16 }}>{error}</div>}
          {loading && (
            <div className="search-processing" role="status" aria-live="polite">
              <div className="search-processing-head">
                <div className="search-processing-title">
                  <Search size={16} />
                  Menentukan ruang pencarian
                </div>
                <span className="mono">Proses pencarian sedang berlangsung</span>
              </div>
              <div className="search-space-animation" aria-hidden="true">
                <div className="search-space-range" />
                <span className="search-mid-marker">MID</span>
              </div>
              <div className="search-processing-steps mono">
                <span>low = 0</span>
                <span>mid = (low + high) / 2</span>
                <span>high = n - 1</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {result && (
        <>
          <div className="card search-result-enter" key={`search-result-${searchVersion}`}>
            <div className="card-header">
              <div className="card-title-group">
                <h2>Hasil Eksekusi Binary Search</h2>
                <p>
                  Nilai target <strong className="mono">{result.query}</strong> pada atribut <strong>{result.field}</strong>
                  {' · '}Ukuran data <strong>n = {formatNumber(result.inputSize)}</strong>
                  {' · '}Produk cocok: <strong>{formatNumber(result.matchedCount)}</strong>
                  {result.filteredByRev ? ` (min. ${formatNumber(result.minReviews)} ulasan)` : ''}
                </p>
              </div>
            </div>
            <div className="card-body">
              {result.comparisonNote && (
                <div className="alert alert-info">
                  <Info size={16} style={{ flexShrink: 0 }} />
                  <span>{result.comparisonNote}</span>
                </div>
              )}

              <div className="algo-compare-grid">
                {result.iterative && (
                  <div className="algo-box iter">
                    <div className="algo-box-header">
                      <span style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7, color: '#0b4f58' }}>
                        <Repeat size={16} /> Binary Search Iteratif
                      </span>
                      <span className={`badge ${result.iterative.found ? 'badge-success' : 'badge-danger'}`}>
                        {result.iterative.found ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {result.iterative.found ? `Indeks #${formatNumber(result.iterative.index)}` : 'Nilai tidak ditemukan'}
                      </span>
                    </div>
                    <div className="algo-metrics">
                      <div className="metric-item">
                        <div className="k">Waktu Eksekusi</div>
                        <div className="v mono">{result.iterative.durationNs.toFixed(1)} ns</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {result.iterative.durationUs.toFixed(4)} µs
                        </div>
                      </div>
                      <div className="metric-item">
                        <div className="k">Jumlah Langkah</div>
                        <div className="v mono">{result.iterative.steps}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          log₂(n) ≈ {Math.ceil(Math.log2(Math.max(2, result.inputSize)))}
                        </div>
                      </div>
                      <div className="metric-item">
                        <div className="k">Kompleksitas Waktu</div>
                        <div className="v mono" style={{ fontSize: '0.96rem' }}>{result.iterative.timeBigO}</div>
                      </div>
                      <div className="metric-item">
                        <div className="k">Kompleksitas Ruang</div>
                        <div className="v mono" style={{ fontSize: '0.96rem', color: '#059669' }}>{result.iterative.spaceBigO}</div>
                      </div>
                    </div>
                  </div>
                )}

                {result.recursive && (
                  <div className="algo-box rec">
                    <div className="algo-box-header">
                      <span style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7, color: '#92400e' }}>
                        <GitBranch size={16} /> Binary Search Rekursif
                      </span>
                      <span className={`badge ${result.recursive.found ? 'badge-success' : 'badge-danger'}`}>
                        {result.recursive.found ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {result.recursive.found ? `Indeks #${formatNumber(result.recursive.index)}` : 'Nilai tidak ditemukan'}
                      </span>
                    </div>
                    <div className="algo-metrics">
                      <div className="metric-item">
                        <div className="k">Waktu Eksekusi</div>
                        <div className="v mono">{result.recursive.durationNs.toFixed(1)} ns</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {result.recursive.durationUs.toFixed(4)} µs
                        </div>
                      </div>
                      <div className="metric-item">
                        <div className="k">Jumlah Langkah / Kedalaman</div>
                        <div className="v mono">
                          {result.recursive.steps} <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>(kedalaman {result.recursive.maxDepth})</span>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          log₂(n) ≈ {Math.ceil(Math.log2(Math.max(2, result.inputSize)))}
                        </div>
                      </div>
                      <div className="metric-item">
                        <div className="k">Kompleksitas Waktu</div>
                        <div className="v mono" style={{ fontSize: '0.96rem' }}>{result.recursive.timeBigO}</div>
                      </div>
                      <div className="metric-item">
                        <div className="k">Kompleksitas Ruang</div>
                        <div className="v mono" style={{ fontSize: '0.96rem', color: '#b45309' }}>{result.recursive.spaceBigO}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {activeTrace.length > 0 && (
                <SearchBarVisualizer
                  field={result.field}
                  inputSize={result.inputSize}
                  iterativeTrace={iterTrace}
                  recursiveTrace={recTrace}
                  defaultAlgorithm={vizAlgo}
                  autoPlay
                  activeStepIdx={activeStepIdx}
                  onStepChange={setActiveStepIdx}
                  onAlgorithmChange={setVizAlgo}
                />
              )}

              {activeTrace.length > 0 && (
                <div style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', marginBottom: 18 }}>
                  <button
                    type="button"
                    onClick={() => setShowTrace(!showTrace)}
                    style={{
                      width: '100%',
                      padding: '11px 16px',
                      background: 'var(--surface-muted)',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      color: 'var(--text)',
                    }}
                  >
                    <span>Jejak Langkah Binary Search ({activeTrace.length} langkah)</span>
                    {showTrace ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {showTrace && (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Langkah</th>
                            <th className="num">Low</th>
                            <th className="num">Mid</th>
                            <th className="num">High</th>
                            <th>Nilai pada Mid</th>
                            <th>Keputusan</th>
                            <th className="num">Kedalaman</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeTrace.map((t, idx) => (
                            <tr
                              key={t.step}
                              className={`trace-row-enter ${idx === activeStepIdx ? 'trace-row-active' : ''}`}
                              onClick={() => setActiveStepIdx(idx)}
                              style={{ cursor: 'pointer', animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                            >
                              <td className="mono" style={{ fontWeight: 700 }}>{t.step}</td>
                              <td className="num mono">{formatNumber(t.low)}</td>
                              <td className="num mono" style={{ fontWeight: 700, color: '#4f46e5' }}>{formatNumber(t.mid)}</td>
                              <td className="num mono">{formatNumber(t.high)}</td>
                              <td>
                                <div className="mono" style={{ fontSize: '0.8rem', fontWeight: 600 }}>{t.midValue}</div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{t.midTitle}</div>
                              </td>
                              <td>
                                <span
                                  className={`badge ${
                                    t.decision === 'FOUND'
                                      ? 'badge-success'
                                      : t.decision.startsWith('RIGHT')
                                        ? 'badge-info'
                                        : 'badge-rec'
                                  }`}
                                >
                                  {t.decision}
                                </span>
                              </td>
                              <td className="num mono">{t.depth}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <h3 style={{ margin: '0 0 10px', fontSize: '0.94rem' }}>
                Daftar Produk Hasil Pencarian ({result.results?.length || 0} ditampilkan dari {formatNumber(result.matchedCount)})
              </h3>
              {result.results && result.results.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Produk</th>
                        <th>Kategori</th>
                        <th className="num">Harga</th>
                        <th className="num">Rating</th>
                        <th className="num">Ulasan</th>
                        <th className="num">Terjual/Bln</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.results.map((p) => (
                        <tr key={p.asin + p.title}>
                          <td className="product-title-cell">
                            <div>{p.title}</div>
                            <div className="product-meta">
                              <span className="mono">{p.asin}</span>
                              {p.isBestSeller && (
                                <span className="badge badge-rec" style={{ padding: '1px 6px', fontSize: '0.66rem' }}>
                                  <Award size={10} /> Terlaris
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-neutral">{p.category || `#${p.categoryId}`}</span>
                          </td>
                          <td className="num mono" style={{ fontWeight: 700 }}>
                            {formatPrice(p.price)}
                            {p.listPrice > p.price && (
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                                {formatPrice(p.listPrice)}
                              </div>
                            )}
                          </td>
                          <td className="num">
                            <span className="star-pill">
                              <Star size={12} fill="#d97706" color="#d97706" />
                              {Number(p.stars).toFixed(1)}
                            </span>
                          </td>
                          <td className="num mono">{formatNumber(p.reviews)}</td>
                          <td className="num mono">{formatNumber(p.boughtInLastMonth)}</td>
                          <td>
                            {p.productURL && (
                              <a
                                href={p.productURL}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-outline btn-sm"
                                style={{ textDecoration: 'none' }}
                              >
                                <ExternalLink size={12} /> Buka
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                  Tidak ada produk yang memenuhi kriteria. Aktifkan pencocokan nilai terdekat atau kurangi batas minimum ulasan.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
