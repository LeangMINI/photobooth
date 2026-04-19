const FRAME_PRESETS = [
  {
    id: 'classic',
    name: 'Classic White',
    variant: 'soft',
    paper: '#ffffff',
    overlay: 'rgba(255,255,255,0.05)',
    border: '#ffffff',
    accent: '#dbe2ea',
    labelBg: 'rgba(255,255,255,0.92)',
    labelColor: '#111827',
  },
  {
    id: 'editorial',
    name: 'Editorial Clean',
    variant: 'minimal',
    paper: '#fbfbfa',
    overlay: 'rgba(15,23,42,0.02)',
    border: '#e7e5e4',
    accent: '#94a3b8',
    labelBg: 'rgba(255,255,255,0.94)',
    labelColor: '#0f172a',
  },
  {
    id: 'gold',
    name: 'Soft Gold',
    variant: 'luxe',
    paper: '#fffdf8',
    overlay: 'rgba(245,158,11,0.06)',
    border: '#d4a017',
    accent: '#fcd34d',
    labelBg: 'rgba(255,251,235,0.94)',
    labelColor: '#78350f',
  },
  {
    id: 'rose',
    name: 'Rose Studio',
    variant: 'soft',
    paper: '#fffafb',
    overlay: 'rgba(244,114,182,0.05)',
    border: '#f9a8d4',
    accent: '#fb7185',
    labelBg: 'rgba(255,255,255,0.94)',
    labelColor: '#881337',
  },
  {
    id: 'mint',
    name: 'Mint Studio',
    variant: 'soft',
    paper: '#f9fffc',
    overlay: 'rgba(16,185,129,0.06)',
    border: '#86efac',
    accent: '#10b981',
    labelBg: 'rgba(255,255,255,0.94)',
    labelColor: '#065f46',
  },
  {
    id: 'sky',
    name: 'Sky Studio',
    variant: 'soft',
    paper: '#f8fbff',
    overlay: 'rgba(59,130,246,0.05)',
    border: '#93c5fd',
    accent: '#3b82f6',
    labelBg: 'rgba(255,255,255,0.94)',
    labelColor: '#1e3a8a',
  },
  {
    id: 'noir',
    name: 'Noir Minimal',
    variant: 'minimal-dark',
    paper: '#0f172a',
    overlay: 'rgba(255,255,255,0.02)',
    border: '#475569',
    accent: '#e2e8f0',
    labelBg: 'rgba(15,23,42,0.88)',
    labelColor: '#f8fafc',
  },
  {
    id: 'lavender',
    name: 'Lavender Dream',
    variant: 'soft',
    paper: '#fcfaff',
    overlay: 'rgba(168,85,247,0.05)',
    border: '#d8b4fe',
    accent: '#a855f7',
    labelBg: 'rgba(255,255,255,0.95)',
    labelColor: '#581c87',
  },
  {
    id: 'peach',
    name: 'Peach Party',
    variant: 'party',
    paper: '#fffaf5',
    overlay: 'rgba(249,115,22,0.06)',
    border: '#fdba74',
    accent: '#f97316',
    labelBg: 'rgba(255,247,237,0.95)',
    labelColor: '#9a3412',
  },
  {
    id: 'forest',
    name: 'Forest Elegant',
    variant: 'luxe',
    paper: '#f7fbf8',
    overlay: 'rgba(21,128,61,0.05)',
    border: '#4ade80',
    accent: '#166534',
    labelBg: 'rgba(240,253,244,0.95)',
    labelColor: '#14532d',
  },
  {
    id: 'ivory',
    name: 'Wedding Ivory',
    variant: 'wedding',
    paper: '#fffdf9',
    overlay: 'rgba(161,98,7,0.04)',
    border: '#e7d7bb',
    accent: '#c8a96b',
    labelBg: 'rgba(255,253,247,0.96)',
    labelColor: '#6b4f1d',
  },
  {
    id: 'film',
    name: 'Film Strip Black',
    variant: 'film',
    paper: '#111111',
    overlay: 'rgba(255,255,255,0.01)',
    border: '#2f2f2f',
    accent: '#f5f5f5',
    labelBg: 'rgba(17,17,17,0.94)',
    labelColor: '#fafafa',
  },
];

export { FRAME_PRESETS };

export default function FramePicker({ selectedId, onSelect }) {
  return (
    <div className="frame-grid">
      {FRAME_PRESETS.map((frame) => (
        <button key={frame.id} type="button" className={`frame-card ${selectedId === frame.id ? 'active' : ''}`} onClick={() => onSelect(frame.id)}>
          <div
            className="frame-preview"
            style={{
              borderColor: frame.border,
              background: `linear-gradient(145deg, ${frame.paper}, ${frame.overlay})`,
              boxShadow: `0 0 0 4px ${frame.accent}22`,
            }}
          >
            {frame.variant === 'film' ? <div className="film-holes" /> : null}
            <div className="mini-photo" />
            <span className="frame-preview-badge" style={{ background: frame.labelBg, color: frame.labelColor }}>
              {frame.name}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
