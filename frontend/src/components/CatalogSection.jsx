import React, { useState, useEffect, useCallback } from 'react';
import { ListOrdered, Star, Award, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, formatNumber, formatPrice } from '../api';

export default function CatalogSection({ datasetVersion, datasetLoaded = true }) {
  const [sortBy, setSortBy] = useState('price');
  const [order, setOrder] = useState('asc');
  const [minReviews, setMinReviews] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const loadPage = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getProducts({ sortBy, order, page, limit: 20, minReviews });
      setData(res);
    } catch {
      
    } finally {
      setLoading(false);
    }
  }, [sortBy, order, page, minReviews]);

  useEffect(() => {
    if (!datasetLoaded) {
      setLoading(false);
      setData(null);
      return;
    }
    loadPage();
  }, [loadPage, datasetVersion, datasetLoaded]);

  const handleSortChange = (nextSort) => {
    setSortBy(nextSort);
    setPage(1);
  };

  return (
    <div className={`card catalog-card ${loading ? 'is-loading' : ''}`}>
      <div className="card-header">
        <div className="card-title-group">
          <h2>
            <ListOrdered size={19} color="#0b4f58" />
            Katalog Produk Terurut
          </h2>
          <p>Telusuri produk hasil pengurutan Merge Sort berdasarkan harga, rating, ulasan, atau nama.</p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="select" style={{ width: 'auto' }} value={sortBy} onChange={(e) => handleSortChange(e.target.value)}>
            <option value="price">Urutkan berdasarkan harga</option>
            <option value="stars">Urutkan berdasarkan rating</option>
            <option value="reviews">Urutkan berdasarkan jumlah ulasan</option>
            <option value="title">Urutkan berdasarkan nama produk</option>
          </select>
          <select className="select" style={{ width: 'auto' }} value={order} onChange={(e) => { setOrder(e.target.value); setPage(1); }}>
            <option value="asc">Urutan kecil ke besar</option>
            <option value="desc">Urutan besar ke kecil</option>
          </select>
          <input
            type="number"
            min={0}
            className="input mono"
            style={{ width: 130 }}
            value={minReviews}
            onChange={(e) => { setMinReviews(Number(e.target.value) || 0); setPage(1); }}
            placeholder="Minimum ulasan"
            title="Filter minimum jumlah ulasan"
          />
        </div>
      </div>

      <div className="card-body">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="num">No</th>
                <th>Nama Produk</th>
                <th>Kategori</th>
                <th className="num">Harga</th>
                <th className="num">Rating</th>
                <th className="num">Ulasan</th>
                <th className="num">Terjual/Bln</th>
                <th>Tautan</th>
              </tr>
            </thead>
            <tbody>
              {!datasetLoaded ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>
                    Dataset belum dimuat. Pilih dataset CSV melalui tombol <strong>Dataset Kaggle</strong>.
                  </td>
                </tr>
              ) : loading && !data ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>
                    <span className="loading-inline"><span className="loading-spinner" /> Memuat data katalog...</span>
                  </td>
                </tr>
              ) : (data?.items || []).length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>
                    Tidak ada produk yang sesuai filter.
                  </td>
                </tr>
              ) : (
                data.items.map((p, i) => (
                  <tr key={p.asin + i}>
                    <td className="num mono" style={{ color: 'var(--text-muted)' }}>
                      {formatNumber((data.page - 1) * data.limit + i + 1)}
                    </td>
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
                    <td className="num mono" style={{ fontWeight: 700 }}>{formatPrice(p.price)}</td>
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
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data && (
          <div className="pagination">
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Halaman <strong>{formatNumber(data.page)}</strong> dari <strong>{formatNumber(data.totalPages)}</strong>
              {' · '}Total <strong>{formatNumber(data.total)}</strong> produk
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={data.page <= 1 || loading}
              >
                <ChevronLeft size={14} /> Sebelumnya
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                disabled={data.page >= data.totalPages || loading}
              >
                Berikutnya <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
