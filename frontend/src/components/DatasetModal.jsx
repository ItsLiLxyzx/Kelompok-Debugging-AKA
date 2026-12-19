import React, { useState } from 'react';
import { X, Database, Upload, FolderOpen, RefreshCw } from 'lucide-react';
import { api, formatNumber } from '../api';

export default function DatasetModal({ status, onClose, onLoaded }) {
  const [mode, setMode] = useState(status?.detectedCsvPath ? 'local' : 'upload'); 
  const [localPath, setLocalPath] = useState(status?.detectedCsvPath || '');
  const [maxRows, setMaxRows] = useState(100000);
  const [benchField, setBenchField] = useState('price');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      let nextStatus;
      if (mode === 'local') {
        nextStatus = await api.loadDataset({
          source: 'local',
          path: localPath.trim(),
          maxRows: Number(maxRows) || 0,
          field: benchField,
        });
      } else {
        if (!file) {
          throw new Error('Silakan pilih file amazon_products.csv terlebih dahulu.');
        }
        nextStatus = await api.uploadDataset(file, Number(maxRows) || 0, benchField);
      }
      onLoaded(nextStatus);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => { if (status?.loaded) onClose(); }}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={18} color="#0b4f58" />
            Muat Dataset Produk Amazon
          </h3>
          <button className="btn btn-outline btn-sm" onClick={onClose} type="button" disabled={loading || !status?.loaded}>
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="segmented" style={{ width: '100%', marginBottom: 18 }}>
              <button
                type="button"
                className={`seg-btn ${mode === 'upload' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setMode('upload')}
              >
                <Upload size={14} /> Upload CSV
              </button>
              <button
                type="button"
                className={`seg-btn ${mode === 'local' ? 'active' : ''}`}
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setMode('local')}
              >
                <FolderOpen size={14} /> Path Lokal
              </button>
            </div>

            {mode === 'upload' && (
              <div style={{ display: 'grid', gap: 14 }}>
                <div className="field">
                  <label>Pilih File Kaggle (<code>amazon_products.csv</code>)</label>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="input"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Mendukung kolom: <code>asin,title,imgUrl,productURL,stars,reviews,price,listPrice,category_id,isBestSeller,boughtInLastMonth</code>
                  </span>
                </div>
                <div className="field">
                  <label>Jumlah Baris yang Dimuat (0 = seluruh data)</label>
                  <input
                    type="number"
                    min={0}
                    className="input mono"
                    value={maxRows}
                    onChange={(e) => setMaxRows(e.target.value)}
                  />
                  <div className="preset-row">
                    {[10000, 50000, 100000, 250000, 0].map((v) => (
                      <button type="button" key={v} className="chip-btn mono" onClick={() => setMaxRows(v)}>
                        {v === 0 ? 'Seluruh data' : formatNumber(v)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {mode === 'local' && (
              <div style={{ display: 'grid', gap: 14 }}>
                <div className="field">
                  <label>Lokasi Lengkap File CSV pada Komputer</label>
                  <input
                    className="input mono"
                    value={localPath}
                    onChange={(e) => setLocalPath(e.target.value)}
                    placeholder="C:\path\to\amazon_products.csv"
                  />
                  {status?.detectedCsvPath ? (
                    <span style={{ fontSize: '0.75rem', color: '#059669' }}>
                      File terdeteksi: {status.detectedCsvPath} ({(status.detectedCsvSize / (1024 * 1024)).toFixed(1)} MB)
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Letakkan <code>amazon_products.csv</code> pada folder <code>data/</code> agar dapat ditemukan aplikasi.
                    </span>
                  )}
                </div>
                <div className="field">
                  <label>Batas Baris (0 = semua baris)</label>
                  <input
                    type="number"
                    min={0}
                    className="input mono"
                    value={maxRows}
                    onChange={(e) => setMaxRows(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="field" style={{ marginTop: 14 }}>
              <label>Atribut Utama untuk Pengujian Pengurutan Saat Pemuatan</label>
              <select className="select" value={benchField} onChange={(e) => setBenchField(e.target.value)}>
                <option value="price">Harga</option>
                <option value="stars">Rating</option>
                <option value="reviews">Jumlah Ulasan</option>
                <option value="title">Nama Produk</option>
              </select>
            </div>

            <div className="alert alert-info" style={{ marginTop: 16, marginBottom: 0 }}>
              Setelah dimuat, dataset diurutkan menggunakan Merge Sort iteratif dan rekursif.
            </div>

            {error && <div className="alert alert-error" style={{ marginTop: 14, marginBottom: 0 }}>{error}</div>}
          </div>

          <div className="modal-footer">
            {status?.loaded && (
              <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>
                Batal
              </button>
            )}
            <button type="submit" className={`btn btn-primary process-button ${loading ? 'is-loading' : ''}`} disabled={loading}>
              {loading ? <RefreshCw size={15} className="spin" /> : <Database size={15} />}
              {loading ? 'Memuat & Mengurutkan...' : 'Muat Dataset & Jalankan Pengurutan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
