import React, { useMemo, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getThemedColors, type ThemedColors } from '../src/theme/themedColors';
import { useNeoTheme } from '../src/store/useThemeStore';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuroraBackground } from '../src/theme/AuroraBackground';
import { GlassCard } from '../src/theme/GlassCard';
import { Colors, Radii, Spacing } from '../src/theme/tokens';
import {
  PhoneCallIcon,
  ShieldCheckIcon,
  SosBellIcon,
  WardsIcon,
} from '../src/components/icons/AladaIcons';
import { useAccessibilityStore } from '../src/store/useAccessibilityStore';
import { apiClient } from '../src/services/apiClient';
import { safeStorage } from '../src/services/safeStorage';
import type {
  ApiResponse,
  EmergencyFamilyContact,
  SiteConfigResponseData,
  SiteNewsPostItem,
} from '../src/types/contract';

const STORAGE_KEY_CONTACTS = '@alada/family_emergency_contacts';

const DEFAULT_FAMILY_CONTACTS: EmergencyFamilyContact[] = [
  { id: 'fam-1', name: 'Ejesi (Maşgala)', relation: 'Hossar', phone: '+99361123456' },
];

export default function EmergencyContactsScreen() {
  const _isDarkMode = useNeoTheme().isDark;
  const styles = useMemo(() => createStyles(getThemedColors(_isDarkMode)), [_isDarkMode]);
  const scaled = useAccessibilityStore((s) => s.scaled);

  const [hotline, setHotline] = useState('112');
  const [operatorPhone, setOperatorPhone] = useState('+993 12 03-03-03');
  const [news, setNews] = useState<SiteNewsPostItem[]>([]);
  const [contacts, setContacts] = useState<EmergencyFamilyContact[]>([]);
  const [loading, setLoading] = useState(true);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState('');
  const [newPhone, setNewPhone] = useState('+993');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const savedRaw = await safeStorage.getItem(STORAGE_KEY_CONTACTS);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as EmergencyFamilyContact[];
        if (Array.isArray(parsed)) setContacts(parsed);
      } else {
        setContacts(DEFAULT_FAMILY_CONTACTS);
      }
    } catch {
      setContacts(DEFAULT_FAMILY_CONTACTS);
    }

    try {
      const res = await apiClient.get<ApiResponse<SiteConfigResponseData>>('/api/public/site-config');
      if (res.data.success) {
        const s = res.data.data.settings;
        if (s.emergencyHotline) setHotline(s.emergencyHotline);
        if (s.contactPhone) setOperatorPhone(s.contactPhone);
        setNews(res.data.data.news ?? []);
      }
    } catch {
      // Offline fallback keeps default 112 & operator numbers
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const persistContacts = async (next: EmergencyFamilyContact[]) => {
    setContacts(next);
    try {
      await safeStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleAddContact = async () => {
    if (!newName.trim() || newPhone.trim().length < 5) {
      Alert.alert('Maglumat ýetmeýär', 'Adyny we telefon belgisini giriziň.');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const created: EmergencyFamilyContact = {
      id: `fam-${Date.now()}`,
      name: newName.trim(),
      relation: newRelation.trim() || 'Maşgala agzasy',
      phone: newPhone.trim(),
    };
    await persistContacts([created, ...contacts]);
    setNewName('');
    setNewRelation('');
    setNewPhone('+993');
    setAddModalOpen(false);
  };

  const handleDeleteContact = (id: string) => {
    Alert.alert('Kontakty pozmak', 'Bu maşgala kontaktyny sanawdan aýyrmak isleýärsiňizmi?', [
      { text: 'Ýok', style: 'cancel' },
      {
        text: 'Poz',
        style: 'destructive',
        onPress: () => {
          void persistContacts(contacts.filter((c) => c.id !== id));
        },
      },
    ]);
  };

  const dial = (phone: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const cleaned = phone.split('/')[0].replace(/[^\d+]/g, '');
    Linking.openURL(`tel:${cleaned}`);
  };

  return (
    <AuroraBackground>
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>Yza</Text>
          </Pressable>
          <Text style={[styles.title, { fontSize: scaled(19) }]}>Gyssagly Habarlar</Text>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={loadAll} tintColor={Colors.sosRed} />
          }
        >
          {/* 112 / 03 Hotline Hero Card */}
          <Pressable onPress={() => dial(hotline)} style={styles.hotlineCard}>
            <View style={styles.hotlineLeft}>
              <View style={styles.hotlineIcon}>
                <SosBellIcon size={24} color={Colors.sosRed} />
              </View>
              <View>
                <Text style={[styles.hotlineNum, { fontSize: scaled(22) }]}>{hotline}</Text>
                <Text style={[styles.hotlineLabel, { fontSize: scaled(13) }]}>
                  Gyzgyn çyzyk (Tiz kömek)
                </Text>
              </View>
            </View>
            <View style={styles.hotlineCallCircle}>
              <PhoneCallIcon size={20} color={Colors.sosRed} />
            </View>
          </Pressable>

          {/* 24/7 ALADA Operator Card */}
          <GlassCard variant="strong" contentStyle={styles.operatorRow}>
            <View style={styles.operatorLeft}>
              <View style={styles.operatorIcon}>
                <ShieldCheckIcon size={22} color={Colors.medicalBlue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.operatorTitle, { fontSize: scaled(16) }]}>
                  ALADA Operator (24/7)
                </Text>
                <Text style={[styles.subtext, { fontSize: scaled(13) }]}>{operatorPhone}</Text>
              </View>
            </View>
            <Pressable onPress={() => dial(operatorPhone)} style={styles.callBtnBlue}>
              <PhoneCallIcon size={18} color="#FFFFFF" />
            </Pressable>
          </GlassCard>

          {/* Family Contacts */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>Maşgala agzalarym</Text>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setAddModalOpen(true);
              }}
              style={styles.addChip}
            >
              <Text style={styles.addChipText}>+ Kontakt goş</Text>
            </Pressable>
          </View>

          {contacts.map((c) => (
            <GlassCard key={c.id} contentStyle={styles.operatorRow}>
              <Pressable
                onLongPress={() => handleDeleteContact(c.id)}
                style={styles.operatorLeft}
              >
                <View style={styles.familyAvatar}>
                  <WardsIcon size={20} color={Colors.medicalBlue} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.operatorTitle, { fontSize: scaled(15) }]}>{c.name}</Text>
                  <Text style={[styles.subtext, { fontSize: scaled(12) }]}>
                    {c.relation} · {c.phone}
                  </Text>
                </View>
              </Pressable>
              <Pressable onPress={() => dial(c.phone)} style={styles.callBtnGreen}>
                <PhoneCallIcon size={18} color="#FFFFFF" />
              </Pressable>
            </GlassCard>
          ))}

          {/* Web CMS Health News Feed */}
          {news.length > 0 && (
            <View style={{ gap: 10, marginTop: 6 }}>
              <Text style={[styles.sectionTitle, { fontSize: scaled(16) }]}>
                ALADA Täzelikler we Duýduryşlar
              </Text>
              {news.slice(0, 5).map((item) => (
                <GlassCard key={item.id} contentStyle={{ gap: 6 }}>
                  <Text style={[styles.operatorTitle, { fontSize: scaled(15) }]}>
                    {item.titleTk}
                  </Text>
                  {item.summaryTk ? (
                    <Text style={[styles.subtext, { fontSize: scaled(13), lineHeight: 19 }]}>
                      {item.summaryTk}
                    </Text>
                  ) : null}
                </GlassCard>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Add Contact Modal */}
        <Modal
          visible={addModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setAddModalOpen(false)}
        >
          <KeyboardAvoidingView
            style={styles.modalBackdrop}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <GlassCard variant="strong" contentStyle={{ gap: 10 }}>
              <Text style={styles.modalTitle}>Täze maşgala kontakty</Text>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                placeholder="Ady (meselem: Aýnam)"
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
              <TextInput
                value={newRelation}
                onChangeText={setNewRelation}
                placeholder="Garyndaşlygy (meselem: Ejesi, Ogly)"
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
              <TextInput
                value={newPhone}
                onChangeText={setNewPhone}
                keyboardType="phone-pad"
                placeholder="+993 65 00-00-00"
                placeholderTextColor={Colors.navySubtle}
                style={styles.input}
              />
              <View style={styles.modalActions}>
                <Pressable onPress={() => setAddModalOpen(false)} style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>Ýap</Text>
                </Pressable>
                <Pressable onPress={handleAddContact} style={styles.confirmBtn}>
                  <Text style={styles.confirmBtnText}>Goş</Text>
                </Pressable>
              </View>
            </GlassCard>
          </KeyboardAvoidingView>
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
  backText: { color: Colors.medicalBlue, fontSize: 15, fontWeight: '700' },
  title: { fontWeight: '800', color: Colors.navy },
  topSpacer: { width: 56 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 44,
    gap: 12,
  },
  hotlineCard: {
    backgroundColor: Colors.sosRed,
    borderRadius: Radii.card,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hotlineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hotlineIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotlineNum: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  hotlineLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  hotlineCallCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  operatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  operatorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  operatorIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.skyBlueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.skyBlueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  operatorTitle: { fontWeight: '700', color: Colors.navy },
  subtext: { color: Colors.navyMuted, fontWeight: '500' },
  callBtnBlue: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.medicalBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnGreen: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.vitalGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: { fontWeight: '800', color: Colors.navy },
  addChip: {
    backgroundColor: Colors.skyBlueSoft,
    paddingHorizontal: 14,
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: Radii.pill,
  },
  addChipText: { color: Colors.medicalBlue, fontWeight: '700', fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 68, 0.36)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: Colors.navy },
  input: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1.2,
    borderColor: Colors.inputBorder,
    borderRadius: Radii.sm,
    paddingHorizontal: 13,
    minHeight: 44,
    fontSize: 14,
    color: Colors.navy,
    fontWeight: '600',
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.sm,
    backgroundColor: Colors.skyBlueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { color: Colors.medicalBlue, fontWeight: '700' },
  confirmBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.sm,
    backgroundColor: Colors.medicalBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: { color: '#FFFFFF', fontWeight: '700' },
});
