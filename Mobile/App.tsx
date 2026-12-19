import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { ThemeProvider, useTheme } from './src/theme';
import { AuthProvider } from './src/context/AuthContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { FavoritesScreen } from './src/screens/FavoritesScreen';
import { CreateListingScreen } from './src/screens/CreateListingScreen';
import { MessagesScreen } from './src/screens/MessagesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ListingDetailScreen } from './src/screens/ListingDetailScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { OffersScreen } from './src/screens/OffersScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import type { MainTabParamList, RootStackParamList } from './src/types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.tabBarBorder,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let name: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Vitrin') name = focused ? 'home' : 'home-outline';
          else if (route.name === 'Favori') name = focused ? 'heart' : 'heart-outline';
          else if (route.name === 'IlanVer') name = 'add-circle';
          else if (route.name === 'Mesaj') name = focused ? 'chatbubbles' : 'chatbubbles-outline';
          else if (route.name === 'Profil') name = focused ? 'person' : 'person-outline';
          return <Ionicons name={name} size={route.name === 'IlanVer' ? size + 6 : size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Vitrin" component={HomeScreen} />
      <Tab.Screen name="Favori" component={FavoritesScreen} />
      <Tab.Screen name="IlanVer" component={CreateListingScreen} options={{ title: 'İlan Ver' }} />
      <Tab.Screen name="Mesaj" component={MessagesScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  const { colors } = useTheme();
  return (
    <>
      <StatusBar barStyle={colors.isDark || colors.headerBg === '#19976E' ? 'light-content' : 'dark-content'} />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.headerBg },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="ListingDetail" component={ListingDetailScreen} options={{ title: 'İlan Detayı' }} />
          <Stack.Screen name="Chat" component={ChatScreen} options={({ route }) => ({ title: route.params.otherUserName })} />
          <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: 'Siparişlerim' }} />
          <Stack.Screen name="Offers" component={OffersScreen} options={{ title: 'Teklifler & Eşleşmeler' }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Bildirimler' }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Giriş Yap' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Kayıt Ol' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <AppNavigator />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
