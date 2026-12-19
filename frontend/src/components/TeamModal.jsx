import React, { useState } from 'react';
import { X, Users, Plus, Trash2, Check } from 'lucide-react';

export default function TeamModal({ members, courseInfo, onSave, onClose }) {
  const [list, setList] = useState(
    members.length > 0 ? members.map((m) => ({ ...m })) : [{ name: '', nim: '' }]
  );
  const [kelas, setKelas] = useState(courseInfo?.kelas || '');

  const updateRow = (idx, key, value) => {
    setList((prev) => prev.map((item, i) => (i === idx ? { ...item, [key]: value } : item)));
  };

  const addRow = () => {
    setList((prev) => [...prev, { name: '', nim: '' }]);
  };

  const removeRow = (idx) => {
    setList((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = list
      .map((m) => ({ name: m.name.trim(), nim: m.nim.trim() }))
      .filter((m) => m.name !== '');
    onSave(cleaned, { kelas: kelas.trim() });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#0b4f58" />
            Edit Anggota — Kelompok Debugging
          </h3>
          <button className="btn btn-outline btn-sm" onClick={onClose} type="button">
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field" style={{ marginBottom: 14 }}>
              <label>Kelas / Mata Kuliah (Opsional)</label>
              <input
                className="input"
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                placeholder="Contoh: IF-48-01 · Analisis Kompleksitas Algoritma"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {list.map((m, idx) => (
                <div
                  key={idx}
                  style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr auto', gap: 8, alignItems: 'center' }}
                >
                  <input
                    className="input"
                    value={m.name}
                    onChange={(e) => updateRow(idx, 'name', e.target.value)}
                    placeholder={`Nama Anggota ${idx + 1}`}
                  />
                  <input
                    className="input mono"
                    value={m.nim}
                    onChange={(e) => updateRow(idx, 'nim', e.target.value)}
                    placeholder="NIM (opsional)"
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => removeRow(idx)}
                    disabled={list.length <= 1}
                    title="Hapus anggota"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <button type="button" className="btn btn-outline btn-sm" onClick={addRow} style={{ marginTop: 12 }}>
              <Plus size={14} /> Tambah Anggota
            </button>

            <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 12, marginBottom: 0 }}>
              Data anggota disimpan di browser sehingga kembali tersedia saat halaman dibuka lagi.
            </p>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={15} /> Simpan Anggota
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
