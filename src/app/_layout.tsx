import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { ChivoMono_400Regular } from '@expo-google-fonts/chivo-mono/400Regular';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { ProzaLibre_400Regular } from '@expo-google-fonts/proza-libre/400Regular';
import { ProzaLibre_600SemiBold } from '@expo-google-fonts/proza-libre/600SemiBold';
import { Colors } from '@/constants/theme';
import { GuestSessionProvider } from '@/state/guest-session';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    ProzaLibre_400Regular,
    ProzaLibre_600SemiBold,
    ChivoMono_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={DefaultTheme}>
      <GuestSessionProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.light.background },
          }}
        />
      </GuestSessionProvider>
    </ThemeProvider>
  );
}
