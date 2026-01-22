# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Svetlo** is a single-file web application for controlling smart LED lights via MQTT. The entire application exists in `index.html` - a self-contained HTML file with embedded CSS and JavaScript (no build process, no dependencies to install).

The application supports multiple device types:
- **RGB lights** - Full color control with brightness and scenes
- **Tunable white lights** - Brightness and color temperature control
- **Simple switches** - On/off control only

The UI dynamically adapts based on each device's capabilities detected from Zigbee2MQTT.

## Architecture

### Single-File Structure

The application is organized in `index.html` as follows:

- **HTML**: DOM structure with embedded external libraries via CDN
- **CSS**: Inline styles including color temperature gradient
- **JavaScript**: Organized into logical sections for MQTT, device control, and color conversion

### Key External Dependencies (CDN-loaded)

- `mqtt.js` - MQTT client for WebSocket communication

### Configuration (config.js)

Configuration is stored in `config.js` (gitignored) to keep credentials out of the repo:

```javascript
const MQTT_CONFIG = {
  url: "ws://192.168.88.64:9001",
  username: "webpage",
  password: "your-password",
  devices: ["Niki_Led", "Juli_Led", "Robik_Led", "Pracovna", "Lampa_Pracovna"],
  defaultDevice: "Robik_Led",
  scenes: [
    { id: 1, name: "Rano", icon: "☀️" },
    { id: 2, name: "Den", icon: "☁️" },
    { id: 3, name: "Večer", icon: "🌅" },
    { id: 4, name: "Noc", icon: "🌙" }
  ]
};
```

**Setup**: Copy `config.example.js` to `config.js` and fill in your credentials.

**Note**: Device names should be the complete MQTT-friendly names (e.g., "Niki_Led"). The UI automatically strips "_Led" suffix for display.

### Key Features

1. **Device & URL handling**: URL parameter parsing, MQTT topic construction, device name display formatting
2. **MQTT connection**: WebSocket connection with auto-reconnection, subscription management, state requests
3. **Top bar**: Real-time device color indicators and navigation links with current device highlighting
4. **Capability detection**: Automatic detection of device capabilities (brightness, color_temp, color) from MQTT state and bridge/devices topics
5. **Dynamic UI**: UI elements (brightness slider, color temperature slider, color palette, scenes) show/hide based on detected capabilities
6. **State handler**: Processes incoming device state (power, brightness, color, color_temp) and updates UI
7. **Device controls**: Event listeners for power switch, brightness slider, color temperature slider, color palette
8. **Color palette**: 24 predefined color swatches with LocalStorage persistence per device
9. **Scenes**: 4 configurable scene buttons using Zigbee scene_recall/scene_store
10. **Throttling**: Brightness and color temperature changes throttled to prevent MQTT flooding
11. **Color conversion**: Bidirectional XY ↔ RGB ↔ Hex conversion with gamma correction for RGB devices

### Device Capability Detection

The application detects device capabilities in two ways:

1. **From MQTT state messages**: Checks for presence of `brightness`, `color_temp`, and `color` properties
2. **From bridge/devices topic**: Parses Zigbee2MQTT device definition to extract:
   - Color temperature range (value_min, value_max in mireds)
   - Supported features and their parameters

Based on detected capabilities:
- **RGB devices** show: power, brightness, color palette, scenes (no color temperature)
- **Tunable white devices** show: power, brightness, color temperature slider, scenes
- **Simple switches** show: power toggle only

Color temperature slider automatically adapts to device-specific mired range (e.g., 150-500 mireds).

### MQTT Communication Pattern

**Topics:**
- State: `zigbee2mqtt/{DeviceName}` (uses full device name from config)
- Commands: `zigbee2mqtt/{DeviceName}/set`
- Get state: `zigbee2mqtt/{DeviceName}/get`
- Device capabilities: `zigbee2mqtt/bridge/devices` (for feature detection)

**Message formats:**
```javascript
// RGB device commands
{ state: "ON", brightness: 200, color: { hex: "FF5500" } }

// Tunable white commands
{ state: "ON", brightness: 200, color_temp: 350 }

// Scene commands
{ scene_recall: 1 }  // Recall scene 1
{ scene_store: 2 }   // Store current state to scene 2

// Incoming state (RGB)
{ state: "ON", brightness: 200, color: { x: 0.5, y: 0.3 } }

// Incoming state (tunable white)
{ state: "ON", brightness: 150, color_temp: 454 }
```

### Color Space Handling

**RGB Devices**: The application implements custom XY ↔ RGB conversion with gamma correction. This is necessary because:
- Zigbee devices use CIE 1931 XY color space
- Web interfaces use Hex/RGB color space
- Gamma correction ensures accurate visual color reproduction

**Conversion flow:**
- **Sending**: User selects Hex → `hexToRgb()` → `rgbToXy()` → MQTT payload
- **Receiving**: MQTT XY → `xyToRgb()` → `rgbToHex()` → Display

**Tunable White Devices**: Color temperature is handled in mireds (inverse megakelvins):
- Lower mireds (e.g., 150) = cooler/bluer light (~6667K)
- Higher mireds (e.g., 500) = warmer/oranger light (~2000K)
- Slider gradient shows blue→white→orange for intuitive control
- Range automatically detected from device capabilities (typically 150-500 mireds)
- Displayed to user in Kelvin: `K = 1000000 / mireds`

### Throttling Mechanism

To prevent MQTT flooding:
- **Brightness slider**: 300ms throttle (BRIGHTNESS_THROTTLE_MS)
- **Color temperature slider**: 300ms throttle (uses same throttle function)
- **Throttle function** ensures:
  - Immediate send if throttle period has passed since last send
  - Deferred send with timeout for rapid changes
  - Last value always gets sent (not dropped)

### LocalStorage Schema

Per-device color palette stored as:
```javascript
Key: `swatches_{DeviceName}`  // e.g., "swatches_Robik_Led"
Value: JSON array of 24 hex colors // e.g., ["#FF0000", "#FF8800", ...]
```

Only used for RGB devices. Not applicable to tunable white or simple switch devices.

## Common Tasks

### Testing the Application

No automated tests exist. Manual testing workflow:

1. **Setup config**: Copy `config.example.js` to `config.js` and add your MQTT credentials
2. **Serve locally**: Run `python3 -m http.server 8080` and open `http://localhost:8080`
3. **Browser console**: Check for MQTT connection status and color conversion logs
4. **Device selection**: Test with URL parameter `?device=Niki` or use top bar links

### Modifying Devices

1. Update `devices` array in `config.js`
2. Optionally update `defaultDevice` in `config.js`
3. Ensure Zigbee2MQTT has corresponding `{DeviceName}_Led` entities
4. No other changes needed (topics auto-generated from device names)

### Adjusting MQTT Configuration

Edit `config.js`:
- `url` - Broker WebSocket URL (e.g., `ws://192.168.88.64:9001`)
- `username` / `password` - MQTT credentials
- `devices` - Array of device names
- `defaultDevice` - Fallback when no `?device=` URL param

### Changing Throttle Intervals

Modify constants in `index.html`:
- `BRIGHTNESS_THROTTLE_MS` (default: 300ms) - brightness and color temperature sliders
- Lower = more responsive but more MQTT traffic
- Higher = less responsive but reduced network load

### Debugging

**Browser console logs:**
- MQTT connection status and errors
- Device capability detection from bridge/devices
- Color temperature range updates
- Color conversion accuracy for RGB devices (Euclidean distance between sent/received colors)

**Common issues:**
- **Slider not reaching maximum**: Device may report actual hardware limit lower than generic definition (e.g., warmest preset at 454 instead of 500)
- **UI not updating**: Check MQTT connection status, verify device name in config matches Zigbee2MQTT friendly_name
- **Missing controls**: Capability detection may need manual refresh if device state hasn't been published yet

## Language & UI

User interface is in **Czech**. When modifying UI text:
- "Vypnuto/Zapnuto" = Off/On
- "Jas" = Brightness
- "Teplota" = Temperature (color temperature)
- "Barva" = Color
- "RYCHLÉ SCÉNY" = Quick Scenes
- "BARVY" = Colors
- "Připojeno k MQTT brokeru" = Connected to MQTT broker
- "Načítání možností světla..." = Loading light options...

## Development Environment

**No build process required**. Development workflow:

1. Copy `config.example.js` to `config.js` and add credentials
2. Run `python3 -m http.server 8080`
3. Edit `index.html` directly, refresh browser to see changes
4. Use browser DevTools console for debugging

**Server requirements:**
- MQTT broker with WebSocket listener on port 9001
- Zigbee2MQTT instance with configured LED devices

## Important Notes

- **Security**: MQTT credentials are in `config.js` (gitignored), keeping them out of the repo. However, they're still visible in client-side code at runtime - acceptable for local/home network use but unsuitable for public deployment.
- **No framework**: Pure vanilla JavaScript - no React, Vue, or build tools
- **Responsive**: Works on mobile and desktop
- **State synchronization**: App subscribes to all device states, not just current device, for top bar previews
