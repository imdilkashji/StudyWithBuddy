import 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { AppProviders } from '../src/providers/AppProviders';
import { colors } from '../src/constants/theme';

export default function RootLayout() {
  return (
    <AppProviders>
      <View style={styles.root}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="modals/schedule-builder"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="modals/doubt-solver"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="modals/session"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="modals/paper-viewer"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="modals/schedule-success"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="modals/schedule-all"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="modals/paper-predictor"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="modals/edit-profile"
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="modals/code-visualizer"
            options={{ presentation: 'fullScreenModal' }}
          />
          <Stack.Screen
            name="modals/concept-master"
            options={{ presentation: 'fullScreenModal' }}
          />
        </Stack>
      </View>
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
