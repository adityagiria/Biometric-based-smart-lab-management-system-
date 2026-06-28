/*
 * ═══════════════════════════════════════════════════════════
 *  Biometric Smart Lab Management System — ESP32 Firmware
 *  Hardware: ESP32-WROOM-32 + R307 Optical Fingerprint Sensor
 * ═══════════════════════════════════════════════════════════
 *
 *  WIRING:
 *    ESP32 GPIO13 (RX2) ──── R307 TX  (Yellow/Green wire)
 *    ESP32 GPIO14 (TX2) ──── R307 RX  (White wire)
 *    ESP32 3.3V          ──── R307 VCC (Red wire)
 *    ESP32 GND            ──── R307 GND (Black wire)
 *
 *    NOTE: The R307 works at 3.3V logic. If your R307 module
 *    has 4 wires (Red, Black, Yellow/Green, White), connect:
 *      Red   → 3.3V (or VIN/5V if module needs 5V power)
 *      Black → GND
 *      Yellow/Green (TX) → GPIO13
 *      White (RX)        → GPIO14
 *
 *  LIBRARIES REQUIRED (install via Arduino IDE Library Manager):
 *    1. Adafruit Fingerprint Sensor Library (by Adafruit)
 *    2. ArduinoJson (by Benoit Blanchon) — version 6.x or 7.x
 *    3. WiFi (built-in with ESP32 board package)
 *    4. HTTPClient (built-in with ESP32 board package)
 *
 *  BOARD SETUP in Arduino IDE:
 *    1. File → Preferences → Additional Board Manager URLs:
 *       https://dl.espressif.com/dl/package_esp32_index.json
 *    2. Tools → Board → Boards Manager → search "esp32" → Install
 *    3. Tools → Board → ESP32 Dev Module
 *    4. Tools → Upload Speed → 115200
 *    5. Tools → Port → (select your COM port)
 *
 *  HOW IT WORKS:
 *    - SCAN MODE (default): Waits for finger, matches it against
 *      stored templates, sends the ID to the backend server.
 *      Backend allocates a workstation and logs attendance.
 *
 *    - ENROLLMENT MODE: When an admin starts enrollment from the
 *      web UI, the ESP32 detects it via polling and automatically
 *      switches to capture mode. It guides the user through 2 scans,
 *      stores the template, and notifies the backend.
 *
 *    - LOGOUT MODE: A second scan by the same person triggers logout
 *      (the backend handles checking if they're already logged in).
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Adafruit_Fingerprint.h>

// ════════════════════════════════════════════
//  ██████  CONFIGURATION — CHANGE THESE! ██████
// ════════════════════════════════════════════

// ── Your Wi-Fi credentials ──
const char* WIFI_SSID     = "NARZO 70X 5G";       // ← Put your Wi-Fi name here
const char* WIFI_PASSWORD = "9279269383";    // ← Put your Wi-Fi password here

// ── Your laptop's IP address running the Node.js server ──
// To find it: Open CMD → type "ipconfig" → look for "IPv4 Address"
// It's usually something like 192.168.1.xxx or 192.168.0.xxx
const char* SERVER_HOST   = "10.90.59.234";         // ← Change to your laptop's IP
const int   SERVER_PORT   = 5000;                    // ← Backend port (default 5000)

// ════════════════════════════════════════════
//  PIN CONFIGURATION (ESP32-WROOM-32)
// ════════════════════════════════════════════

// Hardware Serial 2 pins for R307 fingerprint sensor
#define SENSOR_RX  13  // ESP32 GPIO13 → connects to R307 TX wire
#define SENSOR_TX  14  // ESP32 GPIO14 → connects to R307 RX wire

// R307 sensor baud rate (default is 57600)
#define SENSOR_BAUD 57600

// ════════════════════════════════════════════
//  TIMING CONFIGURATION
// ════════════════════════════════════════════

#define SCAN_INTERVAL          100    // Check for finger every 100ms
#define ENROLL_POLL_INTERVAL   3000   // Poll backend for pending enrollment every 3s
#define WIFI_RETRY_DELAY       500    // Delay between WiFi retries
#define SCAN_COOLDOWN          2000   // Cooldown after a successful scan (ms)
#define ENROLL_TIMEOUT         15000  // Timeout for each fingerprint capture step (15s)

// ════════════════════════════════════════════
//  GLOBALS
// ════════════════════════════════════════════

// Hardware Serial 2 for R307 sensor
HardwareSerial sensorSerial(2);
Adafruit_Fingerprint finger = Adafruit_Fingerprint(&sensorSerial);

// Timing trackers
unsigned long lastEnrollPoll = 0;
unsigned long lastScanTime = 0;

// State machine
enum Mode { MODE_SCAN, MODE_ENROLL };
Mode currentMode = MODE_SCAN;

// Track last scanned ID to detect double-scan (logout)
int lastScannedId = -1;
unsigned long lastScannedTime = 0;
#define DOUBLE_SCAN_WINDOW 5000  // 5 second window for double-scan logout


// ══════════════════════════════════════════════
//  SETUP
// ══════════════════════════════════════════════

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("===================================================");
  Serial.println("  Biometric Smart Lab Management System");
  Serial.println("  ESP32-WROOM-32 + R307 Fingerprint Sensor");
  Serial.println("===================================================");
  Serial.println();

  // ── Initialize R307 fingerprint sensor ──
  sensorSerial.begin(SENSOR_BAUD, SERIAL_8N1, SENSOR_RX, SENSOR_TX);
  finger.begin(SENSOR_BAUD);

  Serial.print("Connecting to R307 sensor... ");
  if (finger.verifyPassword()) {
    Serial.println("OK!");
    finger.getParameters();
    Serial.print("   Sensor capacity: ");
    Serial.print(finger.capacity);
    Serial.println(" fingerprints");
    Serial.print("   Security level:  ");
    Serial.println(finger.security_level);

    // Count stored templates
    finger.getTemplateCount();
    Serial.print("   Stored templates: ");
    Serial.println(finger.templateCount);
  } else {
    Serial.println("FAILED!");
    Serial.println();
    Serial.println("   Could not find R307 sensor. Check wiring:");
    Serial.println("   ESP32 GPIO13 (RX2) --> R307 TX (Yellow/Green)");
    Serial.println("   ESP32 GPIO14 (TX2) --> R307 RX (White)");
    Serial.println("   ESP32 3.3V         --> R307 VCC (Red)");
    Serial.println("   ESP32 GND          --> R307 GND (Black)");
    Serial.println();
    Serial.println("   Halting. Fix wiring and reset.");
    while (1) { delay(1000); }  // Halt forever
  }

  // ── Connect to Wi-Fi ──
  connectWiFi();

  Serial.println();
  Serial.println("READY — Waiting for fingerprint scan...");
  Serial.println("(Enrollment activates automatically from the web UI)");
  Serial.println();
}


// ══════════════════════════════════════════════
//  MAIN LOOP
// ══════════════════════════════════════════════

void loop() {
  // Ensure WiFi is connected
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected, reconnecting...");
    connectWiFi();
  }

  // ── Check for pending enrollment from web UI ──
  if (currentMode == MODE_SCAN && millis() - lastEnrollPoll > ENROLL_POLL_INTERVAL) {
    lastEnrollPoll = millis();
    checkForPendingEnrollment();
  }

  // ── Scan mode: check for finger ──
  if (currentMode == MODE_SCAN) {
    // Add cooldown after successful scan
    if (millis() - lastScanTime > SCAN_COOLDOWN) {
      scanFingerprint();
    }
  }

  delay(SCAN_INTERVAL);
}


// ══════════════════════════════════════════════
//  WI-FI CONNECTION
// ══════════════════════════════════════════════

void connectWiFi() {
  Serial.println("Starting WiFi connection...");

  // Set WiFi to station mode and disconnect from an AP if it was previously connected
  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  delay(100);

  // Initialize the WiFi connection
  Serial.print("Connecting to: ");
  Serial.println(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  // Wait for the connection to establish
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  // Print success message and the assigned IP address
  Serial.println("");
  Serial.println("WiFi connected successfully!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
  Serial.print("Backend:    http://");
  Serial.print(SERVER_HOST);
  Serial.print(":");
  Serial.println(SERVER_PORT);
}


// ══════════════════════════════════════════════
//  SCAN MODE — Match a fingerprint
// ══════════════════════════════════════════════

void scanFingerprint() {
  // Quick check: is there a finger on the sensor?
  uint8_t result = finger.getImage();

  if (result == FINGERPRINT_NOFINGER) {
    return;  // No finger present
  }

  if (result != FINGERPRINT_OK) {
    // Image capture error (dirty sensor, etc.)
    return;
  }

  // ── Finger detected! Process it ──
  Serial.println("--- Finger detected! ---");

  // Convert image to feature template (buffer 1)
  result = finger.image2Tz();
  if (result != FINGERPRINT_OK) {
    Serial.println("   Could not process image. Try again.");
    waitForFingerRemoval();
    return;
  }

  // Search for a match in sensor memory
  result = finger.fingerSearch();
  if (result != FINGERPRINT_OK) {
    Serial.println("   No match found — fingerprint not registered.");
    Serial.println("   Register this person via the web UI first.");
    waitForFingerRemoval();
    return;
  }

  // ── Match found! ──
  int fingerprintId = finger.fingerID;
  int confidence = finger.confidence;

  Serial.print("   Match! Template ID: ");
  Serial.print(fingerprintId);
  Serial.print("  (confidence: ");
  Serial.print(confidence);
  Serial.println(")");

  // ── Check for double-scan (logout) ──
  if (lastScannedId == fingerprintId &&
      millis() - lastScannedTime < DOUBLE_SCAN_WINDOW) {
    Serial.println("   Double-scan detected → LOGOUT");
    sendLogoutToBackend(fingerprintId);
    lastScannedId = -1;  // Reset so next scan is login again
  } else {
    // Normal login scan
    sendScanToBackend(fingerprintId);
    lastScannedId = fingerprintId;
    lastScannedTime = millis();
  }

  lastScanTime = millis();
  waitForFingerRemoval();
  Serial.println("READY — Waiting for next scan...\n");
}

/**
 * Wait until the finger is removed from the sensor
 */
void waitForFingerRemoval() {
  delay(500);
  while (finger.getImage() != FINGERPRINT_NOFINGER) {
    delay(100);
  }
}


// ══════════════════════════════════════════════
//  BACKEND COMMUNICATION — Scan (Login)
// ══════════════════════════════════════════════

void sendScanToBackend(int fingerprintId) {
  HTTPClient http;

  String url = String("http://") + SERVER_HOST + ":" + SERVER_PORT + "/api/esp/scan";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000);

  String body = "{\"fingerprintId\":" + String(fingerprintId) + "}";

  Serial.print("   Sending to backend... ");
  int httpCode = http.POST(body);

  if (httpCode > 0) {
    String response = http.getString();

    JsonDocument doc;
    DeserializationError err = deserializeJson(doc, response);

    if (!err && doc["ok"].as<int>() == 1) {
      const char* name = doc["name"];
      const char* roll = doc["roll"];
      const char* sys  = doc["sys"];
      int already = doc["already"];

      Serial.println("OK!");
      Serial.println("+----------------------------------+");
      Serial.print("|  Name:   "); Serial.println(name);
      Serial.print("|  Roll:   "); Serial.println(roll);
      Serial.print("|  System: "); Serial.println(sys);
      if (already) {
        Serial.println("|  (Already logged in)");
      }
      Serial.println("+----------------------------------+");
    } else {
      Serial.println("Rejected");
      Serial.print("   Response: "); Serial.println(response);
    }
  } else {
    Serial.print("HTTP Error: ");
    Serial.println(httpCode);
    Serial.println("   Is the backend running? Check:");
    Serial.print("   http://"); Serial.print(SERVER_HOST);
    Serial.print(":"); Serial.println(SERVER_PORT);
  }

  http.end();
}


// ══════════════════════════════════════════════
//  BACKEND COMMUNICATION — Logout
// ══════════════════════════════════════════════

void sendLogoutToBackend(int fingerprintId) {
  HTTPClient http;

  String url = String("http://") + SERVER_HOST + ":" + SERVER_PORT + "/api/esp/logout";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000);

  String body = "{\"fingerprintId\":" + String(fingerprintId) + "}";

  Serial.print("   Sending logout... ");
  int httpCode = http.POST(body);

  if (httpCode > 0) {
    String response = http.getString();

    JsonDocument doc;
    DeserializationError err = deserializeJson(doc, response);

    if (!err && doc["ok"].as<int>() == 1) {
      const char* name = doc["name"];
      Serial.println("OK!");
      Serial.println("+----------------------------------+");
      Serial.print("|  Goodbye, "); Serial.print(name); Serial.println("!");
      Serial.println("|  Logged out successfully");
      Serial.println("+----------------------------------+");
    } else {
      Serial.println("Rejected");
    }
  } else {
    Serial.print("HTTP Error: ");
    Serial.println(httpCode);
  }

  http.end();
}


// ══════════════════════════════════════════════
//  ENROLLMENT — Capture a new fingerprint
// ══════════════════════════════════════════════

/**
 * Polls the backend to check if the web UI has started an enrollment.
 * If yes, switches to enrollment mode and guides the user through capture.
 */
void checkForPendingEnrollment() {
  HTTPClient http;

  String url = String("http://") + SERVER_HOST + ":" + SERVER_PORT + "/api/esp/enroll/status";
  http.begin(url);
  http.setTimeout(3000);

  int httpCode = http.GET();
  if (httpCode <= 0) {
    Serial.print("   Poll connection failed, error: ");
    Serial.println(http.errorToString(httpCode).c_str());
    http.end();
    return;
  }
  if (httpCode != 200) {
    Serial.print("   Poll got non-200 HTTP code: ");
    Serial.println(httpCode);
    http.end();
    return;
  }

  String response = http.getString();
  http.end();

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, response);
  if (err) {
    Serial.print("   JSON parsing failed on poll: ");
    Serial.println(err.c_str());
    return;
  }

  int active = doc["active"];
  if (active != 1) return;

  const char* status = doc["status"];
  if (String(status) != "waiting") return;

  // ── Enrollment is pending! ──
  const char* studentName = doc["name"];
  const char* studentRoll = doc["rollNumber"];

  Serial.println();
  Serial.println("====== ENROLLMENT MODE ======");
  Serial.print("   Student: "); Serial.println(studentName);
  Serial.print("   Roll:    "); Serial.println(studentRoll);
  Serial.println("=============================");

  // Get the next available template slot
  int nextId = getNextFingerprintId();
  if (nextId < 1 || nextId > (int)finger.capacity) {
    Serial.println("   ERROR: Could not get valid template slot.");
    Serial.print("   Received slot: "); Serial.println(nextId);
    Serial.print("   Sensor capacity: "); Serial.println(finger.capacity);
    return;
  }

  Serial.print("   Template slot: #"); Serial.println(nextId);

  // Switch to enrollment mode (stops normal scanning)
  currentMode = MODE_ENROLL;

  // Capture the fingerprint (R307 requires 2 scans)
  bool success = enrollFingerprint(nextId);

  if (success) {
    sendEnrollToBackend(nextId);
    Serial.println("   Enrollment complete!");
  } else {
    Serial.println("   Enrollment failed. Try again from the web UI.");
  }

  // Return to normal scan mode
  currentMode = MODE_SCAN;
  Serial.println("\nREADY — Waiting for fingerprint scan...\n");
}


/**
 * GET /api/esp/next-id — get the next available template slot number
 */
int getNextFingerprintId() {
  HTTPClient http;

  String url = String("http://") + SERVER_HOST + ":" + SERVER_PORT + "/api/esp/next-id";
  http.begin(url);
  http.setTimeout(3000);

  int httpCode = http.GET();
  if (httpCode != 200) {
    http.end();
    return -1;
  }

  String response = http.getString();
  http.end();

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, response);
  if (err) return -1;

  return doc["nextId"].as<int>();
}


/**
 * Enroll a fingerprint at the given template slot.
 * The R307 sensor requires TWO scans of the same finger.
 * Returns true on success, false on failure.
 */
bool enrollFingerprint(int id) {
  // ══ SCAN 1 of 2 ══
  Serial.println();
  Serial.println("   STEP 1/2: Place your finger on the sensor...");

  int result = waitForFinger(ENROLL_TIMEOUT);
  if (result != FINGERPRINT_OK) {
    Serial.println("   Timeout — no finger detected.");
    return false;
  }

  Serial.println("   Processing first scan...");
  if (finger.image2Tz(1) != FINGERPRINT_OK) {
    Serial.println("   Failed to process first image.");
    return false;
  }

  Serial.println("   First scan OK! Remove your finger...");

  // Wait for finger removal
  delay(1000);
  while (finger.getImage() != FINGERPRINT_NOFINGER) {
    delay(100);
  }

  // ══ SCAN 2 of 2 ══
  Serial.println("   STEP 2/2: Place the SAME finger again...");

  result = waitForFinger(ENROLL_TIMEOUT);
  if (result != FINGERPRINT_OK) {
    Serial.println("   Timeout — no finger detected for second scan.");
    return false;
  }

  Serial.println("   Processing second scan...");
  if (finger.image2Tz(2) != FINGERPRINT_OK) {
    Serial.println("   Failed to process second image.");
    return false;
  }

  // ══ Create and store model ══
  Serial.println("   Creating fingerprint model...");
  if (finger.createModel() != FINGERPRINT_OK) {
    Serial.println("   ERROR: Fingerprints did not match! The two scans");
    Serial.println("   must be the same finger. Try again.");
    return false;
  }

  Serial.print("   Storing template at slot #");
  Serial.print(id);
  Serial.println("...");
  if (finger.storeModel(id) != FINGERPRINT_OK) {
    Serial.println("   ERROR: Failed to store template in sensor memory.");
    return false;
  }

  Serial.println("   Fingerprint stored successfully!");
  return true;
}


/**
 * Wait for a finger to be placed on the sensor.
 * Returns FINGERPRINT_OK when a finger is detected, or error on timeout.
 */
int waitForFinger(unsigned long timeoutMs) {
  unsigned long start = millis();

  while (millis() - start < timeoutMs) {
    uint8_t result = finger.getImage();
    if (result == FINGERPRINT_OK) {
      return FINGERPRINT_OK;
    }
    if (result != FINGERPRINT_NOFINGER) {
      // Some error (dirty sensor, partial scan)
      Serial.println("   Sensor error — try again.");
    }
    delay(100);
  }

  return FINGERPRINT_NOFINGER;  // Timeout
}


/**
 * POST /api/esp/enroll/fingerprint — tell backend the fingerprint was captured
 */
void sendEnrollToBackend(int fingerprintId) {
  HTTPClient http;

  String url = String("http://") + SERVER_HOST + ":" + SERVER_PORT + "/api/esp/enroll/fingerprint";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000);

  String body = "{\"fingerprintId\":" + String(fingerprintId) + "}";

  Serial.print("   Sending to backend... ");
  int httpCode = http.POST(body);

  if (httpCode > 0) {
    String response = http.getString();

    JsonDocument doc;
    DeserializationError err = deserializeJson(doc, response);

    if (!err && doc["ok"].as<int>() == 1) {
      Serial.println("OK!");
      Serial.println("+----------------------------------+");
      Serial.println("|      ENROLLMENT COMPLETE!        |");
      Serial.print("|  Name:    "); Serial.println(doc["name"].as<const char*>());
      Serial.print("|  Roll:    "); Serial.println(doc["roll"].as<const char*>());
      Serial.print("|  Bio ID:  "); Serial.println(doc["bioId"].as<const char*>());
      Serial.println("+----------------------------------+");
    } else {
      Serial.println("Backend rejected enrollment.");
      Serial.print("   Response: "); Serial.println(response);
    }
  } else {
    Serial.print("HTTP Error: ");
    Serial.println(httpCode);
  }

  http.end();
}
