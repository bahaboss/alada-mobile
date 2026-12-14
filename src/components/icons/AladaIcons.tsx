import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Colors } from '../../theme/tokens';

export interface IconProps {
  size?: number;
  color?: string;
  secondaryColor?: string;
  active?: boolean;
}

/** Duotone Heart icon matching the iPhone vitals card reference */
export function HeartIcon({ size = 26, color = Colors.sosRed, active = true }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Defs>
        <LinearGradient id="heartGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FF5270" />
          <Stop offset="100%" stopColor={color} />
        </LinearGradient>
      </Defs>
      <Path
        d="M12 20.4C12 20.4 4 15.2 4 9.5C4 6.6 6.2 4.5 8.8 4.5C10.3 4.5 11.4 5.2 12 6.3C12.6 5.2 13.7 4.5 15.2 4.5C17.8 4.5 20 6.6 20 9.5C20 15.2 12 20.4 12 20.4Z"
        fill={active ? 'url(#heartGrad)' : 'rgba(229, 25, 55, 0.16)'}
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Crisp ECG Pulse Wave icon matching the 78 BPM card */
export function EcgPulseIcon({ size = 26, color = Colors.sosRed }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" fill="rgba(229, 25, 55, 0.10)" />
      <Path
        d="M2.5 12.5H6.5L8.7 7.5L11.4 17L14.1 9.5L15.9 12.5H21.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** SOS Bell with radiating alert arcs */
export function SosBellIcon({ size = 24, color = Colors.sosRed }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 10A6 6 0 1 0 6 10C6 14.5 4.2 16.5 4.2 16.5H19.8C19.8 16.5 18 14.5 18 10Z"
        fill="rgba(229, 25, 55, 0.16)"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M10 19.5C10.5 20.4 11.2 21 12 21C12.8 21 13.5 20.4 14 19.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M4.5 5.5C3.4 6.6 2.8 8 2.6 9.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M19.5 5.5C20.6 6.6 21.2 8 21.4 9.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

/** Home icon for Baş sahypa tab */
export function HomeIcon({ size = 24, color = Colors.navyMuted, active = false }: IconProps) {
  const strokeColor = active ? Colors.skyBlue : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10.6L12 4L20 10.6V19C20 19.8 19.3 20.5 18.5 20.5H5.5C4.7 20.5 4 19.8 4 19V10.6Z"
        fill={active ? '#38BDF8' : 'rgba(148, 163, 184, 0.16)'}
        fillOpacity={active ? 0.30 : 1}
        stroke={strokeColor}
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 20.5V14.5C9.5 13.7 10.2 13 11 13H13C13.8 13 14.5 13.7 14.5 14.5V20.5"
        fill={active ? '#FF2A54' : 'none'}
        fillOpacity={active ? 0.35 : 0}
        stroke={active ? '#FF2A54' : strokeColor}
        strokeWidth={1.85}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Statistics / Vitals Bars icon for Gözegçilik tab */
export function StatisticsIcon({ size = 24, color = Colors.navyMuted, active = false }: IconProps) {
  const strokeColor = active ? '#4F7CFF' : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="4" y="12" width="4" height="8" rx="1.6" fill={active ? '#34D399' : 'rgba(148,163,184,0.18)'} fillOpacity={active ? 0.45 : 1} stroke={active ? '#34D399' : strokeColor} strokeWidth={1.75} />
      <Rect x="10" y="5" width="4" height="15" rx="1.6" fill={active ? '#4F7CFF' : 'rgba(148,163,184,0.18)'} fillOpacity={active ? 0.45 : 1} stroke={strokeColor} strokeWidth={1.75} />
      <Rect x="16" y="9" width="4" height="11" rx="1.6" fill={active ? '#FF2A54' : 'rgba(148,163,184,0.18)'} fillOpacity={active ? 0.45 : 1} stroke={active ? '#FF2A54' : strokeColor} strokeWidth={1.75} />
    </Svg>
  );
}

/** Alerts / Reminders Bell icon */
export function AlertsIcon({ size = 24, color = Colors.navyMuted, active = false }: IconProps) {
  const strokeColor = active ? Colors.skyBlue : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 9.5A6 6 0 1 0 6 9.5C6 14 4.2 16 4.2 16H19.8C19.8 16 18 14 18 9.5Z"
        fill={active ? 'rgba(0, 136, 255, 0.20)' : 'rgba(11, 31, 68, 0.05)'}
        stroke={strokeColor}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M10 19C10.5 19.9 11.2 20.5 12 20.5C12.8 20.5 13.5 19.9 14 19" stroke={strokeColor} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

/** Precision Settings Gear icon */
export function SettingsIcon({ size = 24, color = Colors.navyMuted, active = false }: IconProps) {
  const strokeColor = active ? '#4F7CFF' : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle
        cx="12"
        cy="12"
        r="3.4"
        fill={active ? '#38BDF8' : 'rgba(148, 163, 184, 0.18)'}
        fillOpacity={active ? 0.45 : 1}
        stroke={active ? '#38BDF8' : strokeColor}
        strokeWidth={1.85}
      />
      <Path
        d="M19.4 15A1.65 1.65 0 0 0 19.7 16.8L19.8 16.9A2 2 0 1 1 17 19.7L16.9 19.6A1.65 1.65 0 0 0 15.1 19.3A1.65 1.65 0 0 0 14.1 20.8V21A2 2 0 1 1 10.1 21V20.9A1.65 1.65 0 0 0 9 19.4A1.65 1.65 0 0 0 7.2 19.7L7.1 19.8A2 2 0 1 1 4.3 17L4.4 16.9A1.65 1.65 0 0 0 4.7 15.1A1.65 1.65 0 0 0 3.2 14.1H3A2 2 0 1 1 3 10.1H3.1A1.65 1.65 0 0 0 4.6 9A1.65 1.65 0 0 0 4.3 7.2L4.2 7.1A2 2 0 1 1 7 4.3L7.1 4.4A1.65 1.65 0 0 0 8.9 4.7H9A1.65 1.65 0 0 0 10 3.2V3A2 2 0 1 1 14 3V3.1A1.65 1.65 0 0 0 15 4.6A1.65 1.65 0 0 0 16.8 4.3L16.9 4.2A2 2 0 1 1 19.7 7L19.6 7.1A1.65 1.65 0 0 0 19.3 8.9V9A1.65 1.65 0 0 0 20.8 10H21A2 2 0 1 1 21 14H20.9A1.65 1.65 0 0 0 19.4 15Z"
        stroke={strokeColor}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Wards / Elderly Family Care icon */
export function WardsIcon({ size = 24, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="9" cy="8" r="3.2" fill="rgba(0, 136, 255, 0.18)" stroke={color} strokeWidth={1.75} />
      <Path
        d="M3.5 19C3.5 16 6 14 9 14C12 14 14.5 16 14.5 19"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
      />
      <Circle cx="16.5" cy="9.5" r="2.3" fill="rgba(229, 25, 55, 0.14)" stroke={Colors.sosRed} strokeWidth={1.6} />
      <Path
        d="M14.8 18.5C15.1 16.5 16.6 15.2 18.6 15.2C19.6 15.2 20.5 15.6 21 16.3"
        stroke={Colors.sosRed}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** 24/7 Pharmacy Medical Cross icon */
export function PharmacyCrossIcon({ size = 24, color = Colors.navyMuted, active = false }: IconProps) {
  const strokeColor = active ? Colors.skyBlue : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="5"
        fill={active ? 'rgba(0, 136, 255, 0.18)' : 'rgba(11, 31, 68, 0.05)'}
        stroke={strokeColor}
        strokeWidth={1.75}
      />
      <Path d="M12 8V16M8 12H16" stroke={active ? Colors.sosRed : strokeColor} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** Doctor Stethoscope icon */
export function DoctorIcon({ size = 24, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 4V9.5C6 12.5 8.5 15 11.5 15C14.5 15 17 12.5 17 9.5V4"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
      />
      <Path d="M4.5 4H7.5M15.5 4H18.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M11.5 15V17.5C11.5 19.4 13 21 15 21C17 21 18.5 19.4 18.5 17.5V15.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Circle cx="18.5" cy="13.5" r="2" fill="rgba(0, 136, 255, 0.22)" stroke={color} strokeWidth={1.75} />
    </Svg>
  );
}

/** GPS Location Pin icon */
export function GpsPinIcon({ size = 24, color = Colors.skyBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21C12 21 18.5 15.2 18.5 10C18.5 6.4 15.6 3.5 12 3.5C8.4 3.5 5.5 6.4 5.5 10C5.5 15.2 12 21 12 21Z"
        fill="rgba(0, 136, 255, 0.16)"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="10" r="2.4" fill={color} />
    </Svg>
  );
}

/** Medical Safety / Shield Check icon */
export function ShieldCheckIcon({ size = 22, color = Colors.vitalGreen }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3L19 6V11.5C19 16 16 19.5 12 21C8 19.5 5 16 5 11.5V6L12 3Z"
        fill="rgba(0, 196, 125, 0.16)"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      <Path d="M8.8 12.2L11 14.4L15.4 9.8" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Accessibility Vision Eye icon */
export function VisionEyeIcon({ size = 22, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2.5 12C4.6 8 8 6 12 6C16 6 19.4 8 21.5 12C19.4 16 16 18 12 18C8 18 4.6 16 2.5 12Z"
        fill="rgba(0, 136, 255, 0.14)"
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="2.8" fill={color} />
    </Svg>
  );
}

/** Watch Sync icon */
export function WatchSyncIcon({ size = 22, color = Colors.skyBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="7" y="6" width="10" height="12" rx="4" fill="rgba(0, 136, 255, 0.16)" stroke={color} strokeWidth={1.75} />
      <Path d="M9.5 6V3.5H14.5V6M9.5 18V20.5H14.5V18" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M10 12H12L13 10.5L14 13.5" stroke={Colors.sosRed} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Server / Wi-Fi Pulse icon */
export function WifiPulseIcon({ size = 22, color = Colors.vitalGreen }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3.5 9.5C8.5 5 15.5 5 20.5 9.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M6.8 13C9.8 10.2 14.2 10.2 17.2 13" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Circle cx="12" cy="17.2" r="1.8" fill={color} />
    </Svg>
  );
}

/** Right Chevron icon */
export function ChevronRightIcon({ size = 18, color = Colors.navySubtle }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M9.5 6.5L15 12L9.5 17.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Glossy Duotone Blood / Oxygen Drop icon */
export function BloodDropIcon({ size = 24, color = Colors.sosRed }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.2C12 3.2 6 10.2 6 14.6C6 18 8.7 20.8 12 20.8C15.3 20.8 18 18 18 14.6C18 10.2 12 3.2 12 3.2Z"
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 14.8C9.5 16.3 10.6 17.5 12 17.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Operator / 112 Hotline Headset icon */
export function HeadsetOperatorIcon({ size = 24, color = Colors.navy }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12A7 7 0 0 1 19 12"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Rect x="3.5" y="11" width="3.5" height="6" rx="1.75" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.7} />
      <Rect x="17" y="11" width="3.5" height="6" rx="1.75" fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.7} />
      <Path d="M18.5 17V18.2C18.5 19.6 17.4 20.5 15.8 20.5H13" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}

/** Phone Call Handset icon */
export function PhoneCallIcon({ size = 22, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.6 4.5H9.2L10.6 8.3L8.8 9.6C9.8 11.7 11.5 13.4 13.6 14.4L14.9 12.6L18.7 14V16.6C18.7 17.8 17.7 18.8 16.5 18.7C10.5 18.2 5.8 13.5 5.3 7.5C5.2 6.3 5.5 4.5 6.6 4.5Z"
        fill={color}
        fillOpacity={0.18}
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Medical Briefcase / Medi Karta icon */
export function MediKitIcon({ size = 24, color = Colors.navyMuted, active = false }: IconProps) {
  const strokeColor = active ? Colors.skyBlue : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x="3.5"
        y="7.5"
        width="17"
        height="12.5"
        rx="3.5"
        fill={active ? 'rgba(0, 136, 255, 0.22)' : 'rgba(11, 31, 68, 0.06)'}
        stroke={strokeColor}
        strokeWidth={1.75}
      />
      <Path d="M9 7.5V5.8C9 4.9 9.7 4.2 10.6 4.2H13.4C14.3 4.2 15 4.9 15 5.8V7.5" stroke={strokeColor} strokeWidth={1.75} />
      <Path d="M12 11V16.5M9.2 13.75H14.8" stroke={active ? Colors.sosRed : strokeColor} strokeWidth={1.9} strokeLinecap="round" />
    </Svg>
  );
}

/** Person Profile Circle icon */
export function PersonCircleIcon({ size = 24, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" fill="rgba(0, 136, 255, 0.14)" stroke={color} strokeWidth={1.75} />
      <Circle cx="12" cy="9.2" r="2.8" fill={color} />
      <Path d="M7.2 17.6C8.2 15.5 10 14.5 12 14.5C14 14.5 15.8 15.5 16.8 17.6" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

/** Check Circle Success icon */
export function CheckCircleIcon({ size = 22, color = Colors.vitalGreen }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" fill={color} />
      <Path d="M8.2 12.2L10.8 14.8L16 9.4" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Turkmen Medicinal Herbal Leaf icon */
export function HerbalLeafIcon({ size = 22, color = Colors.vitalGreen }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19.5 4.5C13 4.5 7 8 5.5 14.5C5 16.6 5.5 18.5 5.5 18.5C5.5 18.5 7.4 19 9.5 18.5C16 17 19.5 11 19.5 4.5Z"
        fill={color}
        fillOpacity={0.18}
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      <Path d="M5.5 18.5L13.5 10.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

/** Source Book Citation icon */
export function BookSourceIcon({ size = 20, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.5 5.5C4.5 4.7 5.2 4 6 4H18.5V19H6C5.2 19 4.5 18.3 4.5 17.5V5.5Z"
        fill={color}
        fillOpacity={0.15}
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
      <Path d="M8.5 8.5H15M8.5 12H13.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

/** Fit & Preventive Checkup Calendar icon */
export function CalendarCheckIcon({ size = 22, color = Colors.skyBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x="3.5"
        y="5.5"
        width="17"
        height="15"
        rx="3.5"
        fill={color}
        fillOpacity={0.14}
        stroke={color}
        strokeWidth={1.75}
      />
      <Path d="M8 3.5V7M16 3.5V7M3.5 10H20.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M9 15L11.2 17.2L15.5 13" stroke={Colors.vitalGreen} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Workout / Fitness Pulse icon */
export function DumbbellPulseIcon({ size = 22, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3.5" y="9" width="3" height="6" rx="1.2" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.7} />
      <Rect x="17.5" y="9" width="3" height="6" rx="1.2" fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.7} />
      <Path d="M6.5 12H17.5M1.8 10.5V13.5M22.2 10.5V13.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

/** Sleep Schedule Moon icon */
export function SleepMoonIcon({ size = 20, color = Colors.medicalBlue }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19.2 14.8A7.5 7.5 0 0 1 9.2 4.8A7.8 7.8 0 1 0 19.2 14.8Z"
        fill={color}
        fillOpacity={0.18}
        stroke={color}
        strokeWidth={1.75}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Clean thin-stroke Search icon (for periwinkle pill search bar) */
export function SearchIcon({ size = 20, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="6.8" stroke={color} strokeWidth={2} />
      <Path d="M16.2 16.2L20.5 20.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** Neurology / Brain thin-stroke icon (for specialty squircle tile) */
export function BrainIcon({ size = 28, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9.5 4.5C7.6 4.5 6 6 6 7.8C4.8 8.3 4 9.5 4 11C4 12.2 4.6 13.3 5.5 13.9C5.3 14.4 5.2 15 5.2 15.6C5.2 17.7 6.9 19.5 9 19.5C10.1 19.5 11.1 19 11.7 18.2V5.6C11.1 4.9 10.4 4.5 9.5 4.5Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M14.5 4.5C16.4 4.5 18 6 18 7.8C19.2 8.3 20 9.5 20 11C20 12.2 19.4 13.3 18.5 13.9C18.7 14.4 18.8 15 18.8 15.6C18.8 17.7 17.1 19.5 15 19.5C13.9 19.5 12.9 19 12.3 18.2V5.6C12.9 4.9 13.6 4.5 14.5 4.5Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path d="M8 10.5C8.8 10.5 9.4 11.1 9.4 12M16 10.5C15.2 10.5 14.6 11.1 14.6 12" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

/** Clock Time-Slot icon (for Cyan squircle in Calendar Booking) */
export function ClockIcon({ size = 22, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="8.8" stroke={color} strokeWidth={1.9} />
      <Path d="M12 7.5V12.2L15.4 14.2" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Bespoke Stethoscope & Medical Heart Vector Illustration (for Discovery Hero Card) */
export function StethoscopeHeartHero({ width = 180, height = 104 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 180 104" fill="none">
      {/* Soft stethoscope tubing */}
      <Path
        d="M108 16C126 16 144 30 144 52C144 74 126 88 104 88C84 88 70 76 70 60C70 46 80 38 92 38"
        stroke="#0B1F44"
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <Path
        d="M96 14C96 28 104 38 116 38C128 38 136 28 136 14"
        stroke="#0B1F44"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Circle cx="96" cy="12" r="4" fill="#475569" />
      <Circle cx="136" cy="12" r="4" fill="#475569" />
      {/* Stethoscope chestpiece */}
      <Circle cx="72" cy="80" r="12" fill="#FFFFFF" stroke="#0B1F44" strokeWidth={3.2} />
      <Circle cx="72" cy="80" r="5" fill="#7C83FD" />
      {/* Medical plush red heart with crisp white cross */}
      <Path
        d="M52 24C44.5 16.5 31 21 31 32C31 44 46 53 52 58C58 53 73 44 73 32C73 21 59.5 16.5 52 24Z"
        fill="#E51937"
      />
      <Path d="M56 30V38M52 34H60" stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" />
    </Svg>
  );
}


