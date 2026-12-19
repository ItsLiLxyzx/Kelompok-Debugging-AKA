import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipForward, RotateCcw } from 'lucide-react';
import { formatNumber } from '../api';

const FIELD_RANGE_LABELS = {
  price: ['harga terendah', 'harga tertinggi'],
  stars: ['rating terendah', 'rating tertinggi'],
  reviews: ['ulasan terendah', 'ulasan tertinggi'],
  title: ['nama A–Z (awal)', 'nama A–Z (akhir)'],
};

const BAR_COUNT = 160;


export default function SearchBarVisualizer({
  field = 'stars',
  inputSize = 1000,
  iterativeTrace = [],
  recursiveTrace = [],
  defaultAlgorithm = 'iterative',
  autoPlay = false,
  activeStepIdx,
  onStepChange,
  onAlgorithmChange,
}) {
  const [algo, setAlgo] = useState(defaultAlgorithm === 'recursive' ? 'recursive' : 'iterative');
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (defaultAlgorithm === 'iterative' || defaultAlgorithm === 'recursive') {
      setAlgo(defaultAlgorithm);
    }
  }, [defaultAlgorithm]);

  const trace = algo === 'recursive'
    ? (recursiveTrace.length > 0 ? recursiveTrace : iterativeTrace)
    : (iterativeTrace.length > 0 ? iterativeTrace : recursiveTrace);

  useEffect(() => {
    if (!autoPlay || trace.length === 0) return;
    onStepChange(0);
    setPlaying(true);
  }, [autoPlay, trace.length]);

  const safeIdx = trace.length > 0 ? Math.min(activeStepIdx ?? 0, trace.length - 1) : 0;
  const current = trace[safeIdx] || null;
  const maxIdx = Math.max(1, inputSize - 1);

  
  const targetIdx = useMemo(() => {
    if (trace.length === 0) return -1;
    const found = trace.find((t) => t.decision === 'FOUND');
    if (found) return found.mid;
    return trace[trace.length - 1].mid;
  }, [trace]);

  
  useEffect(() => {
    if (!playing || trace.length === 0) return;
    if (safeIdx >= trace.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      onStepChange(Math.min(trace.length - 1, safeIdx + 1));
    }, 650);
    return () => clearTimeout(timer);
  }, [playing, safeIdx, trace.length, onStepChange]);

  
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const width = Math.max(300, wrap.clientWidth);
    const height = 172;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padX = 10;
    const topPad = 24;
    const bottomAxisH = 26;
    const chartH = height - topPad - bottomAxisH;
    const innerW = width - padX * 2;
    const stepW = innerW / BAR_COUNT;
    const barW = Math.max(1.2, stepW * 0.66);

    
    const toBucket = (idx) => Math.max(0, Math.min(BAR_COUNT - 1, Math.round((idx / maxIdx) * (BAR_COUNT - 1))));

    const lowB = current ? toBucket(current.low) : 0;
    const highB = current ? toBucket(current.high) : BAR_COUNT - 1;
    const midB = current ? toBucket(current.mid) : -1;
    const targetB = targetIdx >= 0 ? toBucket(targetIdx) : -1;
    const isFound = current?.decision === 'FOUND';

    
    const [leftLbl, rightLbl] = FIELD_RANGE_LABELS[field] || FIELD_RANGE_LABELS.price;
    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'left';
    ctx.fillText(leftLbl, padX, 14);
    ctx.textAlign = 'right';
    ctx.fillText(rightLbl, width - padX, 14);

    
    for (let i = 0; i < BAR_COUNT; i++) {
      const ratio = i / (BAR_COUNT - 1);
      const bh = Math.max(16, (0.17 + ratio * 0.83) * chartH);
      const x = padX + i * stepW;
      const y = topPad + (chartH - bh);

      let color = '#d5dfe3'; 
      if (i >= lowB && i <= highB) {
        color = '#61ebd3'; 
      }
      if (i === midB) {
        color = isFound ? '#16a34a' : '#ea580c'; 
      }

      ctx.fillStyle = color;
      ctx.fillRect(x, y, barW, bh);
    }

    
    const axisY = topPad + chartH;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, axisY + 0.5);
    ctx.lineTo(width, axisY + 0.5);
    ctx.stroke();

    
    if (midB >= 0) {
      const midX = padX + midB * stepW + barW / 2;
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = isFound ? '#15803d' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(isFound ? 'ditemukan' : 'mid', Math.max(22, Math.min(width - 22, midX)), axisY + 17);
    }

    
    if (targetB >= 0) {
      const tx = padX + targetB * stepW + barW / 2;
      const ty = axisY + 6;
      ctx.fillStyle = '#0f2429';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 6, ty + 12);
      ctx.lineTo(tx + 6, ty + 12);
      ctx.closePath();
      ctx.fill();
    }
  }, [field, current, maxIdx, targetIdx]);

  
  useEffect(() => {
    const onResize = () => onStepChange((s) => s);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [onStepChange]);

  const handleToggleAlgo = (next) => {
    setPlaying(false);
    setAlgo(next);
    onStepChange(0);
    if (onAlgorithmChange) onAlgorithmChange(next);
  };

  if (trace.length === 0) return null;

  return (
    <div className={`viz-wrapper search-viz ${playing ? 'is-playing' : ''}`}>
      <div className="viz-toolbar">
        <div className="viz-segmented" role="tablist" aria-label="Pilih visualisasi">
          <button
            type="button"
            className={`viz-seg-btn ${algo === 'iterative' ? 'active' : ''}`}
            onClick={() => handleToggleAlgo('iterative')}
          >
            Iteratif
          </button>
          <button
            type="button"
            className={`viz-seg-btn ${algo === 'recursive' ? 'active' : ''}`}
            onClick={() => handleToggleAlgo('recursive')}
          >
            Rekursif
          </button>
        </div>

        <div className="viz-controls">
          <span className="viz-step-text mono">
            Langkah {current?.step || 1}/{trace.length}
            {algo === 'recursive' ? ` · Kedalaman ${current?.depth || 1}` : ''}
            {' · '}mid = {formatNumber(current?.mid || 0)}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              if (safeIdx >= trace.length - 1) onStepChange(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? 'Jeda' : 'Mulai'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setPlaying(false);
              onStepChange(Math.min(trace.length - 1, safeIdx + 1));
            }}
            disabled={safeIdx >= trace.length - 1}
            title="Pindah ke langkah berikutnya"
          >
            <SkipForward size={13} />
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setPlaying(false);
              onStepChange(0);
            }}
            title="Mulai dari awal"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className="viz-canvas-frame" ref={wrapRef}>
        <canvas ref={canvasRef} style={{ display: 'block', width: '100%' }} />
      </div>

      <div className="viz-legend">
        <span><i style={{ background: '#d5dfe3' }} />di luar ruang cari</span>
        <span><i style={{ background: '#45e6cc' }} />ruang cari</span>
        <span><i style={{ background: '#ea580c' }} />elemen tengah (mid)</span>
        <span><i style={{ background: '#16a34a' }} />ditemukan</span>
        <span className="viz-legend-meta mono">
          {current?.decision || ''} · {current?.midValue || ''}
        </span>
      </div>
    </div>
  );
}
