import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, Modal, TextInput, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar } from 'react-native-calendars';
import { Platform } from 'react-native';
import * as Print from 'expo-print';
import { BASE_URL } from './config';

import * as Sharing from 'expo-sharing'; // For opening the PDF directly


export default function ManagerDashboard() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: '' });
  const [editingEmail, setEditingEmail] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [editingPasswordVisible, setEditingPasswordVisible] = useState(false);
  const [selectedUserForDelete, setSelectedUserForDelete] = useState(null);
  const [confirmDeleteModalVisible, setConfirmDeleteModalVisible] = useState(false);
  const [attendanceModalVisible, setAttendanceModalVisible] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [attendanceData, setAttendanceData] = useState([]);
  const [startDate, setStartDate] = useState(null);
const [endDate, setEndDate] = useState(null);
const [rangeStep, setRangeStep] = useState('start'); // to track which date to select
const [selectedDate, setSelectedDate] = useState(new Date());


  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
       const res = await fetch(`${BASE_URL}/api/users`);
      const data = await res.json();
      if (data.success) {
        setUsers(data.users || []);

      }
    } catch (err) {
      console.error('Fetch users error:', err);
    }
  };

  const fetchUserDetails = async (email) => {
    try {
      const res = await fetch(`${BASE_URL}/api/users/${email}`);
      const data = await res.json();
      if (data.success) {
        setNewUser({
          name: data.user.name || '',
          email: (data.user.email || '').toLowerCase(),
          password: data.user.password || '',
          role: data.user.role || ''
        });
      }
    } catch (err) {
      console.error('Fetch user error:', err);
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('userRole');
    router.replace('/LoginScreen');
  };

  const openScanner = () => router.push('/manager-scanner');

  const handleAddOrUpdateUser = async () => {
    const { name, email, password, role } = newUser;

    if (!name.trim() || !email.trim() || !password.trim() || !role.trim()) {
      return Alert.alert('Missing fields', 'Please fill out all user details.');
    }

    const method = editingEmail ? 'PUT' : 'POST';
    const endpoint = editingEmail
       ? `${BASE_URL}/api/users/${editingEmail}`
       : `${BASE_URL}/api/users`;

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });

      const data = await res.json();
      if (data.success) {
        Alert.alert('Success', editingEmail ? 'User updated' : 'User added');
        resetModal();
        fetchUsers();
      } else {
        Alert.alert('Error', data.message || 'Could not save user');
      }
    } catch (err) {
      console.error('Save user error:', err);
      Alert.alert('Error', 'Something went wrong while saving the user.');
    }
  };

  const handleEditUser = async (user) => {
    setEditingEmail(user.email);
    await fetchUserDetails(user.email);
    setModalVisible(true);
  };

  const handleDeleteUser = async () => {
    if (!selectedUserForDelete) return;

    try {
      const res = await fetch(`${BASE_URL}/api/users/${selectedUserForDelete.email}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        Alert.alert('Deleted', 'User has been removed.');
        fetchUsers();
      } else {
        Alert.alert('Error', data.message || 'Could not delete user');
      }
    } catch (err) {
      console.error('Delete user error:', err);
      Alert.alert('Error', 'Failed to delete user.');
    } finally {
      setConfirmDeleteModalVisible(false);
      setSelectedUserForDelete(null);
    }
  };

  const resetModal = () => {
    setNewUser({ name: '', email: '', password: '', role: '' });
    setModalVisible(false);
    setEditingEmail(null);
    setShowPassword(false);
    setEditingPasswordVisible(false);
  };

  const fetchAttendance = async (date) => {
    try {
      const formattedDate = date.getFullYear() + '-' +
  String(date.getMonth() + 1).padStart(2, '0') + '-' +
  String(date.getDate()).padStart(2, '0');

      const res = await fetch(`${BASE_URL}/api/attendance/${formattedDate}`);
      const data = await res.json();
      if (data.success) {
        setAttendanceData(data.data || []);
      } else {
        setAttendanceData([]);
      }
    } catch (err) {
      console.error('Fetch attendance error:', err);
      setAttendanceData([]);
    }
  };
 const fetchRangeAttendance = async () => {
  if (!startDate || !endDate) return;

  try {
    const res = await fetch(`${BASE_URL}/api/attendance-range?startDate=${startDate}&endDate=${endDate}`);
    const data = await res.json();

    if (data.success) {
      // ✅ Preserve the returned arrivalDates array for each entry
      const formatted = data.data.map(entry => ({
        name: entry.name,
        email: entry.email,
        totalHours: entry.totalHours,
        arrivalDates: entry.arrivalDates || [],
      }));
      setAttendanceData(formatted);
    } else {
      setAttendanceData([]);
    }
  } catch (err) {
    console.error('Error fetching range attendance:', err);
    setAttendanceData([]);
  }
};

function getDateRange(start, end) {
  const range = [];
  let current = new Date(start);
  const endDate = new Date(end);

  while (current <= endDate) {
    range.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }

  return range;
}



  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome, Manager</Text>
      <Text style={styles.subtitle}>You have admin-level access.</Text>

      <TouchableOpacity onPress={openScanner} style={styles.iconButton}>
        <Text style={styles.iconText}>📷</Text>
      </TouchableOpacity>

      <FlatList
        data={users}
        keyExtractor={(item) => item.email}
        ListHeaderComponent={() => (
          <View style={styles.tableHeader}>
            <Text style={styles.headerCell}>Name</Text>
            <Text style={styles.headerCell}>Email</Text>
            <Text style={styles.headerCell}>Password</Text>
            <Text style={styles.headerCell}>Role</Text>
            <Text style={styles.headerCell}></Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={styles.userRow}>
            <Text style={styles.userCell}>{item.name}</Text>
            <Text style={styles.userCell}>{item.email}</Text>
            <Text style={styles.userCell}>***</Text>
            <Text style={styles.userCell}>{item.role}</Text>
            <View style={{ flexDirection: 'row' }}>
              <TouchableOpacity onPress={() => handleEditUser(item)}>
                <Text style={styles.userCell}>✏️</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => {
                setSelectedUserForDelete(item);
                setConfirmDeleteModalVisible(true);
              }}>
                <Text style={styles.userCell}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={{ color: '#ccc' }}>No users found</Text>}
        style={{ width: '100%', marginVertical: 20 }}
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingEmail ? 'Edit User' : 'Add User'}</Text>

            <TextInput
              placeholder="Name"
              style={styles.input}
              value={newUser.name}
              onChangeText={(text) => setNewUser({ ...newUser, name: text })}
            />
            <TextInput
              placeholder="Email"
              style={styles.input}
              value={newUser.email}
              editable={!editingEmail}
              onChangeText={(text) => setNewUser({ ...newUser, email: text.trim().toLowerCase() })}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TextInput
                placeholder="Password"
                style={[styles.input, { flex: 1 }]}
                secureTextEntry={!editingPasswordVisible}
                value={newUser.password}
                onChangeText={(text) => setNewUser({ ...newUser, password: text })}
              />
              <TouchableOpacity onPress={() => setEditingPasswordVisible(!editingPasswordVisible)}>
                <Text style={{ marginLeft: 10 }}>{editingPasswordVisible ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              placeholder="Role (user / manager)"
              style={styles.input}
              value={newUser.role}
              onChangeText={(text) => setNewUser({ ...newUser, role: text })}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddOrUpdateUser}>
                <Text style={styles.modalBtnText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={resetModal}>
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={confirmDeleteModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Deletion</Text>
            <Text style={{ color: '#fff', marginBottom: 20 }}>
              Are you sure you want to delete {selectedUserForDelete?.name}?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.saveBtn} onPress={handleDeleteUser}>
                <Text style={styles.modalBtnText}>Yes, Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  setConfirmDeleteModalVisible(false);
                  setSelectedUserForDelete(null);
                }}
              >
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
<Modal visible={attendanceModalVisible} transparent animationType="slide">
  <View style={styles.modalOverlay}>
    <View style={[styles.modalContent, { maxHeight: '80%' }]}>
      <Text style={styles.modalTitle}>Worked Hours Summary</Text>

      <TouchableOpacity
        style={[styles.buttonBlue, { marginBottom: 10 }]}
        onPress={() => setShowPicker(!showPicker)}
      >
        <Text style={styles.buttonText}>{showPicker ? 'Hide Calendar' : '📅 Select Date Range'}</Text>
      </TouchableOpacity>

      {showPicker && (
        <>
          <Calendar
            onDayPress={(day) => {
              if (rangeStep === 'start') {
                setStartDate(day.dateString);
                setEndDate(null);
                setRangeStep('end');
              } else {
                setEndDate(day.dateString);
                setRangeStep('start');
              }
            }}
            markedDates={{
              ...(startDate ? { [startDate]: { startingDay: true, color: '#3B82F6', textColor: 'white' } } : {}),
              ...(endDate ? { [endDate]: { endingDay: true, color: '#3B82F6', textColor: 'white' } } : {}),
              ...(startDate && endDate
                ? getDateRange(startDate, endDate).reduce((acc, date) => {
                    acc[date] = { color: '#93C5FD', textColor: 'white' };
                    return acc;
                  }, {})
                : {}),
            }}
            markingType={'period'}
            theme={{
              backgroundColor: '#1F2937',
              calendarBackground: '#1F2937',
              dayTextColor: '#F9FAFB',
              monthTextColor: '#F9FAFB',
              arrowColor: '#F9FAFB',
              textDisabledColor: '#6B7280',
            }}
          />

          {startDate && endDate && (
            <TouchableOpacity
              style={[styles.buttonBlue, { marginTop: 10 }]}
              onPress={() => {
                fetchRangeAttendance();
                setShowPicker(false);
              }}
            >
              <Text style={styles.buttonText}>✅ Confirm Date Range</Text>
            </TouchableOpacity>
          )}
        </>
      )}

      <FlatList
        data={attendanceData}
        keyExtractor={(item, index) => `${item.name}-${index}`}
        ListEmptyComponent={
          <Text style={{ color: '#ccc', textAlign: 'center' }}>No data</Text>
        }
      />

      {attendanceData.length > 0 && (
        <TouchableOpacity
          style={[styles.buttonBlue, { marginTop: 10 }]}
          onPress={async () => {
            try {
              const groupedUsers = {};
              const recordedDates = {};
              attendanceData.forEach((entry) => {
                if (!groupedUsers[entry.name]) {
                  groupedUsers[entry.name] = {
                    email: users.find(u => u.name === entry.name)?.email || 'N/A',
                    totalHours: 0
                  };
                  recordedDates[entry.name] = new Set();
                }
                groupedUsers[entry.name].totalHours += parseFloat(entry.totalHours || 0);
                if (entry.arrivalDates && Array.isArray(entry.arrivalDates)) {
                  entry.arrivalDates.forEach(date => {
                    const day = date.split('T')[0].split('-')[2];
                    if (day) recordedDates[entry.name].add(day);
                  });
                }
              });

              const rows = Object.entries(groupedUsers).map(([name, data]) => {
                const daysWorked = recordedDates[name] ? Array.from(recordedDates[name]).sort((a, b) => +a - +b).join(', ') : '—';
                return `
                  <tr>
                    <td>${name}</td>
                    <td>${data.email}</td>
                    <td>${startDate} – ${endDate}<br><small>Days: ${daysWorked}</small></td>
                    <td>${data.totalHours.toFixed(2)}</td>
                  </tr>`;
              }).join('');

              const htmlContent = `
                <html>
                <head>
                  <meta charset="UTF-8">
                  <style>
                    body { font-family: Arial, sans-serif; padding: 40px; color: #000; background-color: #fff; }
                    h2 { text-align: center; margin-bottom: 30px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #000; padding: 12px; font-size: 14px; text-align: center; }
                    th { background: #000; color: white; font-size: 15px; }
                    tr:nth-child(even) { background: #f2f2f2; }
                  </style>
                </head>
                <body>
                  <h2>Worked Hours Summary</h2>
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Dates of Working</th>
                        <th>Total Hours Worked</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${rows}
                    </tbody>
                  </table>
                </body>
                </html>`;

              if (Platform.OS === 'web') {
                const printWindow = window.open('', '_blank');
                printWindow.document.write(htmlContent);
                printWindow.document.close();
                printWindow.print();
              } else {
                const file = await Print.printToFileAsync({ html: htmlContent });
                if (file?.uri) {
                  await Sharing.shareAsync(file.uri, {
                    mimeType: 'application/pdf',
                    dialogTitle: 'Share Attendance PDF',
                    UTI: 'com.adobe.pdf'
                  });
                } else {
                  Alert.alert('PDF generation failed');
                }
              }
            } catch (error) {
              console.error('PDF export error:', error);
              Alert.alert('Error', 'Failed to generate PDF');
            }
          }}
        >
          <Text style={styles.buttonText}>📄 Download PDF</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[styles.buttonBlue, { marginTop: 15 }]}
        onPress={() => setAttendanceModalVisible(false)}
      >
        <Text style={styles.buttonText}>Close</Text>
      </TouchableOpacity>
    </View>
  </View>
</Modal>






      <TouchableOpacity
        style={[styles.buttonBlue, { marginBottom: 10 }]}
        onPress={() => {
          setAttendanceModalVisible(true);
          fetchAttendance(selectedDate);
        }}
      >
        <Text style={styles.buttonText}>📊 View Attendance</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.buttonGreen} onPress={() => setModalVisible(true)}>
        <Text style={styles.buttonText}>➕ Add User</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.buttonBlue} onPress={logout}>
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
   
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
  title: {
    fontSize: 28,
    color: '#F9FAFB',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 20,
  },
  iconButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: '#3B82F6',
    padding: 10,
    borderRadius: 6,
  },
  iconText: {
    color: '#FFF',
    fontSize: 18,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#374151',
    padding: 10,
  },
  headerCell: {
    flex: 1,
    color: '#D1D5DB',
    fontWeight: 'bold',
    fontSize: 14,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#4B5563',
    padding: 10,
    marginBottom: 5,
    borderRadius: 6,
  },
  userCell: {
    flex: 1,
    color: '#F3F4F6',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1F2937',
    padding: 20,
    borderRadius: 12,
    width: '80%',
  },
  modalTitle: {
    color: '#F9FAFB',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#374151',
    color: '#F9FAFB',
    borderRadius: 6,
    padding: 10,
    marginBottom: 10,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  saveBtn: {
    backgroundColor: '#10B981',
    padding: 10,
    borderRadius: 6,
    flex: 1,
    marginRight: 5,
  },
  cancelBtn: {
    backgroundColor: '#EF4444',
    padding: 10,
    borderRadius: 6,
    flex: 1,
    marginLeft: 5,
  },
  modalBtnText: {
    color: '#FFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  buttonGreen: {
    backgroundColor: '#10B981',
    padding: 14,
    borderRadius: 8,
    alignSelf: 'center',
    marginBottom: 10,
    width: '80%',
  },
  buttonBlue: {
    backgroundColor: '#3B82F6',
    padding: 14,
    borderRadius: 8,
    alignSelf: 'center',
    width: '80%',
  },
  buttonText: {
    color: '#FFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
