import React, { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, RefreshCw, Download, CheckCircle2, Layers } from 'lucide-react';
import { exportToCSV, formatNumber } from '../api';
import SortBarVisualizer from './SortBarVisualizer';

const FIELD_LABELS = {
  price: 'Harga (Price)',
  stars: 'Rating (Stars)',
  reviews: 'Ulasan (Reviews)',
  title: 'Nama Produk (Title)',
};

export default function SortingSection({ sortBenchmark, onRerun, loading }) {
  const [metric, setMetric] = useState('time'); 
  const [selectedField, setSelectedField] = useState(sortBenchmark?.field || 'price');

  if (!sortBenchmark || !sortBenchmark.points?.length) {
    return (
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Pengurutan akan dimulai setelah dataset dimuat.
          </p>
        </div>
      </div>
    );
  }

  const chartData = sortBenchmark.points.map((pt) => ({
    sizeLabel: formatNumber(pt.inputSize),
    inputSize: pt.inputSize,
    Iteratif: metric === 'time' ? pt.iterativeMs : pt.iterativeComparisons,
    Rekursif: metric === 'time' ? pt.recursiveMs : pt.recursiveComparisons,
    depth: pt.recursiveDepth,
    faster: pt.faster,
    diffPercent: pt.diffPercent,
  }));

  const fieldData = (sortBenchmark.fieldTimings || []).map((f) => ({
    name: f.label.replace(/\s*\(.*\)/, ''),
    fullLabel: f.label,
    Iteratif: f.iterativeMs,
    Rekursif: f.recursiveMs,
    count: f.count,
  }));

  const handleRerun = () => {
    onRerun(selectedField);
  };

  const handleExport = () => {
    const headers = [
      'Ukuran Data (n)',
      'Atribut',
      'Iteratif (ms)',
      'Rekursif (ms)',
      'Perbandingan Iteratif',
      'Perbandingan Rekursif',
      'Kedalaman Rekursi',
      'Lebih Cepat',
      'Selisih (%)',
    ];
    const rows = sortBenchmark.points.map((p) => [
      p.inputSize,
      sortBenchmark.field,
      p.iterativeMs,
      p.recursiveMs,
      p.iterativeComparisons,
      p.recursiveComparisons,
      p.recursiveDepth,
      p.faster,
      p.diffPercent,
    ]);
    exportToCSV(`benchmark-sorting-${sortBenchmark.field}.csv`, headers, rows);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title-group">
          <h2>
            <BarChart3 size={19} color="#0b4f58" />
            Pengukuran Merge Sort
          </h2>
          <p>
            Pengurutan dilakukan sebelum pencarian menggunakan <strong>Merge Sort iteratif dan rekursif</strong>.
            {' '}Atribut: <strong>{FIELD_LABELS[sortBenchmark.field] || sortBenchmark.field}</strong>
            {' · '}Jumlah data: <strong>{formatNumber(sortBenchmark.totalLoaded)}</strong> produk
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-success">
            <CheckCircle2 size={13} />
            Pengurutan selesai
          </span>
          <select
            className="select"
            style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }}
            value={selectedField}
            onChange={(e) => setSelectedField(e.target.value)}
            disabled={loading}
          >
            <option value="price">Urutkan berdasarkan harga</option>
            <option value="stars">Urutkan berdasarkan rating</option>
            <option value="reviews">Urutkan berdasarkan jumlah ulasan</option>
            <option value="title">Urutkan berdasarkan nama produk</option>
          </select>
          <button className={`btn btn-outline btn-sm process-button ${loading ? 'is-loading' : ''}`} onClick={handleRerun} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Jalankan Ulang
          </button>
          <button className="btn btn-outline btn-sm" onClick={handleExport}>
            <Download size={14} />
            Unduh CSV
          </button>
        </div>
      </div>

      <div className="card-body">
        <SortBarVisualizer field={sortBenchmark.field} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div className="segmented">
            <button
              className={`seg-btn ${metric === 'time' ? 'active' : ''}`}
              onClick={() => setMetric('time')}
            >
              Waktu Eksekusi (ms)
            </button>
            <button
              className={`seg-btn ${metric === 'comparisons' ? 'active' : ''}`}
              onClick={() => setMetric('comparisons')}
            >
              Jumlah Perbandingan
            </button>
          </div>
          <div className="legend-note">
            <span>
              <span className="dot-color" style={{ background: '#4680ff' }} />
              Merge Sort Iteratif — O(n log n) waktu, O(n) ruang
            </span>
            <span>
              <span className="dot-color" style={{ background: '#fa8c16' }} />
              Merge Sort Rekursif — O(n log n) waktu, O(n) + O(log n) stack
            </span>
          </div>
        </div>

        <div className="grid-chart-layout">
          <div className="chart-panel mantis-bar-card">
            <div className="mantis-bar-card-head">
              <div>
                <span className="mantis-bar-kicker">Pengukuran Pengurutan</span>
                <strong className="mantis-bar-value">
                  {metric === 'time' ? 'Waktu Eksekusi (ms)' : 'Jumlah Perbandingan'}
                </strong>
              </div>
              <div className="mantis-bar-legend">
                <span><i style={{ background: '#4680ff' }} />Iteratif</span>
                <span><i style={{ background: '#fa8c16' }} />Rekursif</span>
              </div>
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: 6, bottom: 8 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#edf1f5" vertical={false} />
                  <XAxis dataKey="sizeLabel" tick={{ fontSize: 11, fill: '#8c95a3' }} axisLine={{ stroke: '#edf1f5' }} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#8c95a3' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (metric === 'time' ? `${v}` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(70, 128, 255, 0.05)' }}
                    formatter={(val, name) => [
                      metric === 'time' ? `${Number(val).toFixed(3)} ms` : formatNumber(val),
                      name,
                    ]}
                    labelFormatter={(lbl) => `Ukuran data: ${lbl} produk`}
                    contentStyle={{ borderRadius: 8, border: '1px solid #edf1f5', boxShadow: '0 6px 18px rgba(38,38,38,.10)', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Iteratif" fill="#4680ff" radius={[5, 5, 0, 0]} maxBarSize={32} isAnimationActive animationDuration={480} />
                  <Bar dataKey="Rekursif" fill="#fa8c16" radius={[5, 5, 0, 0]} maxBarSize={32} isAnimationActive animationDuration={480} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="chart-panel mantis-bar-card">
            <div className="mantis-bar-card-head">
              <div>
                <span className="mantis-bar-kicker">Pengukuran per Atribut</span>
                <strong className="mantis-bar-value">Waktu Pengurutan (ms)</strong>
              </div>
              <div className="mantis-bar-legend">
                <span><i style={{ background: '#4680ff' }} />Iteratif</span>
                <span><i style={{ background: '#fa8c16' }} />Rekursif</span>
              </div>
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fieldData} margin={{ top: 8, right: 14, left: 0, bottom: 8 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#edf1f5" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#8c95a3' }} axisLine={{ stroke: '#edf1f5' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#8c95a3' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(70, 128, 255, 0.05)' }}
                    formatter={(val, name) => [`${Number(val).toFixed(2)} ms`, name]}
                    labelFormatter={(lbl, payload) => payload?.[0]?.payload?.fullLabel || lbl}
                    contentStyle={{ borderRadius: 8, border: '1px solid #edf1f5', boxShadow: '0 6px 18px rgba(38,38,38,.10)', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Iteratif" fill="#4680ff" radius={[5, 5, 0, 0]} maxBarSize={32} isAnimationActive animationDuration={480} />
                  <Bar dataKey="Rekursif" fill="#fa8c16" radius={[5, 5, 0, 0]} maxBarSize={32} isAnimationActive animationDuration={480} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="table-wrap" style={{ marginTop: 18 }}>
          <table>
            <thead>
              <tr>
                <th>Ukuran Data (n)</th>
                <th className="num">Iteratif (ms)</th>
                <th className="num">Rekursif (ms)</th>
                <th className="num">Perbandingan Iteratif</th>
                <th className="num">Perbandingan Rekursif</th>
                <th className="num">Kedalaman Rekursi</th>
                <th>Lebih Cepat</th>
              </tr>
            </thead>
            <tbody>
              {sortBenchmark.points.map((pt) => (
                <tr key={pt.inputSize}>
                  <td className="mono" style={{ fontWeight: 700 }}>{formatNumber(pt.inputSize)}</td>
                  <td className="num mono">{pt.iterativeMs.toFixed(3)}</td>
                  <td className="num mono">{pt.recursiveMs.toFixed(3)}</td>
                  <td className="num mono">{formatNumber(pt.iterativeComparisons)}</td>
                  <td className="num mono">{formatNumber(pt.recursiveComparisons)}</td>
                  <td className="num mono">{pt.recursiveDepth}</td>
                  <td>
                    <span className={`badge ${pt.faster === 'Iteratif' ? 'badge-iter' : pt.faster === 'Rekursif' ? 'badge-rec' : 'badge-neutral'}`}>
                      {pt.faster} {pt.diffPercent > 0 ? `(+${pt.diffPercent.toFixed(1)}%)` : ''}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
