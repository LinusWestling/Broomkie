import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createLocalBookingApi } from './backend/localBookingApi';
import { Availability } from './frontend/Availability';

const api = createLocalBookingApi();

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f8f6' }}>
        <StatusBar style="dark" />
        <Availability api={api} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
