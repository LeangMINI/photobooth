export default function Gallery({ photos, onDownload, onDelete, onOpen }) {
  if (!photos.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📸</div>
        <h3>No photos yet</h3>
        <p>Take a photo or start a 3-shot strip. Your saved images will appear here.</p>
      </div>
    );
  }

  return (
    <div className="gallery-grid">
      {photos.map((photo) => (
        <article key={photo.id} className="gallery-card">
          <button type="button" className="gallery-image-wrap" onClick={() => onOpen(photo)}>
            <img src={photo.dataUrl} alt={photo.name} className={`gallery-image ${photo.captureMode === 'strip' ? 'strip-thumb' : ''}`} />
          </button>
          <div className="gallery-meta">
            <div>
              <strong>{photo.name}</strong>
              <p>{photo.timestampLabel}</p>
              <p>{photo.captureMode === 'strip' ? '3-shot strip layout' : 'Single framed photo'}</p>
            </div>
            <div className="gallery-actions vertical-actions">
              <button type="button" className="ghost-btn" onClick={() => onDownload(photo)}>
                Download
              </button>
              <button type="button" className="ghost-btn danger" onClick={() => onDelete(photo.id)}>
                Delete
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
