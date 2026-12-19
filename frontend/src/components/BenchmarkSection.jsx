import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { Play, Download, BarChart3, TrendingUp, Activity, Cpu } from 'lucide-react';
import { api, exportToCSV, formatNumber } from '../api';

const ITERATIVE_CODE = `func BinarySearchIterative(
    sorted []Product,
    field string,
    numTarget float64,
    strTarget string,
    matchMode string,
    recordTrace bool
) (found bool, index int, steps int,
    trace []SearchTraceStep) {
    low := 0
    high := len(sorted) - 1
    index = -1
    for low <= high {
        steps++
        mid := low + (high-low)/2
        cmp := compareAt(sorted[mid], field,
            numTarget, strTarget, matchMode)
        if cmp == 0 {
            return true, mid, steps, trace
        }
        if cmp < 0 {
            low = mid + 1
        } else {
            high = mid - 1
        }
    }
    return false, -1, steps, trace
}`;

const RECURSIVE_CODE = `func BinarySearchRecursive(
    sorted []Product,
    field string,
    numTarget float64,
    strTarget string,
    matchMode string,
    recordTrace bool
) (found bool, index int, steps int,
    maxDepth int, trace []SearchTraceStep) {
    var search func(low, high, depth int) (bool, int)
    search = func(low, high, depth int) (bool, int) {
        if low > high {
            return false, -1
        }
        steps++
        mid := low + (high-low)/2
        cmp := compareAt(sorted[mid], field,
            numTarget, strTarget, matchMode)
        if cmp == 0 {
            return true, mid
        }
        if cmp < 0 {
            return search(mid+1, high, depth+1)
        }
        return search(low, mid-1, depth+1)
    }
    ok, idx := search(0, len(sorted)-1, 1)
    return ok, idx, steps, maxDepth, trace
}`;

function CaseLogChart({ title, points }) {
  const ticks = useMemo(() => {
    const sizes = points.map((p) => p.inputSize).sort((a, b) => a - b);
    if (sizes.length <= 6) return sizes;
    
    const preferred = [1, 10, 50, 250, 1000, 10000, 50000, 100000, 500000, 1000000];
    const minS = sizes[0];
    const maxS = sizes[sizes.length - 1];
    const chosen = preferred.filter((v) => v >= minS && v <= maxS);
    if (!chosen.includes(minS)) chosen.unshift(minS);
    if (!chosen.includes(maxS)) chosen.push(maxS);
    return chosen;
  }, [points]);

  const maxY = useMemo(() => {
    let m = 0;
    for (const p of points) {
      if (p.iterativeNs > m) m = p.iterativeNs;
      if (p.recursiveNs > m) m = p.recursiveNs;
    }
    if (m <= 0) return 50;
    
    const rawStep = Math.ceil(m / 5);
    const niceStep = rawStep <= 10 ? rawStep : rawStep <= 50 ? Math.ceil(rawStep / 2) * 2 : Math.ceil(rawStep / 10) * 10;
    return niceStep * 5;
  }, [points]);

  const yTicks = useMemo(() => {
    const step = maxY / 5;
    return [0, step, step * 2, step * 3, step * 4, maxY];
  }, [maxY]);

  const chartPoints = useMemo(
    () =>
      points
        .slice()
        .sort((a, b) => a.inputSize - b.inputSize)
        .map((p) => ({
          inputSize: p.inputSize,
          Iteratif: p.iterativeNs,
          Rekursif: p.recursiveNs,
        })),
    [points]
  );

  return (
    <div className="case-chart-card">
      <div className="case-chart-header">
        <span className="case-chart-title">{title}</span>
        <div className="case-chart-legend">
          <span className="case-legend-item">
            <span className="case-legend-line" style={{ background: '#4680ff' }} />
            Iteratif
          </span>
          <span className="case-legend-item">
            <span className="case-legend-line" style={{ background: '#fa8c16' }} />
            Rekursif
          </span>
        </div>
      </div>

      <div className="case-chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartPoints} margin={{ top: 8, right: 16, left: 6, bottom: 22 }}>
            <CartesianGrid stroke="#edf1f5" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="inputSize"
              type="number"
              scale="log"
              domain={['dataMin', 'dataMax']}
              ticks={ticks}
              allowDataOverflow={false}
              tickFormatter={(v) => formatNumber(v)}
              tick={{ fontSize: 11, fill: '#8c95a3' }}
              axisLine={{ stroke: '#edf1f5', strokeWidth: 1 }}
              tickLine={false}
              label={{
                value: 'Ukuran input n (skala log)',
                position: 'insideBottom',
                offset: -14,
                style: { fontSize: 11.5, fill: '#8c95a3', fontWeight: 500 },
              }}
            />
            <YAxis
              domain={[0, maxY]}
              ticks={yTicks}
              tick={{ fontSize: 11, fill: '#8c95a3' }}
              axisLine={{ stroke: '#edf1f5', strokeWidth: 1 }}
              tickLine={false}
              width={46}
              label={{
                value: 'ns per pencarian',
                angle: -90,
                position: 'insideLeft',
                offset: 6,
                style: { fontSize: 11.5, fill: '#8c95a3', textAnchor: 'middle', fontWeight: 500 },
              }}
            />
            <Tooltip
              formatter={(val, name) => [`${Number(val).toFixed(2)} ns`, name]}
              labelFormatter={(lbl) => `Ukuran input n = ${formatNumber(lbl)}`}
              contentStyle={{ borderRadius: 8, border: '1px solid #edf1f5', boxShadow: '0 6px 18px rgba(38,38,38,.10)', fontSize: 12 }}
            />
            <defs>
              <linearGradient id="mantisIterativeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4680ff" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#4680ff" stopOpacity={0.04} />
              </linearGradient>
              <linearGradient id="mantisRecursiveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fa8c16" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#fa8c16" stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <Area
              type="linear"
              dataKey="Iteratif"
              fill="url(#mantisIterativeFill)"
              stroke="#4680ff"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#4680ff', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 5, fill: '#4680ff', stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive
              animationDuration={480}
            />
            <Area
              type="linear"
              dataKey="Rekursif"
              fill="url(#mantisRecursiveFill)"
              stroke="#fa8c16"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#fa8c16', strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 5, fill: '#fa8c16', stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive
              animationDuration={480}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function BenchmarkSection({ totalProducts }) {
  const [field, setField] = useState('price');
  const [scenario, setScenario] = useState('worst');
  const [repeats, setRepeats] = useState(2000);
  const [sizesText, setSizesText] = useState('1, 10, 20, 100, 500, 1000, 5000, 10000, 25000');
  const [chartType, setChartType] = useState('bar'); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0, current: 0 });
  const [codeMode, setCodeMode] = useState('iterative');

  const runBenchmark = useCallback(async (overrideSizes) => {
    const rawText = overrideSizes ?? sizesText;
    const parsed = rawText
      .split(/[\s,;]+/)
      .map((s) => parseInt(s, 10))
      .filter((n) => !Number.isNaN(n) && n > 0);
    if (parsed.length === 0) {
      setError('Masukkan minimal satu ukuran input valid (contoh: 1, 10, 100, 1000, 10000).');
      return;
    }

    setLoading(true);
    setError('');
    setData(null);
    setProgress({ done: 0, total: parsed.length, current: parsed[0] || 0 });

    try {
      let cumulativePoints = [];
      let lastResponse = null;

      for (let i = 0; i < parsed.length; i++) {
        const inputSize = parsed[i];
        setProgress({ done: i, total: parsed.length, current: inputSize });

        
        
        const res = await api.runSearchBenchmark({
          field,
          scenario: 'all',
          inputSizes: [inputSize],
          repeats: Number(repeats) || 2000,
        });

        lastResponse = res;
        cumulativePoints = [...cumulativePoints, ...(res.points || [])];
        setData({
          ...res,
          points: cumulativePoints,
          scenario: 'all',
        });

        if (i < parsed.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 260));
        }
        setProgress({ done: i + 1, total: parsed.length, current: inputSize });
      }

      if (lastResponse) setData((current) => current || lastResponse);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setProgress((current) => ({ ...current, done: current.total }));
    }
  }, [field, repeats, sizesText]);

  useEffect(() => {
    if (totalProducts <= 0) {
      setData(null);
    }
  }, [totalProducts]);

  const applyPreset = (type) => {
    let list;
    if (type === 'pdf') {
      list = [1, 10, 20, 50, 100, 500, 1000, 5000, 10000];
    } else if (type === 'wide') {
      list = [1, 10, 100, 1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000]
        .filter((n) => n <= totalProducts);
      if (totalProducts > 0 && !list.includes(totalProducts)) list.push(totalProducts);
    } else {
      list = [10, 100, 1000, 5000, 10000, totalProducts].filter((n, i, a) => n > 0 && n <= totalProducts && a.indexOf(n) === i);
    }
    const txt = list.join(', ');
    setSizesText(txt);
    runBenchmark(txt);
  };

  const bestPoints = useMemo(
    () => (data?.points || []).filter((p) => p.scenario === 'best'),
    [data]
  );

  const worstPoints = useMemo(
    () => (data?.points || []).filter((p) => p.scenario === 'worst'),
    [data]
  );

  const visiblePoints = useMemo(() => {
    if (!data?.points) return [];
    if (scenario === 'all') return data.points;
    return data.points.filter((p) => p.scenario === scenario);
  }, [data, scenario]);

  const visibleSummary = useMemo(() => {
    let iterWins = 0;
    let recWins = 0;
    let sumIter = 0;
    let sumRec = 0;
    for (const p of visiblePoints) {
      if (p.faster === 'Iteratif') iterWins++;
      else if (p.faster === 'Rekursif') recWins++;
      sumIter += p.iterativeNs;
      sumRec += p.recursiveNs;
    }
    const cnt = visiblePoints.length || 1;
    const avgIter = visiblePoints.length ? sumIter / cnt : 0;
    const avgRec = visiblePoints.length ? sumRec / cnt : 0;
    return {
      iterativeWins: iterWins,
      recursiveWins: recWins,
      avgIterativeNs: avgIter,
      avgRecursiveNs: avgRec,
      avgSpeedupRatio: avgIter > 0 ? avgRec / avgIter : 1,
    };
  }, [visiblePoints]);

  const chartData = visiblePoints.map((pt) => ({
    label:
      scenario === 'all'
        ? `${formatNumber(pt.inputSize)} (${pt.scenario[0].toUpperCase()})`
        : formatNumber(pt.inputSize),
    inputSize: pt.inputSize,
    scenario: pt.scenario,
    Iteratif: pt.iterativeNs,
    Rekursif: pt.recursiveNs,
    'Langkah Iteratif': pt.iterativeSteps,
    'Kedalaman Rekursif': pt.recursiveDepth,
    'log2(n)+1': pt.theoreticalLog,
  }));

  const handleExport = () => {
    if (!visiblePoints.length) return;
    const headers = [
      'Ukuran Data (n)',
      'Skenario',
      'Target',
      'log2(n)+1 Teoritis',
      'Langkah Iteratif',
      'Langkah Rekursif',
      'Kedalaman Rekursif',
      'Waktu Iteratif (ns)',
      'Waktu Rekursif (ns)',
      'Selisih (%)',
      'Lebih Cepat',
    ];
    const rows = visiblePoints.map((p) => [
      p.inputSize,
      p.scenario,
      p.targetLabel,
      p.theoreticalLog,
      p.iterativeSteps,
      p.recursiveSteps,
      p.recursiveDepth,
      p.iterativeNs,
      p.recursiveNs,
      p.diffPercent,
      p.faster,
    ]);
    exportToCSV(`benchmark-binary-search-${data.field}-${scenario}.csv`, headers, rows);
  };

  return (
    <div>
      <div className={`card benchmark-card ${loading ? 'is-loading' : ''}`}>
        <div className="card-header">
          <div className="card-title-group">
            <h2>
              <BarChart3 size={19} color="#0b4f58" />
              Pengukuran Binary Search: Iteratif dan Rekursif
            </h2>
            <p>
              Pengujian Binary Search pada berbagai ukuran data (<code>n</code>) untuk membandingkan
              waktu eksekusi pada kasus terbaik, rata-rata, dan terburuk.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className={`btn btn-primary btn-sm process-button ${loading ? 'is-loading' : ''}`} onClick={() => runBenchmark()} disabled={loading || totalProducts <= 0}>
              <Play size={14} />
              {loading ? 'Sedang mengukur...' : 'Jalankan Pengujian'}
            </button>
            <button className="btn btn-outline btn-sm" onClick={handleExport} disabled={!data}>
              <Download size={14} />
              Unduh CSV
            </button>
          </div>
        </div>

        <div className="card-body">
          <div className="form-grid" style={{ marginBottom: 14 }}>
            <div className="field">
              <label>Atribut Pengujian</label>
              <select className="select" value={field} onChange={(e) => setField(e.target.value)}>
                <option value="price">Harga</option>
                <option value="stars">Rating</option>
                <option value="reviews">Jumlah Ulasan</option>
                <option value="title">Nama Produk</option>
              </select>
            </div>
            <div className="field">
              <label>Skenario Pengujian</label>
              <select className="select" value={scenario} onChange={(e) => setScenario(e.target.value)}>
                <option value="worst">Kasus terburuk — target tidak ditemukan</option>
                <option value="average">Kasus rata-rata — target pada kuartil</option>
                <option value="best">Kasus terbaik — target di tengah</option>
                <option value="all">Seluruh kasus pengujian</option>
              </select>
            </div>
            <div className="field">
              <label>Repetisi per Ukuran Input</label>
              <select className="select" value={repeats} onChange={(e) => setRepeats(Number(e.target.value))}>
                <option value={1000}>1.000x</option>
                <option value={2000}>2.000x</option>
                <option value={5000}>5.000x</option>
                <option value={10000}>10.000x</option>
                <option value={20000}>20.000x</option>
              </select>
            </div>
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label>Daftar Ukuran Input (pisahkan dengan koma)</label>
              <input
                className="input mono"
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                placeholder="1, 10, 20, 100, 1000, 10000"
              />
            </div>
          </div>

          <div className="preset-row" style={{ marginBottom: 18 }}>
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', alignSelf: 'center' }}>Pilihan ukuran:</span>
            <button type="button" className="chip-btn" onClick={() => applyPreset('pdf')}>
              1, 10, 20, …, 10.000
            </button>
            <button type="button" className="chip-btn" onClick={() => applyPreset('wide')}>
              Rentang ukuran besar
            </button>
            <button type="button" className="chip-btn" onClick={() => applyPreset('compact')}>
              Ringkas — 6 ukuran
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {totalProducts <= 0 && !loading && (
            <div className="alert alert-info">
              Dataset belum dimuat. Unggah file <code>amazon_products.csv</code> melalui tombol <strong>Dataset Kaggle</strong> di bagian atas halaman.
            </div>
          )}
          {loading && (
            <div className="benchmark-loading" role="status" aria-live="polite">
              <div className="benchmark-loading-head">
                <div className="benchmark-loading-title">
                  <Activity size={16} />
                  Mengukur kinerja pencarian
                </div>
                <span className="benchmark-loading-status mono">
                  n={formatNumber(progress.current)} · {progress.done}/{progress.total}
                </span>
              </div>
              <div className="benchmark-scan" aria-hidden="true">
                <span /><span /><span /><span /><span /><span /><span /><span />
              </div>
              <div className="benchmark-loading-track" aria-hidden="true">
                <div
                  className="benchmark-loading-track-fill benchmark-loading-track-fill-actual"
                  style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }}
                />
              </div>
              <div className="benchmark-loading-labels mono" aria-hidden="true">
                <span>n = 1</span>
                <span>Binary Search...</span>
                <span>Iteratif vs Rekursif</span>
              </div>
            </div>
          )}

          {data && (
            <>
              {}
              <div className="case-charts-grid">
                <CaseLogChart title="Kasus terbaik — target di tengah" points={bestPoints} />
                <CaseLogChart title="Kasus terburuk — target tidak ditemukan" points={worstPoints} />
              </div>

              <div className="stats-strip" style={{ marginBottom: 18 }}>
                <div className="stat-card" style={{ background: 'var(--iter-soft)', borderColor: 'var(--iter-border)' }}>
                  <div className="stat-icon indigo"><Cpu size={18} /></div>
                  <div>
                    <div className="stat-label">Rata-rata Iteratif</div>
                    <div className="stat-value mono">{visibleSummary.avgIterativeNs.toFixed(1)} ns</div>
                    <div className="stat-sub">Menang {visibleSummary.iterativeWins} dari {visiblePoints.length} titik</div>
                  </div>
                </div>
                <div className="stat-card" style={{ background: 'var(--rec-soft)', borderColor: 'var(--rec-border)' }}>
                  <div className="stat-icon amber"><Activity size={18} /></div>
                  <div>
                    <div className="stat-label">Rata-rata Rekursif</div>
                    <div className="stat-value mono">{visibleSummary.avgRecursiveNs.toFixed(1)} ns</div>
                    <div className="stat-sub">Menang {visibleSummary.recursiveWins} dari {visiblePoints.length} titik</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon emerald"><TrendingUp size={18} /></div>
                  <div>
                    <div className="stat-label">Rasio Rekursif / Iteratif</div>
                    <div className="stat-value mono">{visibleSummary.avgSpeedupRatio.toFixed(2)}×</div>
                    <div className="stat-sub">
                      {visibleSummary.avgSpeedupRatio >= 1 ? 'Iteratif lebih cepat' : 'Rekursif lebih cepat'}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon sky"><BarChart3 size={18} /></div>
                  <div>
                    <div className="stat-label">Jumlah Ukuran Diuji</div>
                    <div className="stat-value mono">{formatNumber(data.totalAvailable)}</div>
                    <div className="stat-sub">{formatNumber(data.repeats)}x repetisi/titik</div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
                <div className="segmented">
                  <button className={`seg-btn ${chartType === 'bar' ? 'active' : ''}`} onClick={() => setChartType('bar')}>
                    <BarChart3 size={14} /> Grafik Batang (ns)
                  </button>
                  <button className={`seg-btn ${chartType === 'line' ? 'active' : ''}`} onClick={() => setChartType('line')}>
                    <TrendingUp size={14} /> Grafik Garis (ns)
                  </button>
                  <button className={`seg-btn ${chartType === 'steps' ? 'active' : ''}`} onClick={() => setChartType('steps')}>
                    <Activity size={14} /> Langkah vs log₂(n)
                  </button>
                </div>
                <div className="legend-note">
                  <span><span className="dot-color" style={{ background: '#4680ff' }} />Iteratif</span>
                  <span><span className="dot-color" style={{ background: '#fa8c16' }} />Rekursif</span>
                  {chartType === 'steps' && (
                    <span><span className="dot-color" style={{ background: '#16a34a' }} />Batas Teoritis ⌊log₂(n)⌋+1</span>
                  )}
                </div>
              </div>

              <div className="chart-panel mantis-bar-card" style={{ marginBottom: 20 }}>
                <div className="mantis-bar-card-head">
                  <div>
                    <span className="mantis-bar-kicker">Perbandingan Waktu</span>
                    <strong className="mantis-bar-value mono">
                      {chartType === 'steps'
                        ? 'Langkah algoritma'
                        : `${visibleSummary.avgIterativeNs.toFixed(1)} ns`}
                    </strong>
                  </div>
                  <div className="mantis-bar-legend">
                    <span><i style={{ background: '#4680ff' }} />Iteratif</span>
                    <span><i style={{ background: '#fa8c16' }} />Rekursif</span>
                    {chartType === 'steps' && <span><i style={{ background: '#52c41a' }} />Teoritis</span>}
                  </div>
                </div>
                <div className="chart-box" style={{ height: 320 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === 'bar' ? (
                      <BarChart data={chartData} margin={{ top: 10, right: 20, left: 6, bottom: 14 }} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#edf1f5" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8c95a3' }} axisLine={{ stroke: '#edf1f5' }} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#8c95a3' }} unit=" ns" width={68} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(11, 79, 88, 0.06)' }}
                          formatter={(val, name) => [`${Number(val).toFixed(2)} ns`, name]}
                          labelFormatter={(lbl) => `Ukuran data (n): ${lbl}`}
                          contentStyle={{ borderRadius: 8, border: '1px solid #edf1f5', boxShadow: '0 6px 18px rgba(38,38,38,.10)', fontSize: 12 }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="Iteratif" fill="#4680ff" radius={[5, 5, 0, 0]} maxBarSize={32} isAnimationActive animationDuration={420} />
                        <Bar dataKey="Rekursif" fill="#fa8c16" radius={[5, 5, 0, 0]} maxBarSize={32} isAnimationActive animationDuration={420} />
                      </BarChart>
                    ) : chartType === 'line' ? (
                      <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 6, bottom: 14 }}>
                        <defs>
                          <linearGradient id="benchmarkIterativeFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4680ff" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#4680ff" stopOpacity={0.04} />
                          </linearGradient>
                          <linearGradient id="benchmarkRecursiveFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#fa8c16" stopOpacity={0.24} />
                            <stop offset="100%" stopColor="#fa8c16" stopOpacity={0.03} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#edf1f5" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8c95a3' }} axisLine={{ stroke: '#edf1f5' }} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#8c95a3' }} unit=" ns" width={68} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(val, name) => [`${Number(val).toFixed(2)} ns`, name]}
                          labelFormatter={(lbl) => `Ukuran data (n): ${lbl}`}
                          contentStyle={{ borderRadius: 8, border: '1px solid #edf1f5', boxShadow: '0 6px 18px rgba(38,38,38,.10)', fontSize: 12 }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Area type="monotone" dataKey="Iteratif" fill="url(#benchmarkIterativeFill)" stroke="#4680ff" strokeWidth={2.5} dot={{ r: 3.5, fill: '#4680ff', strokeWidth: 2, stroke: '#ffffff' }} activeDot={{ r: 5, fill: '#4680ff', stroke: '#ffffff', strokeWidth: 2 }} isAnimationActive animationDuration={420} />
                        <Area type="monotone" dataKey="Rekursif" fill="url(#benchmarkRecursiveFill)" stroke="#fa8c16" strokeWidth={2.5} dot={{ r: 3.5, fill: '#fa8c16', strokeWidth: 2, stroke: '#ffffff' }} activeDot={{ r: 5, fill: '#fa8c16', stroke: '#ffffff', strokeWidth: 2 }} isAnimationActive animationDuration={420} />
                      </AreaChart>
                    ) : (
                      <BarChart data={chartData} margin={{ top: 10, right: 20, left: 6, bottom: 14 }} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#edf1f5" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8c95a3' }} axisLine={{ stroke: '#edf1f5' }} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#8c95a3' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(11, 79, 88, 0.06)' }}
                          contentStyle={{ borderRadius: 8, border: '1px solid #c5d0d4', fontSize: 12 }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="Langkah Iteratif" fill="#4680ff" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive animationDuration={420} />
                        <Bar dataKey="Kedalaman Rekursif" fill="#fa8c16" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive animationDuration={420} />
                        <Bar dataKey="log2(n)+1" fill="#52c41a" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive animationDuration={420} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>

              <h3 style={{ margin: '0 0 10px', fontSize: '0.95rem' }}>
                Tabel Perbandingan Waktu Eksekusi
              </h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Ukuran Data (n)</th>
                      <th>Skenario</th>
                      <th>Target</th>
                      <th className="num">⌊log₂(n)⌋+1</th>
                      <th className="num">Langkah Iteratif</th>
                      <th className="num">Kedalaman Rekursif</th>
                      <th className="num">Iteratif (ns)</th>
                      <th className="num">Rekursif (ns)</th>
                      <th>Lebih Cepat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePoints.map((p, idx) => (
                      <tr
                        key={`${p.scenario}-${p.inputSize}-${idx}`}
                        className="benchmark-row-enter"
                        style={{ animationDelay: `${Math.min(idx * 35, 420)}ms` }}
                      >
                        <td className="mono" style={{ fontWeight: 700 }}>{formatNumber(p.inputSize)}</td>
                        <td>
                          <span className={`badge ${p.scenario === 'best' ? 'badge-success' : p.scenario === 'average' ? 'badge-info' : 'badge-danger'}`}>
                            {p.scenario.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>{p.targetLabel}</td>
                        <td className="num mono">{p.theoreticalLog}</td>
                        <td className="num mono">{p.iterativeSteps}</td>
                        <td className="num mono">{p.recursiveDepth}</td>
                        <td className="num mono" style={{ fontWeight: p.faster === 'Iteratif' ? 800 : 500, color: p.faster === 'Iteratif' ? '#0b4f58' : 'inherit' }}>
                          {p.iterativeNs.toFixed(2)}
                        </td>
                        <td className="num mono" style={{ fontWeight: p.faster === 'Rekursif' ? 800 : 500, color: p.faster === 'Rekursif' ? '#b45309' : 'inherit' }}>
                          {p.recursiveNs.toFixed(2)}
                        </td>
                        <td>
                          <span className={`badge ${p.faster === 'Iteratif' ? 'badge-iter' : p.faster === 'Rekursif' ? 'badge-rec' : 'badge-neutral'}`}>
                            {p.faster} {p.diffPercent > 0 ? `(+${p.diffPercent.toFixed(1)}%)` : ''}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {}
      <div className="card">
        <div className="card-header">
          <div className="card-title-group">
            <h2>Ringkasan Kompleksitas Algoritma</h2>
            <p>Perbandingan kompleksitas waktu dan memori yang digunakan dalam laporan analisis.</p>
          </div>
        </div>
        <div className="card-body">
          <div className="algorithm-summary-grid">
            <div className="algorithm-summary-card">
              <span className="algorithm-summary-name">Binary Search Iteratif</span>
              <strong className="algorithm-summary-formula mono">O(log n)</strong>
              <span>Waktu rata-rata dan terburuk</span>
              <span className="algorithm-summary-space">Ruang O(1)</span>
            </div>
            <div className="algorithm-summary-card rec">
              <span className="algorithm-summary-name">Binary Search Rekursif</span>
              <strong className="algorithm-summary-formula mono">O(log n)</strong>
              <span>Waktu rata-rata dan terburuk</span>
              <span className="algorithm-summary-space">Ruang O(log n)</span>
            </div>
            <div className="algorithm-summary-card">
              <span className="algorithm-summary-name">Merge Sort Iteratif</span>
              <strong className="algorithm-summary-formula mono">O(n log n)</strong>
              <span>Waktu pada semua kasus</span>
              <span className="algorithm-summary-space">Ruang O(n)</span>
            </div>
            <div className="algorithm-summary-card rec">
              <span className="algorithm-summary-name">Merge Sort Rekursif</span>
              <strong className="algorithm-summary-formula mono">O(n log n)</strong>
              <span>Waktu pada semua kasus</span>
              <span className="algorithm-summary-space">Ruang O(n) + O(log n)</span>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Algoritma</th>
                  <th>Kasus Terbaik</th>
                  <th>Kasus Rata-rata</th>
                  <th>Kasus Terburuk</th>
                  <th>Kompleksitas Ruang</th>
                  <th>Penjelasan Singkat</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Binary Search Iteratif</strong></td>
                  <td className="mono">O(1)</td>
                  <td className="mono">O(log n)</td>
                  <td className="mono">O(log n)</td>
                  <td className="mono" style={{ color: '#059669', fontWeight: 700 }}>O(1)</td>
                  <td>Tidak menggunakan call stack sehingga memori tambahan tetap konstan.</td>
                </tr>
                <tr>
                  <td><strong>Binary Search Rekursif</strong></td>
                  <td className="mono">O(1)</td>
                  <td className="mono">O(log n)</td>
                  <td className="mono">O(log n)</td>
                  <td className="mono" style={{ color: '#b45309', fontWeight: 700 }}>O(log n)</td>
                  <td>Setiap pemanggilan fungsi menambah satu frame pada call stack.</td>
                </tr>
                <tr>
                  <td><strong>Merge Sort Iteratif</strong></td>
                  <td className="mono">O(n log n)</td>
                  <td className="mono">O(n log n)</td>
                  <td className="mono">O(n log n)</td>
                  <td className="mono">O(n)</td>
                  <td>Penggabungan dilakukan dari bawah ke atas sehingga tidak menggunakan rekursi.</td>
                </tr>
                <tr>
                  <td><strong>Merge Sort Rekursif</strong></td>
                  <td className="mono">O(n log n)</td>
                  <td className="mono">O(n log n)</td>
                  <td className="mono">O(n log n)</td>
                  <td className="mono">O(n) + O(log n)</td>
                  <td>Pembagian dilakukan dari atas ke bawah dengan kedalaman rekursi mendekati log₂(n).</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="card code-preview-card">
        <div className="card-header">
          <div className="card-title-group">
            <h2>Implementasi Binary Search</h2>
            <p>Potongan kode Golang yang digunakan pada backend.</p>
          </div>
          <div className="segmented" role="tablist" aria-label="Pilihan kode Binary Search">
            <button
              type="button"
              className={`seg-btn ${codeMode === 'iterative' ? 'active-iter' : ''}`}
              onClick={() => setCodeMode('iterative')}
            >
              Kode Iteratif
            </button>
            <button
              type="button"
              className={`seg-btn ${codeMode === 'recursive' ? 'active-rec' : ''}`}
              onClick={() => setCodeMode('recursive')}
            >
              Kode Rekursif
            </button>
          </div>
        </div>
        <div className="code-preview-body">
          <pre><code>{codeMode === 'iterative' ? ITERATIVE_CODE : RECURSIVE_CODE}</code></pre>
        </div>
      </div>
      <div className="card reference-card">
        <div className="card-header">
          <div className="card-title-group">
            <h2>Referensi</h2>
            <p>Daftar pustaka utama yang digunakan dalam laporan.</p>
          </div>
        </div>
        <div className="reference-list">
          <div><span>[1]</span><p>E. Demaine, J. Ku, and J. Solomon, <a href="https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/" target="_blank" rel="noreferrer">“Introduction to Algorithms,”</a> MIT OpenCourseWare, 2020. [Online]. Available.</p></div>
          <div><span>[2]</span><p>Wikipedia contributors, <a href="https://en.wikipedia.org/wiki/Binary_search" target="_blank" rel="noreferrer">“Binary search,”</a> Wikipedia, The Free Encyclopedia. [Online]. Available.</p></div>
          <div><span>[3]</span><p>Wikipedia contributors, <a href="https://en.wikipedia.org/wiki/Merge_sort" target="_blank" rel="noreferrer">“Merge sort,”</a> Wikipedia, The Free Encyclopedia. [Online]. Available.</p></div>
          <div><span>[4]</span><p>A. Asaniczka, <a href="https://www.kaggle.com/datasets/asaniczka/amazon-products-dataset-2023-1-4m-products" target="_blank" rel="noreferrer">“Amazon Products Dataset 2023,”</a> Kaggle, 2023. [Online]. Available.</p></div>
          <div><span>[5]</span><p>The Go Authors, <a href="https://go.dev/ref/spec" target="_blank" rel="noreferrer">“The Go Programming Language Specification,”</a> 2026. [Online]. Available.</p></div>
          <div><span>[6]</span><p>Meta Platforms, Inc., <a href="https://react.dev/learn" target="_blank" rel="noreferrer">“React Learn,”</a> 2026. [Online]. Available.</p></div>
        </div>
      </div>
    </div>
  );
}
