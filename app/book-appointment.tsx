import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../src/theme/themedColors';
import { useNeoTheme } from '../src/store/useThemeStore';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { GlassCard } from '../src/theme/GlassCard';
import { ApplePressable } from '../src/components/ApplePressable';
import {
  MotionScrollBar,
  MotionSection,
  computeScrollProgress,
} from '../src/components/MotionPrimitives';
import { Colors, Radii, Spacing } from '../src/theme/tokens';
import {
  AlertsIcon,
  CheckCircleIcon,
  ClockIcon,
  DoctorIcon,
  GpsPinIcon,
  ShieldCheckIcon,
} from '../src/components/icons/AladaIcons';
import { useAuthStore } from '../src/store/useAuthStore';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient, extractApiErrorMessage } from '../src/services/apiClient';
import {
  REGION_LABELS_TK,
  type ApiResponse,
  type AppointmentItem,
  type Region,
} from '../src/types/contract';

const WEEKDAYS_TK = ['Du', 'Si', 'Ça', 'Pe', 'An', 'Şe', 'Ýe'];
const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '17:00',
] as const;
const ALL_REGIONS: Region[] = [
  'ASHGABAT',
  'ARKADAG',
  'AHAL',
  'BALKAN',
  'DASHOGUZ',
  'LEBAP',
  'MARY',
];

const SPECIALTY_CATEGORIES = [
  { id: 'Kardiologiýa', label: 'Kardiologiýa', sub: 'Ýürek we damar', bg: '#C8FAD6', ink: '#065F46' },
  { id: 'Terapiýa', label: 'Terapiýa', sub: 'Umumy bejergi', bg: '#D6ECFF', ink: '#075985' },
  { id: 'Oftalmologiýa', label: 'Oftalmologiýa', sub: 'Göz lukmany', bg: '#EAE0FF', ink: '#5B21B6' },
  { id: 'Newrologiýa', label: 'Newrologiýa', sub: 'Nerw ulgamy', bg: '#FEF3C7', ink: '#92400E' },
  { id: 'Hirurgiýa', label: 'Hirurgiýa', sub: 'Gyssagly kömek', bg: '#FFE0E6', ink: '#9F1239' },
] as const;

const APPT_STATUS_TK: Record<string, { label: string; bg: string; color: string }> = {
  SCHEDULED: { label: 'Meýilleşdirilen', bg: Colors.periwinkleSoft, color: Colors.periwinkleDeep },
  CONFIRMED: { label: 'Tassyklanan', bg: Colors.vitalGreenSoft, color: Colors.vitalGreen },
  COMPLETED: { label: 'Tamamlanan', bg: Colors.skyBlueSoft, color: Colors.medicalBlue },
  CANCELLED: { label: 'Ýatyrylan', bg: Colors.sosRedSoft, color: Colors.sosRed },
};

interface CatalogHospital {
  id: string;
  name: string;
  region: Region;
  address: string;
  departments: string[];
}

interface CatalogDoctor {
  id: string;
  specialization: string | null;
  region: Region;
}

interface WardOption {
  profileId: string;
  label: string;
}

interface ConfirmedTalon {
  dateStr: string;
  timeSlot: string;
  department: string;
  doctorLabel: string;
  hospitalName: string;
  patientLabel: string;
  visitType: 'ONLINE' | 'IN_PERSON';
  reminderSet: boolean;
}

export default function BookAppointmentScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const { profile, refreshProfile } = useAuthStore();
  const scaled = useAccessibilityStore((s) => s.scaled);

  const today = useMemo(() => new Date(), []);
  const [viewYear] = useState(today.getFullYear());
  const [viewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<number>(today.getDate());
  const [selectedTime, setSelectedTime] = useState<string>('10:00');
  const [visitType, setVisitType] = useState<'ONLINE' | 'IN_PERSON'>('IN_PERSON');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [notes, setNotes] = useState('');

  // Web-parity filters & selectors
  const [selectedRegion, setSelectedRegion] = useState<Region | 'ALL'>('ALL');
  const [department, setDepartment] = useState<string>(SPECIALTY_CATEGORIES[0].id);
  const [patientProfileId, setPatientProfileId] = useState<string>(profile?.id ?? '');
  const [wards, setWards] = useState<WardOption[]>([]);

  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [hospitals, setHospitals] = useState<CatalogHospital[]>([]);
  const [doctors, setDoctors] = useState<CatalogDoctor[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>('');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [settingPersonal, setSettingPersonal] = useState(false);
  const [talon, setTalon] = useState<ConfirmedTalon | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [apptRes, wardsRes] = await Promise.all([
        apiClient.get<
          ApiResponse<{
            appointments: AppointmentItem[];
            catalog: { hospitals: CatalogHospital[]; doctors: CatalogDoctor[] };
          }>
        >('/api/citizen/appointments'),
        apiClient
          .get<
            ApiResponse<{
              wards: Array<{
                relation: string;
                wardProfile: { id: string; firstName: string; lastName: string };
              }>;
            }>
          >('/api/citizen/wards')
          .catch(() => null),
      ]);

      if (apptRes.data.success) {
        const hList = apptRes.data.data.catalog.hospitals ?? [];
        const dList = apptRes.data.data.catalog.doctors ?? [];
        setAppointments(apptRes.data.data.appointments ?? []);
        setHospitals(hList);
        setDoctors(dList);
        setSelectedHospitalId((prev) => prev || hList[0]?.id || '');
        setSelectedDoctorId((prev) => prev || profile?.personalDoctorId || dList[0]?.id || '');
      }

      if (wardsRes?.data?.success) {
        setWards(
          wardsRes.data.data.wards.map((w) => ({
            profileId: w.wardProfile.id,
            label: `${w.wardProfile.firstName} ${w.wardProfile.lastName} (${w.relation})`,
          })),
        );
      }
    } catch {
      // keep fallback state
    } finally {
      setLoading(false);
    }
  }, [profile?.personalDoctorId]);

  useEffect(() => {
    if (profile?.id && !patientProfileId) setPatientProfileId(profile.id);
    void loadCatalog();
  }, [profile?.id, patientProfileId, loadCatalog]);

  const filteredDoctors = useMemo(() => {
    const list = doctors.filter((d) => selectedRegion === 'ALL' || d.region === selectedRegion);
    return list.length > 0 ? list : doctors;
  }, [doctors, selectedRegion]);

  const filteredHospitals = useMemo(() => {
    const list = hospitals.filter((h) => selectedRegion === 'ALL' || h.region === selectedRegion);
    return list.length > 0 ? list : hospitals;
  }, [hospitals, selectedRegion]);

  const activeDoctor =
    filteredDoctors.find((d) => d.id === selectedDoctorId) ?? filteredDoctors[0] ?? null;
  const activeHospital =
    filteredHospitals.find((h) => h.id === selectedHospitalId) ??
    filteredHospitals.find((h) => activeDoctor && h.region === activeDoctor.region) ??
    filteredHospitals[0] ??
    null;

  const isCurrentPersonalDoctor =
    Boolean(activeDoctor?.id) && profile?.personalDoctorId === activeDoctor?.id;

  const handleSelectDoctor = (doc: CatalogDoctor) => {
    Haptics.selectionAsync();
    setSelectedDoctorId(doc.id);
    const matchingHospital = hospitals.find((h) => h.region === doc.region);
    if (matchingHospital) setSelectedHospitalId(matchingHospital.id);
  };

  const handleAssignPersonalDoctor = async () => {
    if (!activeDoctor || settingPersonal) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSettingPersonal(true);
    try {
      await apiClient.put('/api/citizen/profile', { personalDoctorId: activeDoctor.id });
      await refreshProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Şahsy lukman berkidildi',
        `${activeDoctor.specialization ?? department} (${REGION_LABELS_TK[activeDoctor.region]}) siziň şahsy lukmanyňyz hökmünde bellendi.`,
      );
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setSettingPersonal(false);
    }
  };

  // Monday-first calendar cells
  const calendarDays = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const mondayOffset = (first.getDay() + 6) % 7;
    const cells: Array<{ day: number | null; key: string }> = [];
    for (let i = 0; i < mondayOffset; i++) cells.push({ day: null, key: `empty-${i}` });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, key: `day-${d}` });
    while (cells.length % 7 !== 0) cells.push({ day: null, key: `tail-${cells.length}` });
    return cells;
  }, [viewYear, viewMonth]);

  const patientLabel = useMemo(() => {
    if (!patientProfileId || patientProfileId === profile?.id) {
      return profile ? `${profile.firstName} ${profile.lastName} (Özüm)` : 'Özüm';
    }
    return wards.find((w) => w.profileId === patientProfileId)?.label ?? 'Hossarlykdaky ýakynym';
  }, [patientProfileId, profile, wards]);

  const handleConfirmBooking = async () => {
    if (!activeHospital || !activeDoctor) {
      Alert.alert('Maglumat ýetmeýär', 'Hassahana we lukman sanawy entek ýüklenmedi.');
      return;
    }
    setSubmitting(true);
    try {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
        selectedDay,
      ).padStart(2, '0')}`;

      const res = await apiClient.post<ApiResponse<{ appointment: AppointmentItem }>>(
        '/api/citizen/appointments',
        {
          patientProfileId: patientProfileId || undefined,
          doctorId: activeDoctor.id,
          facilityId: activeHospital.id,
          department,
          appointmentDate: dateStr,
          timeSlot: selectedTime,
          type: visitType,
          notes: notes.trim() || null,
        },
      );

      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        let reminderSet = false;
        if (reminderEnabled) {
          try {
            const perm = await Notifications.requestPermissionsAsync();
            if (perm.status === 'granted') {
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'ALADA Kabul edişlik ýatlatmasy',
                  body: `${dateStr} sagat ${selectedTime} · ${activeHospital.name}`,
                },
                trigger: {
                  type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                  seconds: 60,
                },
              });
              reminderSet = true;
            }
          } catch {
            // Optional notification
          }
        }
        setNotes('');
        void loadCatalog();
        setTalon({
          dateStr,
          timeSlot: selectedTime,
          department,
          doctorLabel: activeDoctor.specialization ?? `${department} lukmany`,
          hospitalName: activeHospital.name,
          patientLabel,
          visitType,
          reminderSet,
        });
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <MotionScrollBar progress={scrollProgress} />
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>Yza</Text>
          </Pressable>
          <Text style={[styles.title, { fontSize: scaled(18) }]}>Kabul edişlige ýazyl</Text>
          <View style={styles.topSpacer} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(e) => setScrollProgress(computeScrollProgress(e))}
          >
            {/* 1. Region Filter Strip (7 Regions) */}
            <Text style={styles.stepLabel}>1. Welaýat / Şäher</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedRegion('ALL');
                }}
                style={[styles.filterChip, selectedRegion === 'ALL' && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, selectedRegion === 'ALL' && styles.filterChipTextActive]}>
                  Ähli sebitler
                </Text>
              </Pressable>
              {ALL_REGIONS.map((reg) => (
                <Pressable
                  key={reg}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedRegion(reg);
                  }}
                  style={[styles.filterChip, selectedRegion === reg && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, selectedRegion === reg && styles.filterChipTextActive]}>
                    {REGION_LABELS_TK[reg]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* 2. 5 Pastel Specialty Category Cards (Web parity) */}
            <Text style={styles.stepLabel}>2. Lukmançylyk ugry</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {SPECIALTY_CATEGORIES.map((cat) => {
                const active = department === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setDepartment(cat.id);
                    }}
                    style={[
                      styles.specCard,
                      { backgroundColor: cat.bg, borderColor: active ? cat.ink : 'transparent' },
                    ]}
                  >
                    <Text style={[styles.specTitle, { color: cat.ink }]}>{cat.label}</Text>
                    <Text style={[styles.specSub, { color: cat.ink }]}>{cat.sub}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* 3. Doctor Directory + Apple Glass Doctor ID Card */}
            <Text style={styles.stepLabel}>3. Lukman saýlaň ({filteredDoctors.length})</Text>
            {loading ? (
              <ActivityIndicator color={Colors.periwinkle} style={{ marginVertical: 12 }} />
            ) : (
              <>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                  {filteredDoctors.map((doc) => {
                    const active = activeDoctor?.id === doc.id;
                    return (
                      <Pressable
                        key={doc.id}
                        onPress={() => handleSelectDoctor(doc)}
                        style={[styles.docChip, active && styles.docChipActive]}
                      >
                        <Text style={[styles.docChipTitle, active && { color: '#FFFFFF' }]}>
                          {doc.specialization ?? 'Terapewt'}
                        </Text>
                        <Text style={[styles.docChipSub, active && { color: 'rgba(255,255,255,0.85)' }]}>
                          {REGION_LABELS_TK[doc.region]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                {activeDoctor && (
                  <MotionSection index={0}>
                  <GlassCard variant="strong" contentStyle={styles.docIdCard}>
                    <View style={styles.docIdTop}>
                      <View style={styles.docAvatar}>
                        <DoctorIcon size={24} color={Colors.periwinkleDeep} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.verifiedRow}>
                          <Text style={[styles.docIdName, { fontSize: scaled(15) }]}>
                            {activeDoctor.specialization ?? `${department} lukmany`}
                          </Text>
                          <ShieldCheckIcon size={15} color={Colors.vitalGreen} />
                        </View>
                        <Text style={styles.docIdMeta}>
                          {REGION_LABELS_TK[activeDoctor.region]} · {activeHospital?.name ?? 'Merkezi hassahana'}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={handleAssignPersonalDoctor}
                      disabled={settingPersonal || isCurrentPersonalDoctor}
                      style={[
                        styles.assignBtn,
                        isCurrentPersonalDoctor && styles.assignBtnDone,
                      ]}
                    >
                      <Text
                        style={[
                          styles.assignBtnText,
                          isCurrentPersonalDoctor && { color: Colors.vitalGreen },
                        ]}
                      >
                        {isCurrentPersonalDoctor
                          ? 'Siziň şahsy lukmanyňyz'
                          : settingPersonal
                            ? 'Ýatda saklanýar...'
                            : 'Şahsy lukmanym et'}
                      </Text>
                    </Pressable>
                  </GlassCard>
                  </MotionSection>
                )}
              </>
            )}

            {/* 4. Patient Selector (Self vs Registered Wards) */}
            {wards.length > 0 && (
              <>
                <Text style={styles.stepLabel}>4. Kim üçin ýazylýarsyňyz?</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync();
                      setPatientProfileId(profile?.id ?? '');
                    }}
                    style={[
                      styles.filterChip,
                      (!patientProfileId || patientProfileId === profile?.id) && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        (!patientProfileId || patientProfileId === profile?.id) && styles.filterChipTextActive,
                      ]}
                    >
                      Özüm ({profile?.firstName ?? 'Raýat'})
                    </Text>
                  </Pressable>
                  {wards.map((w) => {
                    const active = patientProfileId === w.profileId;
                    return (
                      <Pressable
                        key={w.profileId}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setPatientProfileId(w.profileId);
                        }}
                        style={[styles.filterChip, active && styles.filterChipActive]}
                      >
                        <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                          {w.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            )}

            {/* 5. Horizontal Tall Day Cards + 3-Column Time Grid (Screenshot 2: Pick a day & Available Time) */}
            <Text style={styles.stepLabel}>Güni saýlaň</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayCardsRow}>
              {Array.from({ length: 10 }, (_, idx) => {
                const d = new Date(viewYear, viewMonth, today.getDate() + idx);
                const dayNum = d.getDate();
                const weekdayLabel = WEEKDAYS_TK[(d.getDay() + 6) % 7];
                const isSelected = selectedDay === dayNum && d.getMonth() === viewMonth;
                return (
                  <Pressable
                    key={`dcard-${idx}`}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedDay(dayNum);
                    }}
                    style={[styles.dayPillCard, isSelected && styles.dayPillCardActive]}
                  >
                    <Text style={[styles.dayPillNum, isSelected && styles.dayPillTextActive]}>
                      {dayNum}
                    </Text>
                    <Text style={[styles.dayPillWeek, isSelected && styles.dayPillTextActive]}>
                      {weekdayLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.stepLabel}>Elýeterli wagtlar</Text>
            <View style={styles.timeGrid}>
              {[0, 3, 6, 9].map((startIdx) => (
                <View key={`trow-${startIdx}`} style={styles.timeGridRow}>
                  {TIME_SLOTS.slice(startIdx, startIdx + 3).map((slot) => {
                    const active = selectedTime === slot;
                    return (
                      <Pressable
                        key={slot}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelectedTime(slot);
                        }}
                        style={[styles.timePillBtn, active && styles.timePillBtnActive]}
                      >
                        <Text style={[styles.timePillText, active && styles.timePillTextActive]}>
                          {slot}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.infoRow}>
              <View style={[styles.squircle, { backgroundColor: Colors.periwinkle }]}>
                <GpsPinIcon size={22} color="#FFFFFF" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoHeading}>Hassahana we görnüşi</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.slotRow}>
                  {filteredHospitals.slice(0, 6).map((h) => {
                    const active = activeHospital?.id === h.id;
                    return (
                      <Pressable
                        key={h.id}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelectedHospitalId(h.id);
                        }}
                        style={[styles.slotChip, active && styles.slotChipActive]}
                      >
                        <Text style={[styles.slotText, active && styles.slotTextActive]}>{h.name}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <View style={styles.typeRow}>
                  {(
                    [
                      { k: 'IN_PERSON', l: 'Hassahanada' },
                      { k: 'ONLINE', l: 'Onlaýn maslahat' },
                    ] as const
                  ).map((t) => {
                    const active = visitType === t.k;
                    return (
                      <Pressable
                        key={t.k}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setVisitType(t.k);
                        }}
                        style={[styles.typeChip, active && styles.slotChipActive]}
                      >
                        <Text style={[styles.slotText, active && styles.slotTextActive]}>{t.l}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={[styles.squircle, { backgroundColor: Colors.periwinkleDeep }]}>
                <AlertsIcon size={22} color="#FFFFFF" />
              </View>
              <View style={[styles.infoContent, styles.reminderRow]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoHeading}>Ýatlatma bildirişi</Text>
                  <Text style={styles.infoSub}>Kabul edişlikden öň telefona duýduryş</Text>
                </View>
                <Switch
                  value={reminderEnabled}
                  onValueChange={setReminderEnabled}
                  trackColor={{ true: Colors.periwinkle, false: '#CBD5E1' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>

            {/* Optional Notes Input */}
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Gysgaça bellik ýa-da şikaýat (islege görä)..."
              placeholderTextColor={Colors.navySubtle}
              style={styles.notesInput}
            />

            {/* Primary Pill CTA */}
            <ApplePressable
              onPress={handleConfirmBooking}
              disabled={submitting || loading}
              haptic="medium"
              style={styles.confirmBtn}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={[styles.confirmBtnText, { fontSize: scaled(16) }]}>
                  Ýazgyny tassykla
                </Text>
              )}
            </ApplePressable>

            {/* My Scheduled Appointments List */}
            {appointments.length > 0 && (
              <View style={styles.historyBlock}>
                <Text style={styles.stepLabel}>Meniň kabul edişliklerim ({appointments.length})</Text>
                {appointments.slice(0, 6).map((a) => {
                  const st = APPT_STATUS_TK[a.status] ?? APPT_STATUS_TK.SCHEDULED;
                  return (
                    <GlassCard key={a.id} contentStyle={styles.apptCard}>
                      <View style={styles.apptTop}>
                        <Text style={styles.apptTitle}>
                          {a.department} · {a.timeSlot}
                        </Text>
                        <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                          <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
                        </View>
                      </View>
                      <Text style={styles.apptMeta}>
                        {a.appointmentDate.slice(0, 10)} · {a.facility?.name ?? 'Hassahana'} ·{' '}
                        {a.type === 'ONLINE' ? 'Onlaýn' : 'Hassahanada'}
                      </Text>
                    </GlassCard>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Peak-End Confirmed Electronic Talon Modal */}
        <Modal
          visible={Boolean(talon)}
          transparent
          animationType="fade"
          onRequestClose={() => setTalon(null)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard variant="strong" contentStyle={styles.talonCard}>
              <View style={styles.talonIcon}>
                <CheckCircleIcon size={36} color={Colors.vitalGreen} />
              </View>
              <Text style={styles.talonTitle}>Elektron Talon Tassyklanan</Text>
              <Text style={styles.talonSub}>Lukman CRM ulgamyna gönümel iberildi</Text>

              {talon && (
                <View style={styles.talonBody}>
                  <View style={styles.talonRow}>
                    <Text style={styles.talonKey}>Näsag</Text>
                    <Text style={styles.talonVal}>{talon.patientLabel}</Text>
                  </View>
                  <View style={styles.talonRow}>
                    <Text style={styles.talonKey}>Ugur / Lukman</Text>
                    <Text style={styles.talonVal}>{talon.doctorLabel}</Text>
                  </View>
                  <View style={styles.talonRow}>
                    <Text style={styles.talonKey}>Hassahana</Text>
                    <Text style={styles.talonVal}>{talon.hospitalName}</Text>
                  </View>
                  <View style={styles.talonRow}>
                    <Text style={styles.talonKey}>Sene we wagt</Text>
                    <Text style={styles.talonVal}>
                      {talon.dateStr} · {talon.timeSlot}
                    </Text>
                  </View>
                  <View style={styles.talonRow}>
                    <Text style={styles.talonKey}>Görnüşi</Text>
                    <Text style={styles.talonVal}>
                      {talon.visitType === 'ONLINE' ? 'Onlaýn maslahat' : 'Hassahanada'}
                    </Text>
                  </View>
                  <View style={styles.talonRow}>
                    <Text style={styles.talonKey}>Ýatlatma</Text>
                    <Text style={[styles.talonVal, { color: Colors.vitalGreen }]}>
                      {talon.reminderSet ? 'Işjeňleşdirildi' : 'Saklandy'}
                    </Text>
                  </View>
                </View>
              )}

              <ApplePressable
                onPress={() => {
                  setTalon(null);
                  router.back();
                }}
                style={styles.talonDoneBtn}
              >
                <Text style={styles.talonDoneText}>Taýýar</Text>
              </ApplePressable>
            </GlassCard>
          </View>
        </Modal>
      </SafeAreaView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  backBtn: { minWidth: 56, minHeight: 44, justifyContent: 'center' },
  backText: { color: Colors.periwinkleDeep, fontSize: 15, fontWeight: '700' },
  title: { fontWeight: '800', color: Colors.navy, letterSpacing: -0.2 },
  topSpacer: { width: 56 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 40,
    gap: 10,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.navyMuted,
    marginTop: 4,
    letterSpacing: 0.2,
  },
  chipRow: { gap: 8, paddingVertical: 2 },
  filterChip: {
    paddingHorizontal: 13,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  filterChipActive: {
    backgroundColor: Colors.periwinkle,
    borderColor: Colors.periwinkle,
  },
  filterChipText: { fontSize: 12, fontWeight: '700', color: Colors.navy },
  filterChipTextActive: { color: '#FFFFFF' },
  specCard: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    minWidth: 118,
  },
  specTitle: { fontSize: 13, fontWeight: '800' },
  specSub: { fontSize: 11, fontWeight: '600', opacity: 0.85, marginTop: 2 },
  docChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  docChipActive: {
    backgroundColor: Colors.periwinkleDeep,
    borderColor: Colors.periwinkleDeep,
  },
  docChipTitle: { fontSize: 13, fontWeight: '700', color: Colors.navy },
  docChipSub: { fontSize: 11, fontWeight: '600', color: Colors.navyMuted, marginTop: 1 },
  docIdCard: { gap: 10 },
  docIdTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  docAvatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: Colors.periwinkleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  docIdName: { fontWeight: '800', color: Colors.navy },
  docIdMeta: { fontSize: 12, color: Colors.navyMuted, fontWeight: '500' },
  assignBtn: {
    backgroundColor: Colors.periwinkleSoft,
    minHeight: 40,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assignBtnDone: { backgroundColor: Colors.vitalGreenSoft },
  assignBtnText: { color: Colors.periwinkleDeep, fontWeight: '700', fontSize: 13 },
  weekdayPill: {
    flexDirection: 'row',
    backgroundColor: Colors.periwinkle,
    borderRadius: Radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  weekdayText: { flex: 1, textAlign: 'center', color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  calendarCard: {
    backgroundColor: Colors.surfaceInput,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: Colors.calendarBorder,
    padding: 8,
  },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.285%', aspectRatio: 1.2, alignItems: 'center', justifyContent: 'center' },
  dayCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayCircleSelected: { backgroundColor: Colors.periwinkle },
  dayNum: { fontSize: 13, fontWeight: '600', color: Colors.navy, fontVariant: ['tabular-nums'] },
  dayNumPast: { color: 'rgba(71, 85, 105, 0.35)' },
  dayNumSelected: { color: '#FFFFFF', fontWeight: '800' },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: Colors.surfaceInput,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  squircle: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  infoContent: { flex: 1, gap: 8 },
  infoHeading: { fontSize: 14, fontWeight: '700', color: Colors.navy },
  infoSub: { fontSize: 12, color: Colors.navyMuted, fontWeight: '500' },
  slotRow: { gap: 8 },
  slotChip: {
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: Radii.pill,
    backgroundColor: Colors.periwinkleSoft,
    justifyContent: 'center',
  },
  slotChipActive: { backgroundColor: Colors.periwinkle },
  slotText: { fontSize: 12, fontWeight: '700', color: Colors.periwinkleDeep },
  slotTextActive: { color: '#FFFFFF' },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radii.pill,
    backgroundColor: Colors.periwinkleSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  notesInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.2,
    borderColor: Colors.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 14,
    color: Colors.navy,
    fontWeight: '600',
  },
  confirmBtn: {
    backgroundColor: Colors.periwinkle,
    minHeight: 52,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  confirmBtnText: { color: '#FFFFFF', fontWeight: '800', letterSpacing: 0.2 },
  historyBlock: { gap: 8, marginTop: 8 },
  apptCard: { gap: 4 },
  apptTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  apptTitle: { fontSize: 14, fontWeight: '700', color: Colors.navy },
  apptMeta: { fontSize: 12, color: Colors.navyMuted, fontWeight: '500' },
  statusPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radii.pill },
  statusText: { fontSize: 11, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 68, 0.42)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  talonCard: { alignItems: 'center', gap: 10 },
  talonIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.vitalGreenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  talonTitle: { fontSize: 18, fontWeight: '800', color: Colors.navy },
  talonSub: { fontSize: 12, color: Colors.navyMuted, fontWeight: '600' },
  talonBody: {
    width: '100%',
    backgroundColor: Colors.surfaceChip,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    marginVertical: 4,
  },
  talonRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  talonKey: { fontSize: 12, fontWeight: '600', color: Colors.navyMuted },
  talonVal: { fontSize: 13, fontWeight: '700', color: Colors.navy, flexShrink: 1, textAlign: 'right' },
  talonDoneBtn: {
    width: '100%',
    backgroundColor: Colors.periwinkle,
    minHeight: 48,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  talonDoneText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  dayCardsRow: { gap: 10, paddingVertical: 4 },
  dayPillCard: {
    width: 66,
    height: 82,
    borderRadius: 22,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.2,
    borderColor: Colors.calendarBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayPillCardActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  dayPillNum: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.navy,
    fontVariant: ['tabular-nums'],
  },
  dayPillWeek: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.navyMuted,
  },
  dayPillTextActive: { color: '#FFFFFF' },
  timeGrid: { gap: 8 },
  timeGridRow: { flexDirection: 'row', gap: 8 },
  timePillBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(79, 124, 255, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePillBtnActive: { backgroundColor: '#2563EB' },
  timePillText: { fontSize: 13, fontWeight: '700', color: '#93C5FD', fontVariant: ['tabular-nums'] },
  timePillTextActive: { color: '#FFFFFF' },
});
