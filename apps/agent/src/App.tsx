import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'react-native';
import { useAuthStore } from './store/auth.store';
import { LoginScreen } from './screens/LoginScreen';
import { HomeScreen } from './screens/HomeScreen';
import { EnrollScreen } from './screens/EnrollScreen';
import { mdmService } from './services/mdm.service';
import { captureService } from './services/capture.service';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const { isAuthenticated, hydrate } = useAuthStore();
  const [enrolled, setEnrolled] = useState<boolean | null>(null);

  useEffect(() => {
    hydrate();
    mdmService.initialize().then(() => {
      if (isAuthenticated) mdmService.startCheckins();
    });
    // Capture runs on the device token from enrolment, independent of the
    // employee session, so it keeps logging after the screen is locked.
    mdmService.isEnrolled().then(setEnrolled);
    captureService.initialize().then(() => captureService.start());
    return () => captureService.stop();
  }, []);

  useEffect(() => {
    if (isAuthenticated) mdmService.startCheckins();
    else mdmService.stopCheckins();
  }, [isAuthenticated]);

  if (enrolled === null) return null;

  if (!enrolled) {
    return (
      <NavigationContainer>
        <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
        <EnrollScreen onEnrolled={() => { setEnrolled(true); mdmService.startCheckins(); }} />
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#1e293b' },
          headerTintColor: '#f8fafc',
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: '#0f172a' },
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'FieldOps Agent', headerLeft: () => null }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
