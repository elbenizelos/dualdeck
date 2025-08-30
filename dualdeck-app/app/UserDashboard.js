import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { BASE_URL } from './config';

export default function UserDashboard() {
  const router = useRouter();
  const [showQR, setShowQR] = useState(false);
  const [username, setUsername] = useState('');

  useEffect(() => {
    const loadUser = async () => {
      const storedName = await AsyncStorage.getItem('userName');
      setUsername(storedName || 'Unknown');
    };
    loadUser();
  }, []);

  const handleShowQR = () => setShowQR(true);

  const handleLogout = async () => {
    await AsyncStorage.clear();
    router.replace('/LoginScreen');
  };

  return (
    <View style={styles.container}>
      {/* QR Button */}
      <TouchableOpacity style={styles.qrButton} onPress={handleShowQR}>
        <Text style={styles.qrButtonText}>📷</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Welcome, {username}</Text>
      <Text style={styles.subtitle}>This is your dashboard.</Text>

      <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      {/* QR Modal */}
      <Modal visible={showQR} transparent animationType="slide">
        <View style={styles.modalWrapper}>
          <View style={styles.modalBox}>
            <Text style={styles.qrTitle}>Show this to your manager</Text>
            <QRCode value={JSON.stringify({ name: username })} size={200} />
            <Text style={styles.qrInfo}>Name: {username}</Text>
            <TouchableOpacity onPress={() => setShowQR(false)}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F2937',
    padding: 20,
    paddingTop: 60,
  },
  qrButton: {
    position: 'absolute',
    top: 40,
    left: 20,
    backgroundColor: '#3B82F6',
    padding: 10,
    borderRadius: 6,
  },
  qrButtonText: {
    color: '#FFF',
    fontSize: 18,
  },
  title: {
    fontSize: 28,
    color: '#F9FAFB',
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 40,
  },
  logoutButton: {
    backgroundColor: '#3B82F6',
    padding: 12,
    borderRadius: 6,
    alignSelf: 'center',
    marginTop: 'auto',
    marginBottom: 30,
    width: 160,
  },
  logoutText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
  },
  modalWrapper: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    backgroundColor: '#1F2937',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  qrTitle: {
    color: '#F9FAFB',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  qrInfo: {
    color: '#9CA3AF',
    marginTop: 10,
  },
  closeText: {
    color: '#3B82F6',
    marginTop: 20,
    fontWeight: '600',
  },
});
