import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FramePicker, { FRAME_PRESETS } from './components/FramePicker';

const STORAGE_KEY = 'photo-booth-pro-v5-gallery';
const SETTINGS_KEY = 'photo-booth-pro-v5-settings';

function formatTimestamp(date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function downloadDataUrl(filename, dataUrl) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

function getDeviceLabel(device, index) {
  const label = device.label || `Camera ${index + 1}`;
  const lower = label.toLowerCase();
  if (lower.includes('usb') || lower.includes('capture') || lower.includes('cam link') || lower.includes('hdmi')) return `${label} • External`;
  if (lower.includes('front')) return `${label} • Front`;
  if (lower.includes('back') || lower.includes('rear')) return `${label} • Rear`;
  return label;
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function coverDraw(ctx, image, dx, dy, dWidth, dHeight) {
  const scale = Math.max(dWidth / image.width, dHeight / image.height);
  const sWidth = dWidth / scale;
  const sHeight = dHeight / scale;
  const sx = (image.width - sWidth) / 2;
  const sy = (image.height - sHeight) / 2;
  ctx.drawImage(image, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
}

function createFileName(prefix) {
  return `${prefix}-${Date.now()}.png`;
}

const FRAME_SIZES = {
  medium: { shell: 54, inner: 22, title: 52, footer: 96, radius: 34, text1: 34, text2: 21 },
  large: { shell: 78, inner: 28, title: 68, footer: 114, radius: 38, text1: 40, text2: 23 },
  xlarge: { shell: 104, inner: 34, title: 82, footer: 132, radius: 44, text1: 46, text2: 25 },
};

function drawFrameShell(ctx, canvasWidth, canvasHeight, frame, frameSize, boothTitle, frameText) {
  const size = FRAME_SIZES[frameSize] || FRAME_SIZES.large;
  ctx.fillStyle = frame.paper || '#ffffff';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = frame.overlay || 'rgba(255,255,255,0.04)';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.strokeStyle = frame.border;
  ctx.lineWidth = Math.max(12, size.shell * 0.34);
  drawRoundedRect(ctx, size.shell * 0.38, size.shell * 0.38, canvasWidth - size.shell * 0.76, canvasHeight - size.shell * 0.76, size.radius + 10);
  ctx.stroke();

  ctx.strokeStyle = frame.accent;
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, size.shell, size.title, canvasWidth - size.shell * 2, canvasHeight - size.title - size.footer, size.radius);
  ctx.stroke();

  if (frame.variant === 'film') {
    ctx.fillStyle = frame.accent;
    for (let x = size.shell + 8; x < canvasWidth - size.shell - 18; x += 44) {
      ctx.fillRect(x, 16, 20, 10);
      ctx.fillRect(x, canvasHeight - 26, 20, 10);
    }
  }

  if (boothTitle) {
    ctx.fillStyle = frame.labelBg;
    drawRoundedRect(ctx, size.shell, 20, Math.min(canvasWidth * 0.72, 560), size.title - 12, 26);
    ctx.fill();
    ctx.fillStyle = frame.labelColor;
    ctx.font = `700 ${size.text1}px Inter, Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(boothTitle, size.shell + 26, 20 + (size.title - 12) / 2);
  }

  if (frameText) {
    const footerY = canvasHeight - size.footer + 18;
    ctx.fillStyle = frame.labelBg;
    drawRoundedRect(ctx, size.shell, footerY, Math.min(canvasWidth * 0.78, 650), size.footer - 36, 24);
    ctx.fill();
    ctx.fillStyle = frame.labelColor;
    ctx.font = `600 ${size.text2}px Inter, Arial, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(frameText, size.shell + 24, footerY + 18);
    ctx.fillStyle = frame.accent;
    ctx.fillText(formatTimestamp(), size.shell + 24, footerY + 52);
  }

  return {
    photoX: size.shell + size.inner,
    photoY: size.title + size.inner,
    photoWidth: canvasWidth - (size.shell + size.inner) * 2,
    photoHeight: canvasHeight - size.title - size.footer - size.inner * 2,
    radius: Math.max(20, size.radius - 8),
  };
}

function createPhotoCard({ id, name, dataUrl, captureMode, frameId }) {
  return {
    id,
    name,
    dataUrl,
    timestampLabel: formatTimestamp(),
    captureMode,
    frameId,
  };
}

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [countdownSeconds, setCountdownSeconds] = useState(3);
  const [countdown, setCountdown] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameraWarning, setCameraWarning] = useState('');
  const [boothTitle, setBoothTitle] = useState('Photo Booth');
  const [frameText, setFrameText] = useState('Smile • Snap • Repeat');
  const [selectedFrameId, setSelectedFrameId] = useState('classic');
  const [frameSize, setFrameSize] = useState('xlarge');
  const [isMirrored, setIsMirrored] = useState(false);
  const [captureMode, setCaptureMode] = useState('single');
  const [layoutMode, setLayoutMode] = useState('portrait');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [gallery, setGallery] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [stripProgress, setStripProgress] = useState(0);

  const selectedFrame = useMemo(() => FRAME_PRESETS.find((frame) => frame.id === selectedFrameId) ?? FRAME_PRESETS[0], [selectedFrameId]);
  const latestPhoto = gallery[0] || null;

  useEffect(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (!saved) return;
    try {
      const settings = JSON.parse(saved);
      if (typeof settings.boothTitle === 'string') setBoothTitle(settings.boothTitle);
      if (typeof settings.frameText === 'string') setFrameText(settings.frameText);
      if (settings.countdownSeconds) setCountdownSeconds(settings.countdownSeconds);
      if (settings.selectedFrameId) setSelectedFrameId(settings.selectedFrameId);
      if (settings.frameSize) setFrameSize(settings.frameSize);
      if (settings.captureMode) setCaptureMode(settings.captureMode);
      if (settings.layoutMode) setLayoutMode(settings.layoutMode);
      if (typeof settings.isMirrored === 'boolean') setIsMirrored(settings.isMirrored);
    } catch {
      // ignore bad saved settings
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gallery));
  }, [gallery]);

  useEffect(() => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ boothTitle, frameText, countdownSeconds, selectedFrameId, frameSize, captureMode, layoutMode, isMirrored })
    );
  }, [boothTitle, frameText, countdownSeconds, selectedFrameId, frameSize, captureMode, layoutMode, isMirrored]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const loadDevices = useCallback(async () => {
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const videos = all.filter((d) => d.kind === 'videoinput');
      setDevices(videos);
      setSelectedDeviceId((current) => (current && videos.some((d) => d.deviceId === current) ? current : videos[0]?.deviceId || ''));
    } catch (error) {
      setCameraError(`Cannot read camera list: ${error.message}`);
    }
  }, []);

  const startCamera = useCallback(async (deviceId) => {
    stopStream();
    setCameraError('');
    setCameraWarning('');
    setIsCameraReady(false);

    const tryList = [];
    if (deviceId) {
      tryList.push(
        { audio: false, video: { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } } },
        { audio: false, video: { deviceId: { ideal: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } }
      );
    }
    tryList.push(
      { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
      { audio: false, video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
      { audio: false, video: true }
    );

    let lastError = null;
    for (const constraints of tryList) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await new Promise((resolve) => {
            const done = () => resolve();
            video.onloadedmetadata = done;
            window.setTimeout(done, 700);
          });
          await video.play().catch(() => {});
        }
        setIsCameraReady(true);
        const track = stream.getVideoTracks?.()[0];
        const settings = track?.getSettings?.() || {};
        if (deviceId && settings.deviceId && settings.deviceId !== deviceId) {
          setCameraWarning('Selected camera was busy, so another available camera started instead.');
        }
        await loadDevices();
        return;
      } catch (error) {
        lastError = error;
      }
    }

    setCameraError(`Cannot start camera: ${lastError?.message || 'Unknown camera error'}`);
  }, [loadDevices, stopStream]);

  useEffect(() => {
    mountedRef.current = true;
    let active = true;

    const init = async () => {
      if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        setCameraError('Camera access on phones and tablets needs HTTPS. Use localhost on the laptop, or open the app with HTTPS on mobile.');
        return;
      }
      try {
        const test = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        test.getTracks().forEach((track) => track.stop());
        if (active) await loadDevices();
      } catch (error) {
        if (active) setCameraError(`Please allow camera access: ${error.message}`);
      }
    };

    init();
    const handleDeviceChange = () => loadDevices();
    navigator.mediaDevices?.addEventListener?.('devicechange', handleDeviceChange);

    return () => {
      active = false;
      mountedRef.current = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', handleDeviceChange);
      stopStream();
    };
  }, [loadDevices, stopStream]);

  useEffect(() => {
    if (selectedDeviceId) startCamera(selectedDeviceId);
  }, [selectedDeviceId, startCamera]);

  const captureRawFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (isMirrored) {
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
      ctx.restore();
    } else {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }

    return { width: canvas.width, height: canvas.height, dataUrl: canvas.toDataURL('image/png', 1.0) };
  }, [isMirrored]);

  const buildSinglePhoto = useCallback(async () => {
    const raw = captureRawFrame();
    const canvas = canvasRef.current;
    if (!raw || !canvas) return null;

    const targetWidth = layoutMode === 'portrait' ? 1200 : 1600;
    const targetHeight = layoutMode === 'portrait' ? 1600 : 1200;
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const rawImage = await loadImage(raw.dataUrl);
    const shell = drawFrameShell(ctx, targetWidth, targetHeight, selectedFrame, frameSize, boothTitle, frameText);
    ctx.save();
    drawRoundedRect(ctx, shell.photoX, shell.photoY, shell.photoWidth, shell.photoHeight, shell.radius);
    ctx.clip();
    coverDraw(ctx, rawImage, shell.photoX, shell.photoY, shell.photoWidth, shell.photoHeight);
    ctx.restore();

    return createPhotoCard({
      id: `single-${Date.now()}`,
      name: createFileName('photo'),
      dataUrl: canvas.toDataURL('image/png', 1.0),
      captureMode: 'single',
      frameId: selectedFrame.id,
    });
  }, [boothTitle, captureRawFrame, frameSize, frameText, layoutMode, selectedFrame]);

  const buildStripPhoto = useCallback(async (shots) => {
    const canvas = canvasRef.current;
    if (!canvas || shots.length !== 3) return null;

    const images = await Promise.all(shots.map((shot) => loadImage(shot.dataUrl)));
    canvas.width = 1200;
    canvas.height = 1800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const shell = drawFrameShell(ctx, canvas.width, canvas.height, selectedFrame, frameSize, boothTitle, frameText);
    const gap = 24;
    const slotHeight = Math.floor((shell.photoHeight - gap * 2) / 3);

    images.forEach((image, index) => {
      const slotY = shell.photoY + index * (slotHeight + gap);
      ctx.save();
      drawRoundedRect(ctx, shell.photoX, slotY, shell.photoWidth, slotHeight, Math.max(18, shell.radius - 6));
      ctx.clip();
      coverDraw(ctx, image, shell.photoX, slotY, shell.photoWidth, slotHeight);
      ctx.restore();
    });

    return createPhotoCard({
      id: `strip-${Date.now()}`,
      name: createFileName('strip'),
      dataUrl: canvas.toDataURL('image/png', 1.0),
      captureMode: 'strip',
      frameId: selectedFrame.id,
    });
  }, [boothTitle, frameSize, frameText, selectedFrame]);

  const runCountdown = useCallback(async (labelPrefix = '') => {
    for (let second = countdownSeconds; second >= 1; second -= 1) {
      if (!mountedRef.current) return false;
      setCountdown(`${labelPrefix}${second}`);
      await wait(1000);
    }
    setCountdown('📸');
    await wait(250);
    setCountdown(null);
    return true;
  }, [countdownSeconds]);

  const startCapture = useCallback(async () => {
    if (!isCameraReady || isCapturing) return;

    try {
      setCameraError('');
      setIsCapturing(true);
      setStripProgress(0);

      if (captureMode === 'single') {
        const ok = await runCountdown('');
        if (!ok) return;
        const photo = await buildSinglePhoto();
        if (photo && mountedRef.current) {
          setGallery((current) => [photo, ...current]);
          setPreviewPhoto(photo);
        }
        return;
      }

      const shots = [];
      for (let index = 0; index < 3; index += 1) {
        setStripProgress(index + 1);
        const ok = await runCountdown(`Shot ${index + 1} • `);
        if (!ok) return;
        const raw = captureRawFrame();
        if (!raw) throw new Error('Could not capture shot');
        shots.push(raw);
        setCountdown(`Shot ${index + 1} saved`);
        await wait(500);
        setCountdown(null);
      }

      const strip = await buildStripPhoto(shots);
      if (strip && mountedRef.current) {
        setGallery((current) => [strip, ...current]);
        setPreviewPhoto(strip);
      }
    } catch (error) {
      setCameraError(error.message || 'Capture failed');
    } finally {
      if (mountedRef.current) {
        setStripProgress(0);
        setCountdown(null);
        setIsCapturing(false);
      }
    }
  }, [buildSinglePhoto, buildStripPhoto, captureMode, captureRawFrame, isCameraReady, isCapturing, runCountdown]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  };

  const clearGallery = () => {
    setGallery([]);
    setPreviewPhoto(null);
  };

  const deletePhoto = (id) => {
    setGallery((current) => current.filter((photo) => photo.id !== id));
    setPreviewPhoto((current) => (current?.id === id ? null : current));
  };

  const statusText = cameraError
    ? cameraError
    : !devices.length
      ? 'No camera detected yet.'
      : isCameraReady
        ? `Using ${devices.find((d) => d.deviceId === selectedDeviceId)?.label || 'selected camera'}`
        : 'Waiting for camera...';

  return (
    <div className="one-screen-shell">
      <header className="hero-bar">
        <div>
          <p className="eyebrow">Photo Booth System</p>
          <h1>{boothTitle || 'Photo Booth'}</h1>
          <p className="subtle">One-screen kiosk layout for laptop and Galaxy Tab A8. Single photo and 3-shot strip both save correctly.</p>
        </div>
        <div className="hero-actions wrap-actions">
          <button type="button" className="ghost-btn" onClick={() => setSettingsOpen((v) => !v)}>
            {settingsOpen ? 'Hide Settings' : 'Show Settings'}
          </button>
          <button type="button" className="ghost-btn" onClick={toggleFullscreen}>Fullscreen</button>
          <button type="button" className="primary-btn" onClick={startCapture} disabled={!isCameraReady || isCapturing}>
            {captureMode === 'strip' ? (isCapturing ? `Taking strip ${stripProgress || 1}/3` : 'Start 3 Shot Strip') : (isCapturing ? 'Taking Photo...' : 'Take Photo')}
          </button>
        </div>
      </header>

      <main className="one-screen-grid">
        <section className="panel preview-panel main-preview">
          <div className="preview-head">
            <div>
              <p className="eyebrow">Live Camera</p>
              <h2>Ready screen</h2>
            </div>
            <div className={`status-pill ${isCameraReady ? 'ok' : 'warn'}`}>{isCameraReady ? 'Camera Online' : 'Waiting'}</div>
          </div>

          <div className={`video-stage ${layoutMode === 'portrait' ? 'portrait-stage' : ''} frame-size-${frameSize}`}>
            <video ref={videoRef} className={`video-feed ${isMirrored ? 'mirrored' : ''}`} autoPlay playsInline muted />
            <div className="frame-live" style={{ borderColor: selectedFrame.border, boxShadow: `0 0 0 8px ${selectedFrame.accent}22 inset` }}>
              <div className="frame-live-inner" style={{ borderColor: selectedFrame.accent }} />
              {!!boothTitle && <div className="live-label top" style={{ background: selectedFrame.labelBg, color: selectedFrame.labelColor }}>{boothTitle}</div>}
              {!!frameText && <div className="live-label bottom" style={{ background: selectedFrame.labelBg, color: selectedFrame.labelColor }}>{captureMode === 'strip' ? `3-shot strip • ${stripProgress || 0}/3` : frameText}</div>}
            </div>

            {countdown !== null && <div className="countdown-overlay">{countdown}</div>}
            {!isCameraReady && <div className="loading-overlay">Allow camera access and choose the camera you want to use.</div>}
          </div>

          <div className="primary-capture-wrap">
            <button type="button" className="primary-btn giant giant-capture" onClick={startCapture} disabled={!isCameraReady || isCapturing}>
              {captureMode === 'strip' ? 'Tap to Start 3 Shot Strip' : 'Tap to Take Single Photo'}
            </button>
          </div>

          <div className="quick-stats four-up compact-stats">
            <div className="stat-card"><span>Mode</span><strong>{captureMode === 'strip' ? '3 Shot Strip' : 'Single Photo'}</strong></div>
            <div className="stat-card"><span>Frame</span><strong>{selectedFrame.name}</strong></div>
            <div className="stat-card"><span>Frame Size</span><strong>{frameSize.toUpperCase()}</strong></div>
            <div className="stat-card"><span>Saved</span><strong>{gallery.length}</strong></div>
          </div>

          <div className="alert info">{statusText}</div>
          {cameraWarning ? <div className="alert info">{cameraWarning}</div> : null}
        </section>

        <aside className={`panel settings-panel ${settingsOpen ? 'open' : ''}`}>
          <div className="preview-head">
            <div>
              <p className="eyebrow">Settings</p>
              <h2>Simple controls</h2>
            </div>
          </div>

          <div className="settings-stack">
            <label className="field">
              <span>Camera source</span>
              <select value={selectedDeviceId} onChange={(e) => setSelectedDeviceId(e.target.value)}>
                {devices.map((device, index) => (
                  <option key={device.deviceId} value={device.deviceId}>{getDeviceLabel(device, index)}</option>
                ))}
              </select>
            </label>

            <div className="grid-two">
              <label className="field">
                <span>Capture mode</span>
                <select value={captureMode} onChange={(e) => setCaptureMode(e.target.value)}>
                  <option value="single">Single photo</option>
                  <option value="strip">3 shot strip</option>
                </select>
              </label>
              <label className="field">
                <span>Preview layout</span>
                <select value={layoutMode} onChange={(e) => setLayoutMode(e.target.value)}>
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </label>
            </div>

            <div className="grid-two">
              <label className="field">
                <span>Countdown</span>
                <select value={countdownSeconds} onChange={(e) => setCountdownSeconds(Number(e.target.value))}>
                  <option value={1}>1 second</option>
                  <option value={2}>2 seconds</option>
                  <option value={3}>3 seconds</option>
                  <option value={5}>5 seconds</option>
                </select>
              </label>
              <label className="field">
                <span>Frame size</span>
                <select value={frameSize} onChange={(e) => setFrameSize(e.target.value)}>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                  <option value="xlarge">Extra large</option>
                </select>
              </label>
            </div>

            <label className="field">
              <span>Booth title</span>
              <input value={boothTitle} onChange={(e) => setBoothTitle(e.target.value)} placeholder="Optional title" />
            </label>
            <label className="field">
              <span>Frame text</span>
              <input value={frameText} onChange={(e) => setFrameText(e.target.value)} placeholder="Optional frame text" />
            </label>

            <label className="field switch-field">
              <strong>Mirror preview</strong>
              <button type="button" className={`toggle ${isMirrored ? 'on' : ''}`} onClick={() => setIsMirrored((v) => !v)}>
                <span className="toggle-dot" />
              </button>
            </label>

            <div>
              <p className="field-title">Choose frame</p>
              <FramePicker selectedId={selectedFrameId} onSelect={setSelectedFrameId} />
            </div>
          </div>
        </aside>
      </main>

      <section className="panel gallery-panel-inline">
        <div className="preview-head">
          <div>
            <p className="eyebrow">Gallery</p>
            <h2>Recent photos</h2>
          </div>
          <div className="hero-actions wrap-actions">
            <button type="button" className="ghost-btn" onClick={() => latestPhoto && downloadDataUrl(latestPhoto.name, latestPhoto.dataUrl)} disabled={!latestPhoto}>Download Latest</button>
            <button type="button" className="ghost-btn danger" onClick={clearGallery} disabled={!gallery.length}>Clear All</button>
          </div>
        </div>

        {gallery.length ? (
          <div className="gallery-grid">
            {gallery.map((photo) => (
              <article key={photo.id} className="gallery-card">
                <button type="button" className="gallery-image-wrap" onClick={() => setPreviewPhoto(photo)}>
                  <img src={photo.dataUrl} alt={photo.name} className={`gallery-image ${photo.captureMode === 'strip' ? 'strip-thumb' : ''}`} />
                </button>
                <div className="gallery-meta">
                  <div>
                    <strong>{photo.captureMode === 'strip' ? '3-shot strip' : 'Single photo'}</strong>
                    <p>{photo.timestampLabel}</p>
                  </div>
                  <div className="gallery-actions vertical-actions">
                    <button type="button" className="ghost-btn" onClick={() => downloadDataUrl(photo.name, photo.dataUrl)}>Download</button>
                    <button type="button" className="ghost-btn danger" onClick={() => deletePhoto(photo.id)}>Delete</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📷</div>
            <h3>No photos yet</h3>
            <p>Take a single photo or a 3-shot strip. Both will appear here.</p>
          </div>
        )}
      </section>

      {previewPhoto ? (
        <div className="modal-backdrop" onClick={() => setPreviewPhoto(null)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <img src={previewPhoto.dataUrl} alt={previewPhoto.name} className="modal-image" />
            <div className="modal-actions">
              <div>
                <strong>{previewPhoto.captureMode === 'strip' ? '3-shot strip' : 'Single framed photo'}</strong>
                <p>{previewPhoto.timestampLabel}</p>
              </div>
              <div className="hero-actions wrap-actions">
                <button type="button" className="ghost-btn" onClick={() => downloadDataUrl(previewPhoto.name, previewPhoto.dataUrl)}>Download</button>
                <button type="button" className="ghost-btn" onClick={() => window.print()}>Print</button>
                <button type="button" className="primary-btn" onClick={() => setPreviewPhoto(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <canvas ref={canvasRef} className="hidden-canvas" />
    </div>
  );
}
