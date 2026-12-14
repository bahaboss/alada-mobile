import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../../src/theme/themedColors';
import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../../src/theme/AuroraBackground';
import { TabTransitionView } from '../../src/components/TabTransitionView';
import { GlassCard } from '../../src/theme/GlassCard';
import { ApplePressable } from '../../src/components/ApplePressable';
import { NeoSegmentedControl } from '../../src/components/NeoSegmentedControl';
import {
  MotionScrollBar,
  MotionSection,
  computeScrollProgress,
} from '../../src/components/MotionPrimitives';
import { Colors, Radii, Spacing, Typography } from '../../src/theme/tokens';
import {
  BookSourceIcon,
  BrainIcon,
  DoctorIcon,
  GpsPinIcon,
  HeartIcon,
  HerbalLeafIcon,
  PharmacyCrossIcon,
  PhoneCallIcon,
  SearchIcon,
  ShieldCheckIcon,
  SosBellIcon,
  StethoscopeHeartHero,
} from '../../src/components/icons/AladaIcons';
import { useAccessibilityStore } from '../../src/store/useAccessibilityStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import { apiClient, extractApiErrorMessage } from '../../src/services/apiClient';
import { socketService } from '../../src/services/socketService';
import {
  ChatType,
  MEDICAL_DISCLAIMER,
  type ApiResponse,
  type AppointmentItem,
  type ChatMessagePayload,
  type DutyDoctorItem,
  type PharmacyAiResult,
} from '../../src/types/contract';

type HelpSegment = 'pharmacy' | 'duty' | 'personal';

const QUICK_SYMPTOMS = [
  'Baş agyry we gan basyşy',
  'Gyzgyn we üsgülewük',
  'Döş agyry we dem gysmasy',
  'Aşgazan agyrysy',
];

export default function HelpTabScreen() {
  const _isDarkMode = useThemeStore((s) => s.isDark);
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const scaled = useAccessibilityStore((s) => s.scaled);
  const { user, profile, triggerManualSos } = useAuthStore();
  const { palette: theme } = useThemeStore();

  const [segment, setSegment] = useState<HelpSegment>('pharmacy');
  const [scrollProgress, setScrollProgress] = useState(0);

  // --- AI Dermanhana state ---
  const [symptoms, setSymptoms] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<PharmacyAiResult | null>(null);
  const [suggestionText, setSuggestionText] = useState('');
  const [sendingSuggestion, setSendingSuggestion] = useState(false);
  const [sentSuggestions, setSentSuggestions] = useState<
    Array<{ id: string; message: string; aiReplyTk: string; createdAt: string }>
  >([]);

  // --- Duty & Personal Doctor Chat state ---
  const [dutyDoctors, setDutyDoctors] = useState<DutyDoctorItem[]>([]);
  const [selectedDutyId, setSelectedDutyId] = useState<string | null>(null);
  const [personalDoctorId, setPersonalDoctorId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessagePayload[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // --- Appointments state ---
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [catalogHospitals, setCatalogHospitals] = useState<
    Array<{ id: string; name: string; departments: string[] }>
  >([]);
  const [catalogDoctors, setCatalogDoctors] = useState<
    Array<{ id: string; specialization: string | null }>
  >([]);
  const [bookOpen, setBookOpen] = useState(false);
  const [bookTime, setBookTime] = useState('10:30');
  const [bookNotes, setBookNotes] = useState('');
  const [booking, setBooking] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleSendSuggestion = async () => {
    const trimmed = suggestionText.trim();
    if (trimmed.length < 3) {
      Alert.alert('Teklip ýazyň', 'Teklibiňizi ýa-da AI maslahat üçin soragyňyzy gysgaça ýazyň.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSendingSuggestion(true);
    try {
      const res = await apiClient.post<ApiResponse<{ reply: string }>>('/api/assistant/chat', {
        message: trimmed,
        lang: 'tk',
      });
      if (res.data.success) {
        const created = {
          id: `ai-${Date.now()}`,
          message: trimmed,
          aiReplyTk: res.data.data.reply,
          createdAt: new Date().toISOString(),
        };
        setSentSuggestions((prev) => [created, ...prev].slice(0, 10));
        setSuggestionText('');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setSendingSuggestion(false);
    }
  };

  const dialPhone = (phone?: string | null) => {
    if (!phone) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(`tel:${phone.replace(/[^+\d]/g, '')}`);
  };

  // Load duty doctors, contacts & appointments
  const loadDoctorData = useCallback(async () => {
    setLoadError(null);
    try {
      const [dutyRes, contactsRes, apptRes] = await Promise.all([
        apiClient.get<ApiResponse<{ dutyDoctors: DutyDoctorItem[] }>>(
          '/api/consultations/duty-doctors',
        ),
        apiClient.get<ApiResponse<{ personalDoctorId: string | null }>>(
          '/api/consultations/contacts',
        ),
        apiClient.get<
          ApiResponse<{
            appointments: AppointmentItem[];
            catalog: {
              hospitals: Array<{ id: string; name: string; departments: string[] }>;
              doctors: Array<{ id: string; specialization: string | null }>;
            };
          }>
        >('/api/citizen/appointments'),
      ]);

      if (dutyRes.data.success) {
        setDutyDoctors(dutyRes.data.data.dutyDoctors);
        if (!selectedDutyId && dutyRes.data.data.dutyDoctors.length > 0) {
          setSelectedDutyId(dutyRes.data.data.dutyDoctors[0].doctorId);
        }
      }
      if (contactsRes.data.success) {
        setPersonalDoctorId(contactsRes.data.data.personalDoctorId);
      }
      if (apptRes.data.success) {
        setAppointments(apptRes.data.data.appointments);
        setCatalogHospitals(apptRes.data.data.catalog.hospitals);
        setCatalogDoctors(apptRes.data.data.catalog.doctors);
      }
    } catch (err) {
      setLoadError(extractApiErrorMessage(err, 'Lukman sanawyny ýükläp bolmady.'));
    }
  }, [selectedDutyId]);

  const loadMessages = useCallback(async () => {
    if (segment === 'pharmacy') return;
    const chatType = segment === 'duty' ? ChatType.DUTY_DOCTOR : ChatType.PERSONAL_DOCTOR;
    const peerId = segment === 'duty' ? selectedDutyId : personalDoctorId;
    try {
      const qs = new URLSearchParams({ chatType });
      if (peerId) qs.set('peerId', peerId);
      const res = await apiClient.get<ApiResponse<{ messages: ChatMessagePayload[] }>>(
        `/api/consultations/messages?${qs.toString()}`,
      );
      if (res.data.success) {
        setMessages(res.data.data.messages);
      }
    } catch {
      // Keep local messages
    }
  }, [segment, selectedDutyId, personalDoctorId]);

  useEffect(() => {
    void loadDoctorData();
  }, [loadDoctorData]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  // Live Socket.IO chat listener
  useEffect(() => {
    return socketService.subscribeChatMessage((incoming) => {
      const expectedType = segment === 'duty' ? ChatType.DUTY_DOCTOR : ChatType.PERSONAL_DOCTOR;
      if (incoming.chatType !== expectedType) return;
      setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
    });
  }, [segment]);

  const handleAnalyzeSymptoms = async (overrideText?: string) => {
    const query = (overrideText ?? symptoms).trim();
    if (query.length < 2) {
      Alert.alert('Alamatlary ýazyň', 'Mysal üçin: "Baş agyry we gan basyşy"');
      return;
    }
    if (overrideText) setSymptoms(overrideText);
    setAnalyzing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await apiClient.post<ApiResponse<PharmacyAiResult>>('/api/pharmacy-ai/analyze', {
        symptoms: query,
        profileId: profile?.id,
        region: profile?.region,
        gpsLat: profile?.gpsConsent ? profile.gpsLat : null,
        gpsLng: profile?.gpsConsent ? profile.gpsLng : null,
      });
      if (res.data.success) {
        setAiResult(res.data.data);
        if (res.data.data.triage.recommendImmediateSos) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } else {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    } catch (err) {
      Alert.alert('AI Dermanhana', extractApiErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSendChat = async () => {
    const text = chatInput.trim();
    if (!text || sendingMsg) return;
    const chatType = segment === 'duty' ? ChatType.DUTY_DOCTOR : ChatType.PERSONAL_DOCTOR;
    const receiverId = segment === 'duty' ? selectedDutyId : personalDoctorId;
    setSendingMsg(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await apiClient.post<ApiResponse<{ message: ChatMessagePayload }>>(
        '/api/consultations/messages',
        {
          ...(receiverId ? { receiverId } : {}),
          chatType,
          message: text,
        },
      );
      if (res.data.success) {
        setChatInput('');
        const sent = res.data.data.message;
        setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
      }
    } catch (err) {
      Alert.alert('Habar iberilmedi', extractApiErrorMessage(err));
    } finally {
      setSendingMsg(false);
    }
  };

  const handleQuickBook = async () => {
    const docId = personalDoctorId ?? catalogDoctors[0]?.id;
    const hospital = catalogHospitals[0];
    if (!docId || !hospital) {
      Alert.alert('Maglumat ýok', 'Lukman ýa-da keselhana sanawy heniz ýüklenmedi.');
      return;
    }
    setBooking(true);
    try {
      const tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
      const res = await apiClient.post<ApiResponse<{ appointment: AppointmentItem }>>(
        '/api/citizen/appointments',
        {
          patientProfileId: profile?.id,
          doctorId: docId,
          facilityId: hospital.id,
          department: hospital.departments[0] ?? 'Terapiýa',
          appointmentDate: tomorrow,
          timeSlot: bookTime.trim() || '10:30',
          type: 'ONLINE',
          notes: bookNotes.trim() || 'ALADA Mobile onlaýn kabul edişlik',
        },
      );
      if (res.data.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setBookOpen(false);
        setBookNotes('');
        await loadDoctorData();
        Alert.alert('Ýazyldy!', 'Lukman kabul edişligine üstünlikli ýazyldyňyz.');
      }
    } catch (err) {
      Alert.alert('Ýalňyşlyk', extractApiErrorMessage(err));
    } finally {
      setBooking(false);
    }
  };

  return (
    <AuroraBackground>
      <TabTransitionView>
      <SafeAreaView style={styles.safe}>
        <MotionScrollBar progress={scrollProgress} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => setScrollProgress(computeScrollProgress(e))}
        >
          {/* Top Header with Large 52x52 ALADA Logo */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
            <Image
              source={require('../../assets/images/alada-logo.png')}
              style={{ width: 52, height: 52 }}
              resizeMode="contain"
            />
            <Text style={[Typography.screenTitle, { fontSize: scaled(21), color: theme.textPrimary }]}>
              Kömek we Ýazgy
            </Text>
            <View style={{ width: 52 }} />
          </View>

          {/* Medical Booking Concept Search Pill + Discovery Header (3925266.jpg Screen 2) */}
          <View style={styles.searchPill}>
            <SearchIcon size={18} color="#FFFFFF" />
            <TextInput
              value={symptoms}
              onChangeText={setSymptoms}
              onSubmitEditing={() => {
                setSegment('pharmacy');
                void handleAnalyzeSymptoms();
              }}
              returnKeyType="search"
              placeholder="Lukman, derman ýa-da alamat gözle..."
              placeholderTextColor="rgba(255,255,255,0.82)"
              style={styles.searchPillInput}
            />
          </View>

          <Text style={[styles.discoverHeading, { fontSize: scaled(18), color: theme.textPrimary }]}>
            Näme gözleýärsiňiz?
          </Text>

          {/* Horizontal 3-Tone Rounded Squircle Specialty Tiles */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tileRow}
          >
            <ApplePressable
              onPress={() => {
                setSegment('pharmacy');
                void handleAnalyzeSymptoms('Ýürek çalt urýar we gan basyşy');
              }}
              style={styles.tileWrap}
            >
              <View style={[styles.tileBox, { backgroundColor: Colors.cyanTile }]}>
                <HeartIcon size={30} color="#FFFFFF" />
              </View>
              <Text style={[styles.tileLabel, { color: theme.textPrimary }]}>Ýürek-damar</Text>
            </ApplePressable>

            <ApplePressable
              onPress={() => {
                setSegment('pharmacy');
                void handleAnalyzeSymptoms('Baş agyry we uky bozulmasy');
              }}
              style={styles.tileWrap}
            >
              <View style={[styles.tileBox, { backgroundColor: Colors.periwinkle }]}>
                <BrainIcon size={30} color="#FFFFFF" />
              </View>
              <Text style={[styles.tileLabel, { color: theme.textPrimary }]}>Nerw / Baş</Text>
            </ApplePressable>

            <ApplePressable
              onPress={() => router.push('/regions-network' as Href)}
              style={styles.tileWrap}
            >
              <View style={[styles.tileBox, { backgroundColor: Colors.periwinkleDeep }]}>
                <PharmacyCrossIcon size={28} color="#FFFFFF" />
              </View>
              <Text style={[styles.tileLabel, { color: theme.textPrimary }]}>24/7 Ulgam</Text>
            </ApplePressable>

            <ApplePressable
              onPress={() => {
                setSegment('pharmacy');
                void handleAnalyzeSymptoms('Gyzgyn, üsgülewük üçin dermanlyk otlar');
              }}
              style={styles.tileWrap}
            >
              <View style={[styles.tileBox, { backgroundColor: Colors.vitalGreen }]}>
                <HerbalLeafIcon size={28} color="#FFFFFF" />
              </View>
              <Text style={[styles.tileLabel, { color: theme.textPrimary }]}>Dermanlyk ot</Text>
            </ApplePressable>
          </ScrollView>

          {/* Pastel-Cyan Medical Hero Card + Book Appointment Pill CTA */}
          <View style={styles.heroCard}>
            <StethoscopeHeartHero width={170} height={92} />
            <Text style={[styles.heroCaption, { fontSize: scaled(13) }]}>
              Şahsy ýa-da nobatçy lukmanyň kabul edişligine kalendar arkaly ýazylyň
            </Text>
            <ApplePressable
              onPress={() => router.push('/book-appointment' as Href)}
              haptic="medium"
              style={styles.heroCtaPill}
            >
              <Text style={[styles.heroCtaText, { fontSize: scaled(15) }]}>
                Kabul edişlige ýazyl
              </Text>
            </ApplePressable>
          </View>

          {/* 3-Way Dynamic Spring-Sliding Segmented Control */}
          <NeoSegmentedControl
            value={segment}
            onChange={setSegment}
            options={[
              { key: 'pharmacy', label: 'AI Dermanhana' },
              { key: 'duty', label: 'Nobatçy lukman' },
              { key: 'personal', label: 'Şahsy lukman' },
            ]}
          />

          {loadError && segment !== 'pharmacy' ? (
            <GlassCard variant="danger" contentStyle={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{loadError}</Text>
              <Pressable
                onPress={() => void loadDoctorData()}
                accessibilityRole="button"
                accessibilityLabel="Lukman sanawyny gaýtadan ýükle"
                style={styles.retryBtn}
              >
                <Text style={styles.retryBtnText}>Gaýtadan synanyş</Text>
              </Pressable>
            </GlassCard>
          ) : null}

          {segment === 'pharmacy' && (
            <MotionSection key="tab-pharmacy" index={0} style={styles.gap12}>
              {/* Mandatory Turkmen Medical Prototype Disclaimer */}
              <GlassCard variant="danger" contentStyle={styles.disclaimerRow}>
                <ShieldCheckIcon size={18} color={Colors.sosRed} />
                <Text style={[styles.disclaimerText, { fontSize: scaled(12) }]}>
                  {MEDICAL_DISCLAIMER}
                </Text>
              </GlassCard>

              {/* Guided Symptom Input Card */}
              <GlassCard variant="default" contentStyle={styles.gap10}>
                <View style={styles.cardHeaderRow}>
                  <PharmacyCrossIcon size={22} active />
                  <Text style={[styles.cardTitle, { fontSize: scaled(16), color: theme.textPrimary }]}>
                    Alamatlary barla (Ilkinji kömek)
                  </Text>
                </View>

                <TextInput
                  value={symptoms}
                  onChangeText={setSymptoms}
                  placeholder="Alamatlaryňyzy ýazyň (meselem: baş agyry, gyzgyn)..."
                  placeholderTextColor={theme.textSubtle}
                  multiline
                  style={[
                    styles.symptomInput,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                />

                <View style={styles.chipWrap}>
                  {QUICK_SYMPTOMS.map((s) => (
                    <Pressable
                      key={s}
                      onPress={() => void handleAnalyzeSymptoms(s)}
                      style={styles.symptomChip}
                    >
                      <Text style={styles.symptomChipText}>{s}</Text>
                    </Pressable>
                  ))}
                </View>

                <Pressable
                  onPress={() => void handleAnalyzeSymptoms()}
                  disabled={analyzing}
                  style={styles.primaryBtn}
                >
                  {analyzing ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Maslahat we ýakyn 24/7 dermanhana tap</Text>
                  )}
                </Pressable>
              </GlassCard>

              {/* AI First-Aid & Nearest 24/7 Facilities Output */}
              {aiResult && (
                <View style={styles.gap12}>
                  <GlassCard
                    variant={aiResult.triage.recommendImmediateSos ? 'danger' : 'strong'}
                    contentStyle={styles.gap8}
                  >
                    <Text style={[styles.triageTitle, { fontSize: scaled(15) }]}>
                      {aiResult.triage.categoryTk}
                    </Text>

                    {aiResult.triage.recommendImmediateSos && (
                      <Pressable
                        onPress={() => void triggerManualSos(symptoms)}
                        style={styles.emergencyCta}
                      >
                        <SosBellIcon size={18} color="#FFFFFF" />
                        <Text style={styles.emergencyCtaText}>Gyssagly SOS çagyr!</Text>
                      </Pressable>
                    )}

                    {aiResult.triage.patientSafetyAlertsTk.map((alert, idx) => (
                      <Text key={idx} style={styles.safetyAlert}>
                        • {alert}
                      </Text>
                    ))}

                    <Text style={styles.subHeading}>Ilkinji kömek ädimleri:</Text>
                    {aiResult.triage.firstAidSteps.map((step, idx) => (
                      <Text key={idx} style={styles.bulletText}>
                        {idx + 1}. {step}
                      </Text>
                    ))}

                    <Text style={styles.subHeading}>Reseptsiz (OTC) gözükdirme:</Text>
                    {aiResult.triage.otcGuidance.map((otc, idx) => (
                      <Text key={idx} style={styles.bulletText}>
                        • {otc}
                      </Text>
                    ))}
                  </GlassCard>

                  {/* Grounded Turkmen Herbal Medicine Book AI Guidance */}
                  {aiResult.herbalGuidance && (
                    <GlassCard variant="default" contentStyle={styles.gap8}>
                      <View style={styles.cardHeaderRow}>
                        <HerbalLeafIcon size={20} color={Colors.vitalGreen} />
                        <Text style={[styles.cardTitle, { fontSize: scaled(15) }]}>
                          Dermanlyk Ösümlikler (Kitap AI)
                        </Text>
                      </View>
                      <Text style={styles.bulletText}>{aiResult.herbalGuidance.summaryTk}</Text>
                      {aiResult.herbalGuidance.recommendations.map((herb) => (
                        <View key={herb.id} style={styles.herbItem}>
                          <Text style={styles.facilityName}>
                            {herb.plantNameTk}
                            {herb.plantNameLatin ? ` (${herb.plantNameLatin})` : ''}
                          </Text>
                          <View style={styles.sourceRow}>
                            <BookSourceIcon size={14} color={Colors.medicalBlue} />
                            <Text style={styles.sourceText}>
                              {herb.sourceBook}
                              {herb.pageRef ? `, ${herb.pageRef}` : herb.volume ? `, ${herb.volume}` : ''}
                            </Text>
                          </View>
                          <Text style={styles.bulletText}>{herb.content}</Text>
                          {herb.contraindications ? (
                            <Text style={styles.safetyAlert}>
                              Seresaplyk: {herb.contraindications}
                            </Text>
                          ) : null}
                        </View>
                      ))}
                    </GlassCard>
                  )}

                  {/* Top 3 Nearest 24/7 Pharmacies */}
                  <Text style={[styles.sectionTitle, { fontSize: scaled(15) }]}>
                    Ýakyn 24/7 Dermanhanalar
                  </Text>
                  {aiResult.nearestPharmacies24x7.map((ph) => (
                    <GlassCard key={ph.id} variant="default" contentStyle={styles.facilityRow}>
                      <GpsPinIcon size={20} color={Colors.vitalGreen} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.facilityName}>{ph.name}</Text>
                        <Text style={styles.facilitySub}>
                          {ph.distanceKm.toFixed(1)} km • {ph.address}
                        </Text>
                      </View>
                      {ph.phone && (
                        <Pressable onPress={() => dialPhone(ph.phone)} style={styles.callCircle}>
                          <PhoneCallIcon size={18} color={Colors.medicalBlue} />
                        </Pressable>
                      )}
                    </GlassCard>
                  ))}

                  {/* Top 3 Nearest Hospitals */}
                  <Text style={[styles.sectionTitle, { fontSize: scaled(15) }]}>
                    Ýakyn Keselhanlar
                  </Text>
                  {aiResult.nearestHospitals.map((h) => (
                    <GlassCard key={h.id} variant="default" contentStyle={styles.facilityRow}>
                      <GpsPinIcon size={20} color={Colors.skyBlue} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.facilityName}>{h.name}</Text>
                        <Text style={styles.facilitySub}>
                          {h.distanceKm.toFixed(1)} km • {h.address}
                        </Text>
                      </View>
                      {h.phone && (
                        <Pressable onPress={() => dialPhone(h.phone)} style={styles.callCircle}>
                          <PhoneCallIcon size={18} color={Colors.medicalBlue} />
                        </Pressable>
                      )}
                    </GlassCard>
                  ))}
                </View>
              )}

              {/* Citizen Proposal & Direct AI Suggestion Card */}
              <GlassCard variant="default" contentStyle={styles.gap10}>
                <View style={styles.cardHeaderRow}>
                  <BrainIcon size={22} color={theme.accent} />
                  <Text
                    style={[styles.cardTitle, { fontSize: scaled(15), color: theme.textPrimary }]}
                  >
                    AI maslahatça teklip ugratmak
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 18 }}>
                  Täze ösümlik, saglyk maslahaty ýa-da ulgamy kämilleşdirmek boýunça teklibiňizi göni
                  serwere we Gemini AI maslahatçysyna ugradyň.
                </Text>
                <TextInput
                  value={suggestionText}
                  onChangeText={setSuggestionText}
                  placeholder="Teklibiňizi ýa-da goşmaça soragyňyzy ýazyň..."
                  placeholderTextColor={theme.textSubtle}
                  multiline
                  style={[
                    styles.symptomInput,
                    {
                      minHeight: 68,
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  onPress={() => void handleSendSuggestion()}
                  disabled={sendingSuggestion}
                  style={styles.primaryBtn}
                >
                  {sendingSuggestion ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Teklibi ugrat</Text>
                  )}
                </Pressable>

                {sentSuggestions.length > 0 && (
                  <View style={styles.gap8}>
                    {sentSuggestions.slice(0, 3).map((item) => (
                      <View
                        key={item.id}
                        style={{
                          padding: 12,
                          borderRadius: Radii.md,
                          backgroundColor: theme.inputBg,
                          borderWidth: 1,
                          borderColor: theme.inputBorder,
                          gap: 6,
                        }}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>
                          Siz: {item.message}
                        </Text>
                        <Text style={{ fontSize: 12.5, color: theme.textMuted, lineHeight: 18 }}>
                          ALADA AI: {item.aiReplyTk}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </GlassCard>
            </MotionSection>
          )}

          {segment === 'duty' && (
            <MotionSection key="tab-duty" index={0} style={styles.gap12}>
              {/* Active On-Duty Doctors Horizontal Strip */}
              <Text style={[styles.sectionTitle, { fontSize: scaled(15) }]}>
                Häzirki nobatçy lukmanlar ({dutyDoctors.length})
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {dutyDoctors.map((doc) => {
                  const selected = doc.doctorId === selectedDutyId;
                  return (
                    <Pressable
                      key={doc.doctorId}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setSelectedDutyId(doc.doctorId);
                      }}
                      style={[styles.docChip, selected && styles.docChipActive]}
                    >
                      <DoctorIcon size={16} color={selected ? '#FFFFFF' : Colors.medicalBlue} />
                      <View>
                        <Text style={[styles.docChipTitle, selected && { color: '#FFFFFF' }]}>
                          {doc.specialization}
                        </Text>
                        <Text
                          style={[
                            styles.docChipSub,
                            selected && { color: 'rgba(255,255,255,0.85)' },
                          ]}
                        >
                          {doc.regionLabelTk}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Live Socket.IO iOS-Bubble Chat */}
              <GlassCard variant="default" contentStyle={styles.chatBox}>
                <Text style={styles.chatHeader}>Nobatçy lukman bilen onlaýn çat</Text>
                {messages.length === 0 ? (
                  <Text style={styles.chatEmpty}>
                    Ilkinji habaryňyzy ýazyň. Anonim lukmançylyk kartasy awtomatiki lukmana
                    görkeziler.
                  </Text>
                ) : (
                  <View style={styles.bubblesWrap}>
                    {messages.slice(-15).map((m) => {
                      const mine = m.senderId === user?.id;
                      return (
                        <View
                          key={m.id}
                          style={[styles.bubble, mine ? styles.bubbleMine : styles.bubblePeer]}
                        >
                          <Text style={[styles.bubbleText, mine && { color: '#FFFFFF' }]}>
                            {m.message}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                <View style={styles.chatInputRow}>
                  <TextInput
                    value={chatInput}
                    onChangeText={setChatInput}
                    placeholder="Habar ýazyň..."
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.chatInput}
                  />
                  <Pressable
                    onPress={handleSendChat}
                    disabled={sendingMsg}
                    style={styles.sendBtn}
                  >
                    <Text style={styles.sendBtnText}>Iber</Text>
                  </Pressable>
                </View>
              </GlassCard>
            </MotionSection>
          )}

          {segment === 'personal' && (
            <MotionSection key="tab-personal" index={0} style={styles.gap12}>
              {/* Apple Glass Şahsy Lukman ID Card */}
              <GlassCard variant="strong" contentStyle={styles.gap10}>
                <View style={styles.cardHeaderRow}>
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 15,
                      backgroundColor: Colors.periwinkleSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <DoctorIcon size={24} color={Colors.periwinkleDeep} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.cardTitle, { fontSize: scaled(15) }]}>
                        {profile?.personalDoctor?.specialization ??
                          catalogDoctors.find((d) => d.id === personalDoctorId)?.specialization ??
                          'Şahsy lukman'}
                      </Text>
                      <ShieldCheckIcon size={15} color={Colors.vitalGreen} />
                    </View>
                    <Text style={styles.facilitySub}>
                      {profile?.personalDoctor?.phone ??
                        'Kalendar arkaly kabul edişlige ýazylyň ýa-da göni ýazyň'}
                    </Text>
                  </View>
                </View>

                <ApplePressable
                  onPress={() => router.push('/book-appointment' as Href)}
                  haptic="medium"
                  style={styles.heroCtaPill}
                >
                  <Text style={[styles.heroCtaText, { fontSize: scaled(14) }]}>
                    Kabul edişlige ýazyl (Kalendar)
                  </Text>
                </ApplePressable>
              </GlassCard>

              {/* My Scheduled Appointments */}
              <View style={styles.apptHeader}>
                <Text style={[styles.sectionTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                  Meniň kabul edişliklerim ({appointments.length})
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync();
                    router.push('/book-appointment' as Href);
                  }}
                  style={styles.bookBtn}
                >
                  <Text style={styles.bookBtnText}>+ Täze ýazgy</Text>
                </Pressable>
              </View>

              {appointments.length === 0 ? (
                <GlassCard variant="subtle" contentStyle={styles.apptCard}>
                  <Text style={styles.facilitySub}>
                    Entek kabul edişlik ýazgyňyz ýok. Ýokardaky düwme arkaly sebit we lukman saýlap
                    ýazylyň.
                  </Text>
                </GlassCard>
              ) : (
                appointments.map((a) => {
                  const statusLabel =
                    a.status === 'CONFIRMED'
                      ? 'Tassyklanan'
                      : a.status === 'COMPLETED'
                        ? 'Tamamlanan'
                        : a.status === 'CANCELLED'
                          ? 'Ýatyrylan'
                          : 'Geljekki';
                  const statusBg =
                    a.status === 'CONFIRMED'
                      ? theme.vitalGreenSoft
                      : a.status === 'CANCELLED'
                        ? theme.sosRedSoft
                        : theme.accentSoft;
                  const statusColor =
                    a.status === 'CONFIRMED'
                      ? theme.vitalGreen
                      : a.status === 'CANCELLED'
                        ? theme.sosRed
                        : theme.accent;
                  return (
                    <GlassCard key={a.id} variant="strong" radius={22} contentStyle={{ gap: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 16,
                            backgroundColor: theme.accentSoft,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <DoctorIcon size={24} color={theme.accent} />
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[styles.facilityName, { color: theme.textPrimary, fontSize: scaled(15) }]}>
                            {a.department}
                          </Text>
                          <Text style={[styles.facilitySub, { color: theme.textMuted }]} numberOfLines={1}>
                            {a.facility?.name ?? 'Hassahana'}
                          </Text>
                        </View>
                        <View style={{ backgroundColor: statusBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 }}>
                          <Text style={{ fontSize: 11, fontWeight: '800', color: statusColor }}>
                            {statusLabel}
                          </Text>
                        </View>
                      </View>

                      <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textMuted }}>
                        {a.appointmentDate.slice(0, 10)} · {a.timeSlot} ·{' '}
                        {a.type === 'ONLINE' ? 'Onlaýn wideo' : 'Hassahanada'}
                      </Text>

                      {/* 2 Equal Side-by-Side Pill Buttons (matching Screenshot 1: Reschedule | Cancel) */}
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <ApplePressable
                          onPress={() => router.push('/book-appointment' as Href)}
                          containerStyle={{ flex: 1 }}
                          style={{
                            backgroundColor: theme.accent,
                            minHeight: 42,
                            borderRadius: 99,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                            Wagty üýtget
                          </Text>
                        </ApplePressable>
                        <ApplePressable
                          onPress={() => {
                            Haptics.selectionAsync();
                            setChatInput(`${a.department} (${a.appointmentDate.slice(0, 10)} ${a.timeSlot}) barada: `);
                          }}
                          containerStyle={{ flex: 1 }}
                          style={{
                            backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(11,31,68,0.06)',
                            minHeight: 42,
                            borderRadius: 99,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={{ color: theme.sosRed, fontWeight: '700', fontSize: 13 }}>
                            Sorag ýaz
                          </Text>
                        </ApplePressable>
                      </View>
                    </GlassCard>
                  );
                })
              )}

              {/* Personal Doctor Direct Chat */}
              <GlassCard variant="default" contentStyle={styles.chatBox}>
                <View style={styles.cardHeaderRow}>
                  <DoctorIcon size={20} color={Colors.medicalBlue} />
                  <Text style={[styles.cardTitle, { fontSize: scaled(15), color: theme.textPrimary }]}>
                    Şahsy lukman bilen çat
                  </Text>
                </View>

                {messages.length === 0 ? (
                  <Text style={styles.chatEmpty}>
                    Şahsy lukmanyňyza soragyňyzy gönümel ýazyň.
                  </Text>
                ) : (
                  <View style={styles.bubblesWrap}>
                    {messages.slice(-12).map((m) => {
                      const mine = m.senderId === user?.id;
                      return (
                        <View
                          key={m.id}
                          style={[styles.bubble, mine ? styles.bubbleMine : styles.bubblePeer]}
                        >
                          <Text style={[styles.bubbleText, mine && { color: '#FFFFFF' }]}>
                            {m.message}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                <View style={styles.chatInputRow}>
                  <TextInput
                    value={chatInput}
                    onChangeText={setChatInput}
                    placeholder="Şahsy lukmana ýazyň..."
                    placeholderTextColor={Colors.navySubtle}
                    style={styles.chatInput}
                  />
                  <Pressable
                    onPress={handleSendChat}
                    disabled={sendingMsg}
                    style={styles.sendBtn}
                  >
                    <Text style={styles.sendBtnText}>Iber</Text>
                  </Pressable>
                </View>
              </GlassCard>
            </MotionSection>
          )}
        </ScrollView>
        </KeyboardAvoidingView>

        {/* Quick Appointment Booking Modal */}
        <Modal
          visible={bookOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setBookOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard variant="strong" contentStyle={styles.gap10}>
              <Text style={styles.cardTitle}>Kabul edişlige çalt ýazylmak</Text>
              <Text style={styles.facilitySub}>
                Ertirki gün üçin onlaýn kabul edişlik wagtyny görkeziň:
              </Text>
              <TextInput
                value={bookTime}
                onChangeText={setBookTime}
                placeholder="10:30"
                style={styles.chatInput}
              />
              <TextInput
                value={bookNotes}
                onChangeText={setBookNotes}
                placeholder="Gysgaça bellik (islege görä)"
                style={styles.chatInput}
              />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                <Pressable
                  onPress={() => setBookOpen(false)}
                  style={[styles.primaryBtn, { flex: 1, backgroundColor: Colors.skyBlueSoft }]}
                >
                  <Text style={{ color: Colors.medicalBlue, fontWeight: '700' }}>Ýatyr</Text>
                </Pressable>
                <Pressable
                  onPress={handleQuickBook}
                  disabled={booking}
                  style={[styles.primaryBtn, { flex: 1 }]}
                >
                  <Text style={styles.primaryBtnText}>{booking ? '...' : 'Tassykla'}</Text>
                </Pressable>
              </View>
            </GlassCard>
          </View>
        </Modal>
      </SafeAreaView>
      </TabTransitionView>
    </AuroraBackground>
  );
}

const createStyles = (Colors: ThemedColors) =>
  StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    paddingBottom: 120,
    gap: 12,
  },
  titleCenter: { textAlign: 'center' },
  segmentBar: {
    flexDirection: 'row',
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.5,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.pill,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: Colors.skyBlue },
  segmentText: { fontSize: 12, fontWeight: '700', color: Colors.navyMuted },
  segmentTextActive: { color: '#FFFFFF' },
  gap12: { gap: 12 },
  gap10: { gap: 10 },
  gap8: { gap: 8 },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 12,
  },
  disclaimerText: { flex: 1, color: Colors.navy, fontWeight: '600', lineHeight: 17 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontWeight: '800', color: Colors.navy },
  symptomInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.md,
    padding: 12,
    minHeight: 68,
    textAlignVertical: 'top',
    fontSize: 14,
    color: Colors.navy,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  symptomChip: {
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  symptomChipText: { fontSize: 12, fontWeight: '700', color: Colors.medicalBlue },
  primaryBtn: {
    backgroundColor: Colors.skyBlue,
    borderRadius: Radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  triageTitle: { fontWeight: '800', color: Colors.navy },
  emergencyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.sosRed,
    borderRadius: Radii.pill,
    paddingVertical: 12,
    marginVertical: 4,
  },
  emergencyCtaText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  safetyAlert: { fontSize: 12, fontWeight: '700', color: Colors.sosRed, lineHeight: 17 },
  subHeading: { fontSize: 13, fontWeight: '800', color: Colors.navy, marginTop: 4 },
  bulletText: { fontSize: 13, color: Colors.navyMuted, lineHeight: 19 },
  sectionTitle: { fontWeight: '800', color: Colors.navy },
  facilityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  facilityName: { fontSize: 14, fontWeight: '800', color: Colors.navy },
  facilitySub: { fontSize: 12, color: Colors.navyMuted, marginTop: 2 },
  callCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.skyBlueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.glassFillStrong,
    borderWidth: 1.2,
    borderColor: Colors.glassBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  docChipActive: { backgroundColor: Colors.skyBlue, borderColor: Colors.skyBlue },
  docChipTitle: { fontSize: 13, fontWeight: '800', color: Colors.navy },
  docChipSub: { fontSize: 11, color: Colors.navyMuted },
  chatBox: { gap: 10 },
  chatHeader: { fontSize: 15, fontWeight: '800', color: Colors.navy },
  chatEmpty: { fontSize: 13, color: Colors.navyMuted, lineHeight: 19 },
  bubblesWrap: { gap: 8 },
  bubble: { maxWidth: '82%', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: Colors.skyBlue },
  bubblePeer: { alignSelf: 'flex-start', backgroundColor: Colors.surfaceInput },
  bubbleText: { fontSize: 14, color: Colors.navy, fontWeight: '500' },
  chatInputRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chatInput: {
    flex: 1,
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.2,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.navy,
  },
  sendBtn: {
    backgroundColor: Colors.medicalBlue,
    borderRadius: Radii.pill,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  sendBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  apptHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bookBtn: {
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  bookBtnText: { color: Colors.medicalBlue, fontWeight: '800', fontSize: 13 },
  errorBanner: { gap: 10 },
  errorBannerText: { color: Colors.sosRed, fontSize: 13, fontWeight: '700' },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.sosRed,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  herbItem: {
    backgroundColor: Colors.surfaceInput,
    borderRadius: Radii.sm,
    padding: 10,
    gap: 4,
    marginTop: 4,
  },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sourceText: { fontSize: 12, fontWeight: '700', color: Colors.medicalBlue },
  apptCard: { paddingVertical: 12 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 68, 0.38)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.periwinkle,
    borderRadius: Radii.pill,
    paddingHorizontal: 16,
    height: 48,
  },
  searchPillInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  discoverHeading: {
    fontWeight: '800',
    color: Colors.navy,
    letterSpacing: -0.2,
    marginTop: 4,
  },
  tileRow: {
    gap: 12,
    paddingVertical: 2,
  },
  tileWrap: {
    alignItems: 'center',
    gap: 6,
    width: 82,
  },
  tileBox: {
    width: 76,
    height: 76,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.navy,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: Colors.cyanPastelCard,
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  heroCaption: {
    color: Colors.navy,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  heroCtaPill: {
    backgroundColor: Colors.periwinkle,
    borderRadius: Radii.pill,
    paddingHorizontal: 28,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCtaText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
