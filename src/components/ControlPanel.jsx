export default function ControlPanel({
  devices,
  selectedDeviceId,
  onDeviceChange,
  getDeviceLabel,
  countdownSeconds,
  setCountdownSeconds,
  boothTitle,
  setBoothTitle,
  frameText,
  setFrameText,
  frameSize,
  setFrameSize,
  framePicker,
  isMirrored,
  setIsMirrored,
  captureMode,
  setCaptureMode,
  layoutMode,
  setLayoutMode,
  onToggleFullscreen,
  onOpenKiosk,
  onStartCapture,
  isCapturing,
  isCameraReady,
}) {
  return (
    <div className="panel stack-gap">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Studio Controls</p>
          <h2>Easy setup</h2>
        </div>
        <div className="topbar-actions wrap-actions">
          <button type="button" className="ghost-btn" onClick={onToggleFullscreen}>
            Fullscreen
          </button>
          <button type="button" className="ghost-btn" onClick={onOpenKiosk}>
            Open Kiosk
          </button>
        </div>
      </div>

      <label className="field">
        <span>Camera source</span>
        <select value={selectedDeviceId} onChange={(e) => onDeviceChange(e.target.value)}>
          {devices.map((device, index) => (
            <option key={device.deviceId} value={device.deviceId}>
              {getDeviceLabel(device, index)}
            </option>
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
            <option value="landscape">Landscape</option>
            <option value="portrait">Portrait</option>
          </select>
        </label>
      </div>

      <div className="grid-two">
        <label className="field">
          <span>Countdown</span>
          <select value={countdownSeconds} onChange={(e) => setCountdownSeconds(Number(e.target.value))}>
            <option value={3}>3 sec</option>
            <option value={5}>5 sec</option>
            <option value={8}>8 sec</option>
            <option value={10}>10 sec</option>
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

      <label className="field switch-field">
        <span>Mirror preview</span>
        <button type="button" className={`toggle ${isMirrored ? 'on' : ''}`} onClick={() => setIsMirrored((value) => !value)}>
          <span className="toggle-dot" />
        </button>
      </label>

      <label className="field">
        <span>Booth title</span>
        <input value={boothTitle} onChange={(e) => setBoothTitle(e.target.value)} placeholder="Chhunleang Photo Booth" />
      </label>

      <label className="field">
        <span>Frame text</span>
        <input value={frameText} onChange={(e) => setFrameText(e.target.value)} placeholder="Wedding Day • Phnom Penh" />
      </label>

      <div>
        <span className="field-title">Choose frame</span>
        {framePicker}
      </div>

      <button type="button" className="primary-btn giant" onClick={onStartCapture} disabled={!isCameraReady || isCapturing}>
        {captureMode === 'strip' ? (isCapturing ? 'Capturing Strip...' : 'Start Photo Strip') : isCapturing ? 'Capturing...' : 'Take Photo'}
      </button>
    </div>
  );
}
