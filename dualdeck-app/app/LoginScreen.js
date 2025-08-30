import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, Alert, Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { BASE_URL } from './config';

export default function LoginScreen() {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [managerModalVisible, setManagerModalVisible] = useState(false);
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPassword, setManagerPassword] = useState('');

  useEffect(() => {
    const checkIfLoggedIn = async () => {
      const role = await AsyncStorage.getItem('userRole');
      if (role === 'user') router.replace('/UserDashboard');
      if (role === 'manager') router.replace('/ManagerDashboard');
    };

    checkIfLoggedIn();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleUserLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/login`, {

        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password: password.trim()
        }),
      });

      const data = await response.json();
      if (data.success) {
        await AsyncStorage.setItem('userRole', data.role);
        await AsyncStorage.setItem('userName', data.name || ''); // 👈 store name for QR
        if (data.role === 'manager') {
          router.replace('/ManagerDashboard');
        } else {
          router.replace('/UserDashboard');
        }
      } else {
        Alert.alert('Login Failed', data.message || 'Invalid credentials');
      }
    } catch (err) {
      console.error('Login error:', err);
      Alert.alert('Error', 'Could not connect to server.');
    }
  };

  const handleManagerLogin = async () => {
    if (
      managerEmail.trim().toLowerCase() === 'manager1@mail.com' &&
      managerPassword.trim() === 'manager123'
    ) {
      await AsyncStorage.setItem('userRole', 'manager');
      setManagerModalVisible(false);
      router.replace('/ManagerDashboard');
    } else {
      Alert.alert('Login Failed', 'Invalid manager credentials');
    }
  };

  return (
    <View style={styles.container}>
      {/* Manager Login Button */}
      <TouchableOpacity style={styles.managerBtn} onPress={() => setManagerModalVisible(true)}>
        <Text style={styles.managerText}>Manager Login</Text>
      </TouchableOpacity>

      {/* User Login Form */}
      <Animated.View style={[{ opacity: fadeAnim }, styles.formWrapper]}>
        <Text style={styles.title}>DualDeck Access</Text>

        <TextInput
          style={styles.input}
          placeholder="User Email"
          placeholderTextColor="#9CA3AF"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#9CA3AF"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity style={styles.loginBtn} onPress={handleUserLogin}>
          <Text style={styles.loginText}>Login</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Manager Modal */}
      <Modal visible={managerModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Manager Login</Text>
            <TextInput
              style={styles.input}
              placeholder="Manager Email"
              placeholderTextColor="#9CA3AF"
              value={managerEmail}
              onChangeText={setManagerEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              value={managerPassword}
              onChangeText={setManagerPassword}
            />
            <TouchableOpacity style={styles.loginBtn} onPress={handleManagerLogin}>
              <Text style={styles.loginText}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setManagerModalVisible(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  formWrapper: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontSize: 30,
    color: '#F9FAFB',
    fontWeight: 'bold',
    marginBottom: 30,
  },
  input: {
    width: 280,
    backgroundColor: '#374151',
    borderRadius: 6,
    padding: 12,
    marginVertical: 8,
    color: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#4B5563',
  },
  loginBtn: {
    backgroundColor: '#3B82F6',
    padding: 12,
    borderRadius: 6,
    marginTop: 12,
    width: 280,
  },
  loginText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
  },
  managerBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: '#10B981',
    padding: 10,
    borderRadius: 6,
  },
  managerText: {
    color: '#FFF',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    backgroundColor: '#1F2937',
    padding: 20,
    borderRadius: 10,
    width: 320,
    borderWidth: 1,
    borderColor: '#4B5563',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F9FAFB',
    marginBottom: 20,
    textAlign: 'center',
  },
  cancelText: {
    color: '#9CA3AF',
    marginTop: 10,
    textAlign: 'center',
  },
});
