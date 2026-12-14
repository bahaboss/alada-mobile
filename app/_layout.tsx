import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SosCountdownModal } from '../src/components/SosCountdownModal';
import { useThemeStore } from '../src/store/useThemeStore';

export default function RootLayout() {
  const { palette, hydrate } = useThemeStore();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <SafeAreaProvider>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.canvasTop },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ambulance" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="reminders" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="lifestyle-profile" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="fit-organizer" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="blood-donation" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="regions-network" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="edit-profile" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="emergency-contacts" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="trainings" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="book-appointment" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="profile" options={{ animation: 'slide_from_right' }} />
      </Stack>
      <SosCountdownModal />
    </SafeAreaProvider>
  );
}
