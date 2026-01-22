# Svetlo - Smart Lighting Control System

A lightweight web application for controlling RGB smart LED lights via MQTT protocol.

## Overview

**Svetlo** is a single-page web application designed to control multiple smart LED devices (Zigbee lights) through an intuitive web interface. The application provides real-time control with support for various device types.

### Key Features

- **Multi-Device Support**: Control multiple devices with automatic device type detection
- **Dynamic UI**: Interface adapts based on device capabilities:
  - RGB lights: Full color control with 24-color palette and scenes
  - Tunable white lights: Brightness and color temperature control
  - Simple switches: On/off control only
- **Real-time Control**: MQTT-based communication for instant device updates
- **Color Management** (RGB devices):
  - 24 predefined color swatches
  - Accurate color space conversion (Hex ↔ RGB ↔ XY)
- **Color Temperature** (tunable white devices):
  - Adjustable warmth slider (cool blue to warm orange)
  - Auto-detected device-specific range in mireds
  - Visual gradient for intuitive control
- **Scene Support**: 4 configurable scene buttons for quick lighting presets
- **Power & Brightness Control**: Simple on/off toggle and brightness slider
- **Persistent Settings**: Custom color palette saved per device
- **Responsive Design**: Works on desktop and mobile devices

## Technology Stack

- **Frontend**: Vanilla JavaScript (ES6)
- **MQTT Client**: mqtt.js (WebSocket-based)
- **Color Picker**: iro.js
- **Color Conversion**: culori.js
- **Storage**: HTML5 LocalStorage
- **Protocol**: MQTT over WebSocket

## Project Structure

```
svetlo/
├── index.html          # Complete application (HTML + CSS + JavaScript)
├── config.js           # MQTT credentials and device config (gitignored)
└── config.example.js   # Template for config.js
```

The application logic is self-contained in `index.html`. Configuration is externalized to `config.js`.

## Configuration

Copy `config.example.js` to `config.js` and edit:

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

- `url` - MQTT broker WebSocket URL
- `username` / `password` - MQTT credentials
- `devices` - Array of full device names (as they appear in Zigbee2MQTT)
- `defaultDevice` - Fallback when no `?device=` URL param
- `scenes` - Array of scene definitions with id, name, and icon

**Note**: Device names should match Zigbee2MQTT friendly names exactly. The UI will automatically strip "_Led" suffix for display.

### MQTT Topics

- **State Topic**: `zigbee2mqtt/{DeviceName}`
- **Command Topic**: `zigbee2mqtt/{DeviceName}/set`
- **Get State**: `zigbee2mqtt/{DeviceName}/get`
- **Device Info**: `zigbee2mqtt/bridge/devices` (for capability detection)

## Installation

1. **Clone and configure**:
   ```bash
   cp config.example.js config.js
   # Edit config.js with your MQTT credentials and devices
   ```

2. **Deploy files**:
   ```bash
   # Copy to your web server directory
   cp index.html config.js /var/www/html/venik/svetlo/
   ```

3. **Ensure MQTT broker is running** with WebSocket support (typically port 9001)

4. **Access the Application**:
   ```
   http://your-server/venik/svetlo/index.html
   ```

## Usage

### Selecting a Device

Access a specific device via URL parameter:
```
http://your-server/venik/svetlo/?device=Niki_Led
http://your-server/venik/svetlo/?device=Pracovna
http://your-server/venik/svetlo/?device=Lampa_Pracovna
```

Or click device names in the top navigation bar. The currently selected device is highlighted.

### Controlling Lights

The interface automatically adapts to show controls based on device capabilities:

#### All Devices
1. **Power On/Off**: Use the toggle switch

#### RGB Lights (e.g., Niki_Led, Juli_Led, Robik_Led)
2. **Brightness**: Adjust the slider (0-254)
3. **Color Selection**: Click any of the 24 color swatches for instant color change
4. **Scenes**: Click scene buttons (Rano, Den, Večer, Noc) to recall saved lighting scenes

#### Tunable White Lights (e.g., Pracovna)
2. **Brightness**: Adjust the slider (0-254)
3. **Color Temperature**: Drag slider to adjust warmth (cool blue ↔ warm orange)
4. **Scenes**: Click scene buttons to recall saved scenes

#### Simple Switches (e.g., Lampa_Pracovna)
- Only power toggle is available

### Managing Scenes

- **Recall Scene**: Click a scene button to apply that lighting preset
- **Store Scene**: Long-press (hold) a scene button to save the current light settings to that scene

## MQTT Message Format

### Sending Commands

**RGB Device:**
```json
{
  "state": "ON",
  "brightness": 200,
  "color": {
    "hex": "FF5500"
  }
}
```

**Tunable White Device:**
```json
{
  "state": "ON",
  "brightness": 150,
  "color_temp": 350
}
```

**Scene Commands:**
```json
{ "scene_recall": 1 }   // Recall scene 1
{ "scene_store": 2 }    // Store current state to scene 2
```

### Receiving State Updates

**RGB Device:**
```json
{
  "state": "ON",
  "brightness": 200,
  "color": {
    "x": 0.5,
    "y": 0.3
  }
}
```

**Tunable White Device:**
```json
{
  "state": "ON",
  "brightness": 150,
  "color_temp": 454
}
```

## Color Space Conversion

### RGB Devices

The application handles conversion between different color formats:

- **Hex** → **RGB** → **XY** (when sending to RGB device)
- **XY** → **RGB** → **Hex** (when receiving from RGB device)

Includes gamma correction for accurate color reproduction on Zigbee lights using CIE 1931 XY color space.

### Color Temperature (Tunable White Devices)

Color temperature is represented in **mireds** (inverse megakelvins):

- Formula: `mireds = 1,000,000 / Kelvin`
- Lower mireds (e.g., 150) = cooler/bluer light (~6667K)
- Higher mireds (e.g., 500) = warmer/oranger light (~2000K)

The slider displays values in Kelvin for user-friendliness but sends mireds to the device. The valid range is automatically detected from each device's capabilities via `zigbee2mqtt/bridge/devices`.

**Note**: Some devices may clamp values to their actual hardware limits even if the Zigbee2MQTT definition suggests a wider range.

## Development

### Key Features in index.html

1. **Configuration loading**: Loads MQTT credentials and device list from external `config.js`
2. **Device & URL handling**: URL parameter parsing, MQTT topic construction, display name formatting
3. **MQTT connection**: WebSocket connection with auto-reconnection
4. **Capability detection**: Parses device features from state messages and bridge/devices topic
5. **Dynamic UI**: Show/hide controls based on detected capabilities
6. **State handler**: Processes incoming device state (power, brightness, color, color_temp)
7. **Device controls**: Event listeners for power, brightness, color temp, color palette, scenes
8. **Throttling**: Prevents MQTT flooding for slider inputs (300ms)
9. **Color conversion**: XY ↔ RGB ↔ Hex with gamma correction
10. **LocalStorage**: Per-device color palette persistence

### Modifying Devices

To add or remove devices, update `config.js`:

```javascript
const MQTT_CONFIG = {
  // ...
  devices: ["Device1_Led", "Device2", "Device3_Switch"],
  defaultDevice: "Device1_Led"
};
```

- Use the exact friendly name from Zigbee2MQTT
- Device names with "_Led" suffix will have it stripped in the UI display
- Ensure devices are paired and configured in Zigbee2MQTT

### Adjusting Throttle Interval

To change the slider throttle (default 300ms), modify in `index.html`:

```javascript
const BRIGHTNESS_THROTTLE_MS = 300; // milliseconds
```

- Lower values = more responsive but more MQTT traffic
- Higher values = less responsive but reduced network load
- Default 300ms provides good balance

## Browser Compatibility

- Modern browsers with ES6 support
- WebSocket support required
- LocalStorage support required
- Tested on Chrome, Firefox, Safari, Edge

## Security Considerations

⚠️ **Note**: MQTT credentials are stored in `config.js` (gitignored), keeping them out of the repository. However, they're still visible in client-side code at runtime.

**Recommendations for production**:
- Use TLS/SSL for MQTT connections (wss://)
- Consider server-side authentication proxy
- Restrict MQTT user permissions to specific topics

## Troubleshooting

### Connection Issues

1. **Check MQTT broker status**:
   ```bash
   # Check if broker is running
   systemctl status mosquitto
   ```

2. **Verify WebSocket port**:
   - Default WebSocket port is 9001
   - Check broker configuration for websocket listener

3. **Check browser console**:
   - Open Developer Tools (F12)
   - Look for connection errors or MQTT messages

### Device Not Responding

1. **Verify device name**: Check that device name in `config.js` matches Zigbee2MQTT friendly name exactly
2. **Check Zigbee2MQTT logs**: Look for device connectivity issues
3. **Ensure device is powered and paired**: Device should be online in Zigbee2MQTT
4. **Refresh page**: After pairing new devices, refresh to detect capabilities

### UI Controls Not Showing

1. **Check capability detection**: Open browser console and look for "Device exposes:" logs
2. **Verify device reports state**: Ensure device has published at least one state message
3. **Manual refresh**: Turn device on/off to trigger state update
4. **Check MQTT connection**: Green "Připojeno k MQTT brokeru" status indicates successful connection

### Color Temperature Slider Not Reaching Maximum

Some devices report their actual hardware limit lower than the generic Zigbee definition. For example:
- Generic definition: 150-500 mireds
- Actual device limit: 150-454 mireds

The device will clamp to its actual maximum when you try to set a higher value. This is normal behavior.

### Colors Not Matching (RGB Devices)

The application includes color conversion logging in the browser console to help debug color accuracy issues. Check console for XY→RGB conversion details.

## Language

The user interface is in **Czech**:
- "Stav: Vypnuto/Zapnuto" = State: Off/On
- "Jas" = Brightness
- "Teplota" = Temperature (color temperature)
- "RYCHLÉ SCÉNY" = Quick Scenes
- "BARVY" = Colors
- "Rano/Den/Večer/Noc" = Morning/Day/Evening/Night (scene names)
- "Připojeno k MQTT brokeru" = Connected to MQTT broker
- "Odpojeno" = Disconnected
- "Načítání možností světla..." = Loading light options...

## License

Not specified in the source code.

## Author

Not specified in the source code.
