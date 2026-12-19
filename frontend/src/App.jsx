import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  BarChart3,
  Database,
  ListOrdered,
  Binary,
  Bug,
  Pencil,
  RefreshCw,
  ArrowDown,
  Cpu,
  Layers,
  LayoutDashboard,
  FlaskConical,
  UserRound,
  Table2,
  Star,
} from 'lucide-react';
import { api, formatNumber, formatPrice } from './api';
import SortingSection from './components/SortingSection';
import SearchSection from './components/SearchSection';
import BenchmarkSection from './components/BenchmarkSection';
import CatalogSection from './components/CatalogSection';
import DatasetModal from './components/DatasetModal';
import TeamModal from './components/TeamModal';
import Reveal from './components/Reveal';
import AnimatedNumber from './components/AnimatedNumber';

const STORAGE_TEAM_KEY = 'debugging_team_members_v1';
const STORAGE_COURSE_KEY = 'debugging_course_info_v1';

const DEFAULT_MEMBERS = [
  { name: 'Khairil Ikhsan Hasibuan', nim: '109082500174' },
  { name: 'Muh. Dzaky Luthfi', nim: '109082530015' },
  { name: 'Henda Somantri Praja', nim: '109082500066' },
];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function App() {
  const [status, setStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [rerunningSort, setRerunningSort] = useState(false);
  const [showDatasetModal, setShowDatasetModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [error, setError] = useState('');
  const [datasetVersion, setDatasetVersion] = useState(0);
  const [activeSection, setActiveSection] = useState('ringkasan');
  const scrollProgressRef = useRef(null);

  const [members, setMembers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TEAM_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_MEMBERS;
    } catch {
      return DEFAULT_MEMBERS;
    }
  });

  const [courseInfo, setCourseInfo] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_COURSE_KEY);
      return saved ? JSON.parse(saved) : { kelas: 'Analisis Kompleksitas Algoritma · Semester Ganjil 2026/2027' };
    } catch {
      return { kelas: 'Analisis Kompleksitas Algoritma · Semester Ganjil 2026/2027' };
    }
  });

  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    setError('');
    try {
      const st = await api.getStatus();
      setStatus(st);
      if (!st.loaded) setShowDatasetModal(true);
    } catch (err) {
      setError(`Tidak dapat terhubung ke backend Go (${err.message}). Pastikan server Go berjalan di port 8080.`);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    let frameId = 0;

    const updateScrollProgress = () => {
      frameId = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0
        ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100))
        : 0;
      if (scrollProgressRef.current) {
        scrollProgressRef.current.style.width = `${progress}%`;
      }
    };

    const handleScroll = () => {
      if (!frameId) frameId = window.requestAnimationFrame(updateScrollProgress);
    };

    updateScrollProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const sections = ['ringkasan', 'sorting', 'searching', 'benchmark', 'catalog', 'tim']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!sections.length || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveSection(visible.target.id);
      },
      { rootMargin: '-18% 0px -68% 0px', threshold: [0.01, 0.2] }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const handleRerunSort = async (field) => {
    setRerunningSort(true);
    setError('');
    try {
      const res = await api.runSortBenchmark({ field });
      setStatus((prev) => (prev ? { ...prev, sortBenchmark: res } : prev));
    } catch (err) {
      setError(err.message);
    } finally {
      setRerunningSort(false);
    }
  };

  const handleDatasetLoaded = (newStatus) => {
    setStatus(newStatus);
    setDatasetVersion((v) => v + 1);
  };

  const handleSaveTeam = (nextMembers, nextCourse) => {
    setMembers(nextMembers);
    setCourseInfo(nextCourse);
    try {
      localStorage.setItem(STORAGE_TEAM_KEY, JSON.stringify(nextMembers));
      localStorage.setItem(STORAGE_COURSE_KEY, JSON.stringify(nextCourse));
    } catch {
      
    }
  };

  const totalProducts = status?.totalProducts || 0;

  return (
    <div className="app-shell">
      <aside className="mantis-sidebar">
        <a href="#top" className="sidebar-brand">
          <span className="sidebar-brand-icon">
            <img src={`${import.meta.env.BASE_URL}debugging-logo.png`} alt="Logo Kelompok Debugging" />
          </span>
          <span>
            <strong>Tugas AKA</strong>
            <small>Kelompok Debugging</small>
          </span>
        </a>

        <div className="sidebar-label">Navigasi</div>
        <nav className="sidebar-nav" aria-label="Navigasi dashboard">
          <a href="#ringkasan" className={`sidebar-link ${activeSection === 'ringkasan' ? 'active' : ''}`}>
            <LayoutDashboard size={17} /> Ringkasan
          </a>
          <a href="#sorting" className={`sidebar-link ${activeSection === 'sorting' ? 'active' : ''}`}>
            <ListOrdered size={17} /> Pengurutan
          </a>
          <a href="#searching" className={`sidebar-link ${activeSection === 'searching' ? 'active' : ''}`}>
            <Search size={17} /> Pencarian
          </a>
          <a href="#benchmark" className={`sidebar-link ${activeSection === 'benchmark' ? 'active' : ''}`}>
            <FlaskConical size={17} /> Pengujian
          </a>
          <a href="#catalog" className={`sidebar-link ${activeSection === 'catalog' ? 'active' : ''}`}>
            <Table2 size={17} /> Data Produk
          </a>
          <a href="#tim" className={`sidebar-link ${activeSection === 'tim' ? 'active' : ''}`}>
            <UserRound size={17} /> Tim
          </a>
        </nav>

        <div className="sidebar-status">
          <span className={`sidebar-status-dot ${status?.loaded ? 'loaded' : ''}`} />
          <div>
            <strong>{status?.loaded ? 'Dataset aktif' : 'Dataset belum dimuat'}</strong>
            <small>{status?.loaded ? `${formatNumber(totalProducts)} produk` : 'Unggah CSV untuk mulai'}</small>
          </div>
        </div>
      </aside>

      {}
      <header className="navbar">
        <div ref={scrollProgressRef} className="scroll-progress" aria-hidden="true" />
        <div className="navbar-inner">
          <a href="#top" className="nav-brand">
            <span className="nav-logo">
              <Binary size={18} />
            </span>
            <span>Kelompok Debugging</span>
          </a>

          <nav className="nav-links" aria-label="Navigasi utama">
            <a href="#ringkasan" className={`nav-link ${activeSection === 'ringkasan' ? 'active' : ''}`}>Ringkasan</a>
            <a href="#sorting" className={`nav-link ${activeSection === 'sorting' ? 'active' : ''}`}>Pengurutan</a>
            <a href="#searching" className={`nav-link ${activeSection === 'searching' ? 'active' : ''}`}>Pencarian</a>
            <a href="#benchmark" className={`nav-link ${activeSection === 'benchmark' ? 'active' : ''}`}>Pengujian</a>
            <a href="#catalog" className={`nav-link ${activeSection === 'catalog' ? 'active' : ''}`}>Data Produk</a>
            <a href="#tim" className={`nav-link ${activeSection === 'tim' ? 'active' : ''}`}>Tim</a>
          </nav>

          <div className="nav-actions">
            <button className="btn btn-outline btn-sm" onClick={() => setShowDatasetModal(true)}>
              <Database size={14} /> Dataset Kaggle
            </button>
            <button className={`btn btn-primary btn-sm process-button ${loadingStatus ? 'is-loading' : ''}`} onClick={fetchStatus} disabled={loadingStatus} title="Refresh status">
              <RefreshCw size={13} className={loadingStatus ? 'spin' : ''} />
            </button>
          </div>
        </div>
      </header>

      <section className="dashboard-top" id="top">
        <div className="dashboard-title-row">
          <div>
            <div className="dashboard-breadcrumb">Dashboard / Ringkasan</div>
            <h1>Analisis Binary Search</h1>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => setShowDatasetModal(true)}>
            <Database size={14} /> Kelola Dataset
          </button>
        </div>

        <div className="dashboard-metrics">
          <article className="metric-card">
            <div className="metric-card-head">
              <span className="metric-label">Total Produk</span>
              <span className="metric-icon blue"><Database size={16} /></span>
            </div>
            <div className="metric-value mono">
              <AnimatedNumber value={totalProducts} formatter={(v) => formatNumber(Math.round(v))} />
            </div>
            <div className="metric-note">{status?.loaded ? 'Dataset aktif' : 'Belum ada dataset'}</div>
          </article>

          <article className="metric-card">
            <div className="metric-card-head">
              <span className="metric-label">Waktu Pemuatan</span>
              <span className="metric-icon green"><Cpu size={16} /></span>
            </div>
            <div className="metric-value mono">
              {status?.loaded
                ? <><AnimatedNumber value={status.loadTimeMs} formatter={(v) => Math.round(v).toString()} /> ms</>
                : '-'}
            </div>
            <div className="metric-note">{status?.loaded ? 'Pengurutan selesai' : 'Menunggu dataset'}</div>
          </article>

          <article className="metric-card">
            <div className="metric-card-head">
              <span className="metric-label">Rentang Harga</span>
              <span className="metric-icon amber"><BarChart3 size={16} /></span>
            </div>
            <div className="metric-value metric-value-small mono">
              {status?.loaded ? `${formatPrice(status.minPrice)}–${formatPrice(status.maxPrice)}` : '-'}
            </div>
            <div className="metric-note">{status?.loaded ? 'Harga produk' : 'Belum tersedia'}</div>
          </article>

          <article className="metric-card">
            <div className="metric-card-head">
              <span className="metric-label">Rata-rata Rating</span>
              <span className="metric-icon red"><Star size={16} /></span>
            </div>
            <div className="metric-value mono">
              {status?.loaded
                ? <><AnimatedNumber value={status.avgStars} formatter={(v) => v.toFixed(2)} /> <span className="metric-star">★</span></>
                : '-'}
            </div>
            <div className="metric-note">{status?.loaded ? 'Skala rating 1–5' : 'Belum tersedia'}</div>
          </article>
        </div>
      </section>

      <main className="main-container">
        {error && <div className="alert alert-error" style={{ marginTop: 18 }}>{error}</div>}

        {}
        <Reveal as="section" id="ringkasan" className="section-block">
          <div className="section-heading">
            <div>
              <div className="section-kicker">Profil Tugas</div>
              <h2>Ringkasan Implementasi</h2>
              <p>{courseInfo?.kelas || 'Analisis Kompleksitas Algoritma · Semester Ganjil 2026/2027'}</p>
            </div>
          </div>

          <div className="overview-grid">
            <Reveal className="feature-box">
              <div className="f-icon"><Layers size={18} /></div>
              <h3>Pengurutan Merge Sort</h3>
              <p>Data diurutkan berdasarkan harga, rating, jumlah ulasan, atau nama ketika dataset dimuat.</p>
            </Reveal>
            <Reveal className="feature-box" delay={1}>
              <div className="f-icon"><Search size={18} /></div>
              <h3>Dua Implementasi Binary Search</h3>
              <p>Versi iteratif menggunakan ruang O(1), sedangkan versi rekursif menggunakan ruang O(log n). Setiap langkah dapat diamati pada visualisasi.</p>
            </Reveal>
            <Reveal className="feature-box" delay={2}>
              <div className="f-icon"><Cpu size={18} /></div>
              <h3>Kasus Terbaik dan Terburuk</h3>
              <p>Pengujian dilakukan pada berbagai ukuran data untuk mengamati kasus terbaik, rata-rata, dan terburuk beserta hasil pengukuran nanosekon.</p>
            </Reveal>
            <Reveal className="feature-box" delay={3}>
              <div className="f-icon"><ListOrdered size={18} /></div>
              <h3>Dataset Amazon</h3>
              <p>Aplikasi dapat memuat data dari file <code>amazon_products.csv</code> melalui folder <code>data/</code>, path lokal, atau unggahan.</p>
            </Reveal>
          </div>
        </Reveal>

        {}
        <Reveal as="section" id="sorting" className="section-block">
          <div className="section-heading">
            <div>
              <div className="section-kicker">Tahap 1 · Pra-Pencarian</div>
              <h2>Pengurutan Data</h2>
              <p>Visualisasi Merge Sort iteratif dan rekursif beserta hasil pengukuran waktu serta jumlah perbandingan.</p>
            </div>
          </div>

          <SortingSection
            sortBenchmark={status?.sortBenchmark}
            onRerun={handleRerunSort}
            loading={rerunningSort}
          />
        </Reveal>

        {}
        <Reveal as="section" id="searching" className="section-block">
          <div className="section-heading">
            <div>
              <div className="section-kicker">Tahap 2 · Pencarian Cepat</div>
              <h2>Pencarian dengan Binary Search</h2>
                <p>Masukkan nilai target dan ukuran data, pilih implementasi, lalu amati perubahan ruang pencarian pada setiap langkah.</p>
            </div>
          </div>

          <SearchSection
            totalProducts={totalProducts}
            datasetLoaded={Boolean(status?.loaded)}
            onOpenDataset={() => setShowDatasetModal(true)}
          />
        </Reveal>

        {}
        <Reveal as="section" id="benchmark" className="section-block">
          <div className="section-heading">
            <div>
              <div className="section-kicker">Tahap 3 · Analisis Kompleksitas</div>
              <h2>Perbandingan Waktu Eksekusi</h2>
              <p>Bandingkan hasil melalui grafik, tabel pengukuran, dan berkas CSV yang dapat digunakan sebagai lampiran laporan.</p>
            </div>
          </div>

          <BenchmarkSection key={`bench-${datasetVersion}`} totalProducts={totalProducts} />
        </Reveal>

        {}
        <Reveal as="section" id="catalog" className="section-block">
          <div className="section-heading">
            <div>
              <div className="section-kicker">Eksplorasi Data</div>
              <h2>Katalog Produk Terurut</h2>
              <p>Menampilkan data produk hasil pengurutan Merge Sort yang digunakan oleh Binary Search.</p>
            </div>
          </div>

          <CatalogSection datasetVersion={datasetVersion} datasetLoaded={Boolean(status?.loaded)} />
        </Reveal>

        {}
        <Reveal as="section" id="tim" className="section-block">
          <div className="section-heading">
            <div>
              <div className="section-kicker">Tim Penyusun</div>
              <h2>Kelompok Debugging</h2>
              <p>{courseInfo?.kelas || 'Analisis Kompleksitas Algoritma · Semester Ganjil 2026/2027'}</p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => setShowTeamModal(true)}>
              <Pencil size={13} /> Edit Anggota
            </button>
          </div>

          <div className="team-grid">
            {members.map((m, idx) => (
              <Reveal key={`${m.name}-${idx}`} className="team-card" delay={idx % 4}>
                <div className="team-card-avatar">{getInitials(m.name)}</div>
                <div>
                  <h4>{m.name}</h4>
                  <p className="mono">{m.nim || 'Anggota Tim'}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Reveal>
      </main>

      <footer className="footer">
        <div style={{ marginBottom: 4 }}>
          <strong>Kelompok Debugging</strong> · Tugas Besar Analisis Kompleksitas Algoritma (Semester Ganjil 2026/2027)
        </div>
        <div>
          Backend Golang · Frontend React.js · Dataset Amazon Products 2023 (Kaggle)
        </div>
        <div className="footer-theme">
          Theme by{' '}
          <a href="https://mantisdashboard.com/vue/" target="_blank" rel="noreferrer">
            Mantis Vue
          </a>
        </div>
      </footer>

      {showDatasetModal && (
        <DatasetModal
          status={status}
          onClose={() => setShowDatasetModal(false)}
          onLoaded={handleDatasetLoaded}
        />
      )}

      {showTeamModal && (
        <TeamModal
          members={members}
          courseInfo={courseInfo}
          onSave={handleSaveTeam}
          onClose={() => setShowTeamModal(false)}
        />
      )}
    </div>
  );
}
