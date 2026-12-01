{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "TRUST777",
  "version": "1.0.0",
  "identifier": "com.trust777.speedtest",
  "build": {
    "frontendDist": "../dist",
    "devUrl": "http://localhost:5173",
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build"
  },
  "app": {
    "windows": [
      {
        "title": "TRUST777 Speed Test",
        "width": 1180,
        "height": 820,
        "minWidth": 420,
        "minHeight": 600,
        "center": true
      }
    ],
    "security": { "csp": null }
  },
  "bundle": {
    "active": true,
    "targets": ["nsis"],
    "publisher": "TRUST777",
    "copyright": "© 2026 TRUST777",
    "shortDescription": "Free internet speed test with plain-English results",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.ico"
    ]
  }
}