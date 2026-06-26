import React, { useState } from 'react';
import api from '../utils/api';

const MOCK_BIOMETRIC_IDS = [
  { id: 'BIO-001', label: 'Fingerprint #1 (BIO-001)' },
  { id: 'BIO-002', label: 'Fingerprint #2 (BIO-002)' },
  { id: 'BIO-003', label: 'Fingerprint #3 (BIO-003)' },
  { id: 'BIO-004', label: 'Fingerprint #4 (BIO-004)' },
  { id: 'BIO-005', label: 'Fingerprint #5 (BIO-005)' },
];

export default function ScanSimulator({ onResult, onError }) {
  const [scanning, setScanning] = useState(false);
  const [selectedBio, setSelectedBio] = useState('');
  const [customBio, setCustomBio] = useState('');

  const handleScan = async () => {
    const bioId = selectedBio || customBio;
    if (!bioId) {
      onError?.('Please select or enter a biometric ID to simulate');
      return;
    }

    setScanning(true);
    try {
      const result = await api.scan(bioId);
      onResult?.(result);
    } catch (err) {
      onError?.(err.message);
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="scan-area">
      <button
        className="scan-btn"
        onClick={handleScan}
        disabled={scanning}
        title="Simulate fingerprint scan"
        id="scan-fingerprint-btn"
      >
        {scanning ? (
          <div className="loader" />
        ) : (
          <img src="/fingerprint.png" alt="Scan Fingerprint" className="fingerprint-scan-img" />
        )}
      </button>
      <p className="scan-label">
        {scanning ? 'Scanning...' : 'Place finger to scan'}
      </p>

      <div style={{
        marginTop: 'var(--space-lg)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-sm)',
        alignItems: 'center',
        width: '100%',
        maxWidth: '320px',
      }}>
        <p style={{
          fontSize: '0.72rem',
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          fontWeight: 700,
        }}>
          Simulator Mode
        </p>
        <select
          className="select"
          value={selectedBio}
          onChange={(e) => { setSelectedBio(e.target.value); setCustomBio(''); }}
          id="select-biometric-id"
        >
          <option value="">Select a biometric ID…</option>
          {MOCK_BIOMETRIC_IDS.map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>or</span>
        <input
          className="input"
          placeholder="Enter custom biometric ID"
          value={customBio}
          onChange={(e) => { setCustomBio(e.target.value); setSelectedBio(''); }}
          id="custom-biometric-input"
        />
      </div>
    </div>
  );
}
