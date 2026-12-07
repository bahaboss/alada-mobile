# Project Rules: "ALADA Mobile" (React Native Expo — iOS Soft Glass Style)

## 1. Visual Aesthetic (Strict iPhone Soft Liquid Glass Style)
- Match the attached iPhone reference image: airy alabaster-white canvas (`#F4F7FC` -> `#FFFFFF`), subtle flowing luminous silk/aurora light waves (`#E51937` red & `#0088FF` blue) softly glowing behind the lower-right glass layers.
- Cards & Bottom Tab Bar: Apple iOS frosted glass (`expo-blur` BlurView + `rgba(255, 255, 255, 0.72)` fill, `1.5px` crisp white inner border `rgba(255,255,255,0.95)`, soft blue-tinted shadow `rgba(0, 74, 173, 0.08)`, `24px` pill/squircle radius).
- Typography: Clean iOS SF-Pro / `Plus Jakarta Sans` hierarchy, deep navy `#0B1F44` headings, tabular numerals for `124/82 mmHg` and `78 BPM`.
- Springy iOS feel: Use `expo-haptics` on button taps, smooth Reanimated spring transitions, safe-area insets (`SafeAreaView`), and floating translucent iOS bottom tab bar.

## 2. Role Scope & Backend Sync
- Strictly for **Citizens & Guardians (`CITIZEN` role ONLY)** — NO ambulance brigade, dispatcher, doctor CRM, or admin panels.
- ALWAYS follow `.agent/rules/API_CONTRACT.md` 1:1 for all endpoints, enums, and Socket.IO events.
- Configurable `SERVER_BASE_URL` (laptop LAN IP, e.g., `http://192.168.1.x:4000`) persisted in `AsyncStorage` and editable right from the Splash/Login gear icon and Settings so Expo Go on a real phone connects effortlessly.

## 3. Language, Safety & No Default Icons
- 100% **Turkmen (Türkmen dili)** UI text (`ä, ö, ü, ý, ň, ž, ş, ç`).
- STRICT NO DEFAULT ICONS: Never use emojis or raw stock icon libraries (`@expo/vector-icons` defaults). Build bespoke thin-stroke/duotone `react-native-svg` components in `/src/components/icons/AladaIcons.tsx`.
- Auto-Accessibility: Automatically scale text (`1.28x`) and boost card border contrast when the synced profile has `visionLevel: LOW | BLIND` or `hasDisability: true`.
- Display the Turkmen medical prototype disclaimer on AI Pharmacy and About screens.
