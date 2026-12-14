# ALADA Ecosystem — Canonical Backend API & Socket.IO Contract (`API_CONTRACT.md`)

> **Source of truth:** `alada-ecosystem/backend/src/routes/*`, `alada-ecosystem/backend/src/sockets/index.ts`, and `alada-ecosystem/shared/src/*`.
> Match every route path, HTTP method, JSON field name, enum value, and Socket.IO event name **1:1**. Never invent or rename fields.

---

## 1. Base URL, Headers & Response Envelope

- **Default Backend Port:** `4000`
  - Android Studio Emulator: `http://10.0.2.2:4000`
  - Physical Phone / Watch on Wi-Fi: `http://<HOST_LAN_IP>:4000` (configurable at runtime, persisted locally)
- **Authentication Header:** `Authorization: Bearer <JWT>`
- **Content-Type:** `application/json`
- **All dates:** ISO-8601 strings (`ISODateString`).

### Standard Envelope
```json
// Success
{ "success": true, "data": { ... } }

// Error
{
  "success": false,
  "error": {
    "code": "STRING_CODE",
    "message": "Türkmen dilinde düşnükli ýalňyşlyk habary",
    "details": {}
  }
}
```

### Mandatory Constants
- `BRAND.name`: `"ALADA"`
- `BRAND.tagline`: `"Gyssagly kömek we saglyk sanly ulgamy"`
- `MEDICAL_DISCLAIMER`: `"Bu ulgam lukmançylyk kararlaryna goldaw beriji synag prototipidir; hakyky lukmanyň we kliniki barlagyň ornuny tutmaýar."`
- `DEFAULT_BP_THRESHOLD`: `{ "systolic": 155, "diastolic": 95 }`
- `SOS_COUNTDOWN_SECONDS`: `20`

---

## 2. Canonical Enums (Exact String Values)

- **UserRole:** `CITIZEN`, `DISPATCHER`, `DOCTOR`, `ADMIN`
- **Region:** `AHAL`, `BALKAN`, `DASHOGUZ`, `LEBAP`, `MARY`, `ASHGABAT`, `ARKADAG`
- **Gender:** `MALE`, `FEMALE`
- **BloodType:** `A_POS`, `A_NEG`, `B_POS`, `B_NEG`, `AB_POS`, `AB_NEG`, `O_POS`, `O_NEG`
- **VisionLevel:** `GOOD`, `MODERATE`, `LOW`, `BLIND`
- **DisabilityLevel:** `NONE`, `GROUP_1`, `GROUP_2`, `GROUP_3`
- **TelemetrySource:** `WATCH`, `ALADA_WATCH`, `HEALTH_CONNECT`, `GOOGLE_HEALTH_CONNECT`, `APPLE_HEALTH`, `APPLE_HEALTHKIT`, `MANUAL_DEMO`
- **EmergencyTrigger:** `WATCH_SOS`, `WATCH_FALL`, `MOBILE_SOS`, `BP_ANOMALY`, `GUARDIAN`, `WEB_SOS`, `SMS_FALLBACK`
- **EmergencyStatus:** `COUNTDOWN`, `CANCELLED`, `PENDING`, `DISPATCHED`, `EN_ROUTE`, `ARRIVED`, `COMPLETED`
  - Active statuses: `COUNTDOWN`, `PENDING`, `DISPATCHED`, `EN_ROUTE`, `ARRIVED`
- **EmergencyPriority:** `CRITICAL`, `HIGH`, `NORMAL`
- **FacilityType:** `HOSPITAL`, `PHARMACY`
- **BrigadeSpecialization:** `CARDIOLOGY`, `REANIMATION`, `GENERAL`
- **BrigadeStatus:** `AVAILABLE`, `BUSY`, `OFFLINE`
- **AppointmentType:** `IN_PERSON`, `ONLINE`
- **AppointmentStatus:** `SCHEDULED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`
- **DonationStatus:** `ACTIVE`, `PAUSED`
- **ChatType:** `PERSONAL_DOCTOR`, `DUTY_DOCTOR`, `DISPATCHER`

---

## 3. REST Endpoints

### 3.1 Health, Public & System
- **`GET /api/health`** (Public)
  - Response `data`: `{ service, status: "ok" | "degraded", database: "up" | "down", uptimeSeconds, timestamp }`
- **`GET /api/system/security-summary`** (Public)
  - Response `data`: `{ systemName, version, titleTk, privacyAndDemoMode, encryptionAndSecurityStandards, rbacRoles, allowedPlatformOrigins, openSourceAttributions }`
- **`GET /api/public/stats`** (Public)
  - Response `data`: `{ totalPeopleCaredFor, registeredCitizens, registeredElderlyAndWards, wardLinksCount, activeBrigades, totalBrigades, totalHospitals, totalPharmacies24x7, regionsCovered, completedEmergencyResponses, activeBloodDonors, updatedAt }`
- **`GET /api/public/regions-network`** (Public)
  - Response `data`: `{ regions: [{ region, labelTk, center: { lat, lng }, hospitals, pharmacies24x7, allPharmacies, brigades }] }`

---

### 3.2 Authentication (`/api/auth`)
- **`POST /api/auth/register`** (Public)
  - Body: `{ phone, email?, password, firstName, lastName, age, gender, bloodType, region, address?, gpsLat?, gpsLng?, gpsConsent?, hasDisability?, disabilityLevel?, visionLevel?, allergies?, chronicDiseases?, isRegisteredInAladaEmergency? }`
  - Response `201 data`: `{ token, user, profile, accessibility }`
- **`POST /api/auth/login`** (Public)
  - Body: `{ identifier? | phone? | email?, password }`
  - Response `200 data`: `{ token, user, profile, accessibility }`
- **`GET /api/auth/me`** (JWT)
  - Response `200 data`: `{ user, profile, adminPinVerified, accessibility }`

#### `accessibility` (`AutoAccessibilityFlags`)
```json
{
  "required": true,
  "recommendedTier": "standard" | "elevated" | "maximum",
  "visionLevel": "GOOD" | "MODERATE" | "LOW" | "BLIND",
  "hasDisability": false,
  "disabilityLevel": "NONE" | "GROUP_1" | "GROUP_2" | "GROUP_3"
}
```
> Auto-Accessibility triggers whenever `visionLevel` is `LOW` or `BLIND`, OR `hasDisability === true`.

---

### 3.3 Citizen Profile, Wards, Blood Donation, Appointments & Reminders (`/api/citizen`, JWT required)
- **`GET /api/citizen/profile`**
  - Response `data`: `{ profile, accessibility }` (includes `personalDoctor` and latest 10 `telemetry`)
- **`PUT /api/citizen/profile`**
  - Body (all optional): `{ firstName, lastName, age, gender, bloodType, region, address, gpsConsent, gpsLat, gpsLng, hasDisability, disabilityLevel, visionLevel, allergies, chronicDiseases, isRegisteredInAladaEmergency, personalDoctorId }`
  - Response `data`: `{ profile, accessibility }`
- **`GET /api/citizen/wards`**
  - Response `data`: `{ wards }` (each ward includes `wardProfile` with latest 5 `telemetry` and active `emergencyCalls`)
- **`POST /api/citizen/wards`**
  - Body: `{ firstName, lastName, age, gender, bloodType, region, relation, address?, gpsConsent?, gpsLat?, gpsLng?, hasDisability?, disabilityLevel?, visionLevel?, allergies?, chronicDiseases?, isElderlyPriority?, watchDeviceId?, bpThresholdSys?, bpThresholdDia? }`
  - Response `201 data`: `{ ward }`
- **`PATCH /api/citizen/wards/:id`**
  - Body (optional): `{ relation, isElderlyPriority, watchDeviceId, bpThresholdSys, bpThresholdDia, gpsConsent, gpsLat, gpsLng }`
  - Response `data`: `{ ward }`
- **`GET /api/citizen/blood-donations`** (Query: `region?`, `bloodType?`)
  - Response `data`: `{ myDonation, donorNetwork, bloodCenters }`
- **`POST /api/citizen/blood-donations`**
  - Body: `{ bloodType, region, lastDonationDate?, isAvailableUrgent?, status? }`
  - Response `data`: `{ donation }`
- **`GET /api/citizen/appointments`**
  - Response `data`: `{ appointments, catalog: { hospitals, doctors } }`
- **`POST /api/citizen/appointments`**
  - Body: `{ patientProfileId?, doctorId, facilityId, department, appointmentDate, timeSlot ("HH:MM"), type?, notes? }`
  - Response `201 data`: `{ appointment }`
- **`GET /api/citizen/reminders`**
  - Response `data`: `{ reminders: [{ id, profileId, patientName, medicineName, dosage, scheduleTimes, takenLogs, isActive, createdAt }] }`
- **`POST /api/citizen/reminders`** (Query: `notifyNow=true` optional)
  - Body: `{ profileId?, medicineName, dosage, scheduleTimes: ["HH:MM"] }`
  - Response `201 data`: `{ reminder }`
- **`PATCH /api/citizen/reminders/:id`**
  - Body (optional): `{ medicineName, dosage, scheduleTimes, isActive, markTaken: { scheduledFor?, takenAt? } }`
  - Response `data`: `{ reminder }`
- **`POST /api/citizen/reminders/:id/trigger-demo`**
  - Body (optional): `{ scheduledTime?, escalationDelayMs? }`

---

### 3.4 AI First-Aid & Nearest 24/7 Facility Guide (`/api/pharmacy-ai`)
- **`POST /api/pharmacy-ai/analyze`** (Optional JWT)
  - Body: `{ symptoms, profileId?, gpsLat?, gpsLng?, region? }`
  - Response `200 data`:
    ```json
    {
      "triage": {
        "severity": "CRITICAL_SOS" | "MODERATE" | "LOW",
        "recommendImmediateSos": false,
        "categoryTk": "...",
        "firstAidSteps": ["..."],
        "otcGuidance": ["..."],
        "patientSafetyAlertsTk": ["..."]
      },
      "referenceLocation": { "lat": 37.95, "lng": 58.38, "region": "ASHGABAT", "regionLabelTk": "Aşgabat şäheri" },
      "nearestPharmacies24x7": [{ "id", "name", "region", "regionLabelTk", "address", "phone", "is24x7", "gpsLat", "gpsLng", "distanceKm", "availableMedicines" }],
      "nearestHospitals": [{ "id", "name", "region", "regionLabelTk", "address", "phone", "is24x7", "gpsLat", "gpsLng", "distanceKm", "departments" }],
      "herbalGuidance": {
        "aiMode": "LLM_RAG" | "LOCAL_RAG",
        "summaryTk": "...",
        "recommendations": [{ "id", "plantNameTk", "plantNameLatin", "sourceBook", "volume", "pageRef", "content", "contraindications" }]
      },
      "disclaimer": "Bu ulgam lukmançylyk kararlaryna goldaw beriji synag prototipidir; hakyky lukmanyň we kliniki barlagyň ornuny tutmaýar."
    }
    ```

---

### 3.4b Lifestyle Profile & AI Fit / Preventive Calendar Organizer (`/api/wellness`, JWT required)
- **`GET /api/wellness/lifestyle`** & **`PUT /api/wellness/lifestyle`**
  - Body/Data: `{ workplace?, workType, sleepHours, bedtime, wakeTime, dietType, mealsPerDay, waterLiters, heightCm?, weightKg?, activityLevel, fitnessGoal, dietNotes? }`
  - Response `data`: `{ lifestyle, bmi, bmiCategoryTk }`
- **`GET /api/wellness/calendar`**
  - Response `data`: `{ events, latestVitals, safetyAdaptation: { highBpCaution, highHrCaution, watchGuidanceTk } }`
- **`POST /api/wellness/calendar/generate-ai-plan`**
  - Generates personalized daily Fit events (`WORKOUT`, `NUTRITION`, `WATER`, `SLEEP`) + preventive checkups (`CHECKUP_MONTHLY`, `CHECKUP_YEARLY`) adapted to Watch BP/HR telemetry.
- **`POST /api/wellness/calendar`** & **`PATCH /api/wellness/calendar/:id`**
  - Create custom event or toggle `isCompleted`.

---

### 3.5 Telemetry & Auto-SOS (`/api/telemetry`)
- **`POST /api/telemetry`** (Optional JWT — resolves profile via `profileId`, `watchDeviceId`, or JWT user)
  - Body: `{ profileId?, watchDeviceId?, source?, systolicBp?, diastolicBp?, heartRate?, spo2?, gpsLat?, gpsLng?, fallDetected?, recordedAt?, countdownMs? }`
  - Auto-SOS triggers when `fallDetected`, `systolicBp >= thresholdSys` (default 155), `systolicBp <= 85`, `diastolicBp >= thresholdDia` (default 95), or `heartRate >= 140`.
  - Response `201 data`: `{ telemetry, thresholds: { systolic, diastolic, heartRateMax }, autoSosTriggered, emergencyCall }`
- **`GET /api/telemetry/:profileId`** (JWT, Query: `limit?` default 30, max 100)
  - Response `data`: `{ profileId, telemetry }`

---

### 3.6 Emergency SOS & 20s Countdown (`/api/emergency`)
- **`POST /api/emergency`** and **`POST /api/emergency/trigger`** (Optional JWT)
  - Body: `{ profileId?, watchDeviceId?, triggeredBy?, priority?, immediate?, symptoms?, gpsLat?, gpsLng?, latestBp?, latestHr? }`
  - Response `201 data`: `{ call }` (`EmergencyCallPayload`)
- **`GET /api/emergency/active`** (Optional JWT, Query: `watchDeviceId?`)
  - Response `data`: `{ calls }` (each includes `assignedBrigade` and `targetHospital`)
- **`POST /api/emergency/:id/cancel`** (Optional JWT)
  - Clears server 20s countdown timer, marks `CANCELLED`, emits `sos:cancelled`.
  - Response `data`: `{ call }`
- **`POST /api/emergency/:id/escalate`** (Optional JWT)
  - Escalates `COUNTDOWN` immediately to `PENDING` and emits `sos:new_alert`.
  - Response `data`: escalated call payload + recommendations.
- **`GET /api/emergency/recommend/:callId`** (Optional JWT)
  - Response `data`: ranked brigade recommendations.

---

### 3.7 Watch Pairing & Health Sync Integrations (`/api/integrations`)
- **`POST /api/integrations/watch/request-code`** (Public — called by Wear OS Watch)
  - Body: `{ watchDeviceId }`
  - Response `201 data`: `{ code ("6-digit"), watchDeviceId, expiresAt, ttlSeconds }`
- **`POST /api/integrations/watch/pair`** (JWT — called by Mobile/Web to claim 6-digit code)
  - Body: `{ code ("6-digit"), wardDependentId?, profileId? }`
  - Response `200 data`: `{ paired: true, watchDeviceId, profileId, wardDependentId }`
- **`POST /api/integrations/health-sync`** (Optional JWT — batch sync from Google Health Connect / Apple HealthKit / Alada Watch)
  - Body: `{ profileId?, watchDeviceId?, source, readings: [{ systolicBp?, diastolicBp?, heartRate?, spo2?, gpsLat?, gpsLng?, fallDetected?, recordedAt? }] }` (1–250 readings)
  - Response `201 data`: `{ profileId, source, ingestedCount, trend7d, latestEvaluation }`
- **`GET /api/integrations/telemetry/:profileId/history`** (Optional JWT, Query: `days?` default 7, `limit?` default 120)
  - Response `data`: `{ profileId, windowDays, summary, series }`

---

### 3.8 Offline Queue & SMS Fallback (`/api/sync`)
- **`POST /api/sync/offline-queue`** (Optional JWT — idempotent by `clientEventId`)
  - Body: `{ actions: [{ clientEventId, type: "SOS" | "TELEMETRY" | "REMINDER_TAKEN", payload: {}, capturedAt }] }` (1–200 actions)
  - Response `200 data`: `{ syncedCount, skippedDuplicateCount, results: [{ clientEventId, type, status: "SYNCED" | "DUPLICATE_SKIPPED", result }] }`
- **`POST /api/sync/sms-fallback`** (Public)
  - Body: `{ smsText, wardProfileId? }`
  - Strict `smsText` format: `ALADA#SOS#<phone>#<lat>,<lng>#BP<sys>/<dia>#HR<bpm>`
  - Response `201 data`: `{ parsedSms, call, targetHospital }`

---

### 3.9 Routing (`/api/routing`)
- **`POST /api/routing/calculate`** (Optional JWT)
  - Body: `{ fromLat, fromLng, toLat, toLng, forceOffline? }`
  - Response `data`: `{ route: { source, from, to, distanceKm, etaMinutes, pointsCount, polyline } }`

---

### 3.10 Consultations & Two-Channel Doctor Chat (`/api/consultations`, JWT required)
- **`GET /api/consultations/duty-doctors`** (Query: `region?`, `specialization?`)
  - Response `data`: `{ count, dutyDoctors }`
- **`GET /api/consultations/contacts`**
  - Response `data`: `{ personalDoctorId, contacts }`
- **`GET /api/consultations/threads`** (Query: `chatType?`)
  - Response `data`: `{ threads }`
- **`GET /api/consultations`** & **`GET /api/consultations/messages`** (Query: `peerId?`, `chatType?`)
  - Response `data`: `{ messages, patientSnapshot }`
- **`POST /api/consultations`** & **`POST /api/consultations/messages`**
  - Body: `{ receiverId?, chatType?, message }` (`receiverId` optional for citizens on `PERSONAL_DOCTOR` / `DUTY_DOCTOR` — server auto-routes)
  - Response `201 data`: `{ message, routedDoctor, patientSnapshot }`
- **`POST /api/consultations/read`**
  - Body: `{ peerId, chatType? }`
  - Response `data`: `{ markedReadCount, messageIds }`

---

## 4. Socket.IO Real-Time Contract

### Connection Handshake
Connect to `SERVER_BASE_URL` with `auth`:
- **Mobile / Authenticated Client:** `auth: { token: "<JWT>", watchDeviceId?: "<optional>" }`
- **Standalone Wear OS Watch:** `auth: { watchDeviceId: "<WATCH_DEVICE_ID>" }` (or both `token` + `watchDeviceId`)

### Client -> Server Events
- `room:join-watch` — `{ watchDeviceId: string }` (with optional ack)
- `room:join-region` — `{ region: Region }` (staff only)
- `room:leave-region` — `{ region: Region }`
- `chat:typing-send` — `{ senderId: string, receiverId: string, isTyping: boolean }`

### Server -> Client Events (Primary)
- `telemetry:update` -> `TelemetryPayload` (`id, profileId, patientName?, source, systolicBp, diastolicBp, heartRate, spo2, location, isAnomaly, autoSosCallId?, recordedAt`)
- `sos:countdown_started` -> `EmergencyCallPayload`
- `sos:cancelled` -> `EmergencyStatusChangePayload & { call?: EmergencyCallPayload }`
- `sos:new_alert` -> `EmergencyCallPayload`
- `sos:status_updated` -> `EmergencyStatusChangePayload & { call?: EmergencyCallPayload }`
- `brigade:location_update` -> `BrigadeLocationPayload` (`brigadeId, code, region, specialization, status, location, lat?, lng?, remainingEtaMin?, progressPercent?, demoSpeed?, emergencyId, updatedAt`)
- `chat:new_message` -> `ChatMessagePayload`
- `chat:read` -> `{ messageIds: string[], readerId: string }`
- `chat:typing` -> `{ senderId: string, receiverId: string, isTyping: boolean }`
- `reminder:due` -> `ReminderDuePayload` (`reminderId, profileId, patientName, medicineName, dosage, scheduledTime, triggeredAt`)
- `reminder:missed_guardian_alert` -> `ReminderMissedGuardianPayload` (`reminderId, profileId, wardName, relation, medicineName, dosage, scheduledTime, escalatedAt, messageTk`)
- `doctor:notification` -> `DoctorNotificationPayload`
- `appointment:updated` -> `{ id, region, updatedAt }`
- `system:error` -> `{ code, message }`
