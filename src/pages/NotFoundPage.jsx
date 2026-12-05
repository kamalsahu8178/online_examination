import React from 'react';
import { FileQuestion, ArrowLeft } from 'lucide-react';

export const NotFoundPage = ({ onBack, isAuthenticated }) => {
  return (
    <div
      style={{
        minHeight: '75vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
      }}
    >
      <div className="card" style={{ maxWidth: 460, width: '100%', textAlign: 'center', padding: 40 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: '#fef2f2',
            color: '#ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}
        >
          <FileQuestion size={32} />
        </div>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ef4444', marginBottom: 4 }}>ERROR 404</div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 8 }}>Page Not Found</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 24 }}>
          The route you requested does not exist or you do not have permission to access it.
        </p>
        <button type="button" className="btn btn-primary" onClick={onBack}>
          <ArrowLeft size={16} /> {isAuthenticated ? 'Return to Dashboard' : 'Go to Home Page'}
        </button>
      </div>
    </div>
  );
};
