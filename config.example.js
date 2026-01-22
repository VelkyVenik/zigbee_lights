// MQTT Configuration
// Copy this file to config.js and fill in your credentials
const MQTT_CONFIG = {
  url: "ws://YOUR_MQTT_BROKER_IP:9001",  // MQTT broker WebSocket URL
  username: "YOUR_USERNAME",              // MQTT username
  password: "YOUR_PASSWORD",              // MQTT password
  devices: ["Device1_Led", "Device2_Led", "Device3_Led"],  // Full MQTT device names
  defaultDevice: "Device1_Led",           // Default device when no ?device= param
  scenes: [                               // Scene definitions (stored on Zigbee device)
    { id: 1, name: "Morning", icon: "☀️" },
    { id: 2, name: "Day", icon: "☁️" },
    { id: 3, name: "Evening", icon: "🌅" },
    { id: 4, name: "Night", icon: "🌙" }
  ]
};
