import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipForward, RotateCcw, Shuffle } from 'lucide-react';

const SORT_BARS = 84;

function makeSeededArray(seed, count = SORT_BARS) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  const arr = Array.from({ length: count }, (_, i) => i + 1);
  for (let i = count - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildMergeSortFrames(initial, mode = 'iterative') {
  const arr = initial.slice();
  const n = arr.length;
  const frames = [
    { arr: arr.slice(), low: 0, high: n - 1, active: -1, mid: -1, label: 'Susunan data awal', done: false },
  ];

  const recordMerge = (left, mid, right) => {
    const tmp = arr.slice(left, right);
    let i = 0;
    const midOff = mid - left;
    let j = midOff;
    let k = left;

    
    frames.push({
      arr: arr.slice(),
      low: left,
      high: right - 1,
      active: mid,
      mid,
      label: `Merge [${left}..${right - 1}]`,
      done: false,
    });

    while (i < midOff && j < tmp.length) {
      if (tmp[i] <= tmp[j]) {
        arr[k] = tmp[i++];
      } else {
        arr[k] = tmp[j++];
      }
      k++;
    }
    while (i < midOff) arr[k++] = tmp[i++];
    while (j < tmp.length) arr[k++] = tmp[j++];

    frames.push({
      arr: arr.slice(),
      low: left,
      high: right - 1,
      active: Math.min(right - 1, k - 1),
      mid,
      label: `Selesai merge [${left}..${right - 1}]`,
      done: false,
    });
  };

  if (mode === 'iterative') {
    for (let width = 1; width < n; width *= 2) {
      for (let left = 0; left < n; left += 2 * width) {
        const mid = Math.min(left + width, n);
        const right = Math.min(left + 2 * width, n);
        if (mid < right) recordMerge(left, mid, right);
      }
    }
  } else {
    const sortRec = (left, right) => {
      if (right - left <= 1) return;
      const mid = left + Math.floor((right - left) / 2);
      sortRec(left, mid);
      sortRec(mid, right);
      recordMerge(left, mid, right);
    };
    sortRec(0, n);
  }

  frames.push({
    arr: arr.slice(),
    low: 0,
    high: n - 1,
    active: -1,
    mid: -1,
    label: 'Seluruh data terurut',
    done: true,
  });

  return frames;
}


export default function SortBarVisualizer({ field = 'price' }) {
  const [mode, setMode] = useState('iterative');
  const [seed, setSeed] = useState(2026);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  const initial = useMemo(() => makeSeededArray(seed, SORT_BARS), [seed]);
  const frames = useMemo(() => buildMergeSortFrames(initial, mode), [initial, mode]);
  const safeIdx = Math.min(frameIdx, frames.length - 1);
  const current = frames[safeIdx];

  useEffect(() => {
    setFrameIdx(0);
    setPlaying(false);
  }, [mode, seed]);

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setFrameIdx((i) => Math.min(frames.length - 1, i + 1));
    }, 95);
    return () => clearTimeout(timer);
  }, [playing, safeIdx, frames.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !current) return;

    const width = Math.max(300, wrap.clientWidth);
    const height = 166;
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
    const stepW = innerW / current.arr.length;
    const barW = Math.max(1.8, stepW * 0.72);

    ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'left';
    ctx.fillText(`nilai ${field === 'stars' ? 'rating' : field === 'reviews' ? 'ulasan' : field === 'title' ? 'nama' : 'harga'} terendah`, padX, 14);
    ctx.textAlign = 'right';
    ctx.fillText(mode === 'iterative' ? 'Bottom-Up (Iteratif)' : 'Top-Down (Rekursif)', width - padX, 14);

    for (let i = 0; i < current.arr.length; i++) {
      const val = current.arr[i];
      const bh = Math.max(10, (val / SORT_BARS) * chartH);
      const x = padX + i * stepW;
      const y = topPad + (chartH - bh);

      let color = '#d5dfe3';
      if (current.done) {
        color = '#16a34a';
      } else if (i >= current.low && i <= current.high) {
        color = '#61ebd3';
      }
      if (!current.done && i === current.active) {
        color = '#ea580c';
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

    if (!current.done && current.mid >= 0) {
      const midX = padX + current.mid * stepW + barW / 2;
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText('mid', Math.max(22, Math.min(width - 22, midX)), axisY + 17);
    } else if (current.done) {
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#15803d';
      ctx.textAlign = 'center';
      ctx.fillText('terurut sempurna', width / 2, axisY + 17);
    }
  }, [current, field, mode]);

  useEffect(() => {
    const onResize = () => setFrameIdx((i) => i);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className={`viz-wrapper sort-viz ${playing ? 'is-playing' : ''}`} style={{ marginBottom: 18 }}>
      <div className="viz-toolbar">
        <div className="viz-segmented" role="tablist" aria-label="Pilih mode Merge Sort">
          <button
            type="button"
            className={`viz-seg-btn ${mode === 'iterative' ? 'active' : ''}`}
            onClick={() => setMode('iterative')}
          >
            Iteratif
          </button>
          <button
            type="button"
            className={`viz-seg-btn ${mode === 'recursive' ? 'active' : ''}`}
            onClick={() => setMode('recursive')}
          >
            Rekursif
          </button>
        </div>

        <div className="viz-controls">
          <span className="viz-step-text mono">
            Langkah {safeIdx + 1}/{frames.length} · {current?.label}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              if (safeIdx >= frames.length - 1) setFrameIdx(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? 'Jeda' : 'Mulai Simulasi'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setPlaying(false);
              setFrameIdx((i) => Math.min(frames.length - 1, i + 1));
            }}
            disabled={safeIdx >= frames.length - 1}
            title="Pindah ke langkah berikutnya"
          >
            <SkipForward size={13} />
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setPlaying(false);
              setFrameIdx(0);
            }}
            title="Mulai dari awal"
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setSeed((s) => s + 137)}
            title="Susun ulang data contoh"
          >
            <Shuffle size={13} /> Acak
          </button>
        </div>
      </div>

      <div className="viz-canvas-frame" ref={wrapRef}>
        <canvas ref={canvasRef} style={{ display: 'block', width: '100%' }} />
      </div>

      <div className="viz-legend">
        <span><i style={{ background: '#d5dfe3' }} />di luar sub-array</span>
        <span><i style={{ background: '#45e6cc' }} />sub-array aktif (merge)</span>
        <span><i style={{ background: '#ea580c' }} />titik tengah (mid)</span>
        <span><i style={{ background: '#16a34a' }} />selesai terurut</span>
      </div>
    </div>
  );
}
