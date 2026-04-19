# Photo Booth Pro V2

A React + Vite photo booth web app built for:
- Laptop with built-in webcam
- Laptop with GoPro HERO5 through HDMI capture card
- Samsung tablet front or rear cameras
- Fullscreen booth use on tablet or laptop

## Features
- Smooth glass UI
- Works with all cameras exposed to the browser on the current device
- Camera picker
- Single photo mode
- 3-shot photo strip mode
- Portrait and landscape preview
- Built-in frames
- Countdown timer
- Mirror toggle
- Fullscreen mode
- Print-ready preview
- Gallery saved in localStorage
- Touch-friendly booth mode: `?mode=booth`

## Important note about cameras
This app can only use cameras that the current browser/device can access.

Examples:
- On laptop: laptop webcam + USB HDMI capture card from GoPro HERO5
- On tablet: tablet front and rear cameras
- GoPro HERO5 must go through a capture card to the laptop

## Run
```bash
npm install
npm run dev
```

## Open on your network
```bash
npm run dev -- --host
```
Then open on another device:
```bash
http://YOUR-LAPTOP-IP:3000
```

## Best setup for your hardware
1. GoPro HERO5 -> micro HDMI -> HDMI capture card -> laptop
2. Start the app on the laptop
3. Choose the capture card in Camera source
4. Open `http://YOUR-LAPTOP-IP:3000?mode=booth` on your Samsung tablet
5. Put tablet in fullscreen kiosk style

## Build
```bash
npm run build
```


## Camera troubleshooting

### Laptop webcam
- Open the app in Chrome or Edge
- Allow camera permission when the browser asks
- If another app is using the webcam, close that app first

### Phone or tablet camera
- Camera access on mobile usually needs **HTTPS**
- `http://localhost:3000` works on the same device running the app
- But `http://YOUR-LAPTOP-IP:3000` on a phone/tablet will often block camera access because it is not HTTPS

### Recommended use for your setup
- Use the **laptop** for the real camera: laptop webcam or GoPro HERO5 capture card
- Use the **tablet/phone** as a remote booth screen only
- If you want the mobile device to use its own camera, host the app with **HTTPS**
