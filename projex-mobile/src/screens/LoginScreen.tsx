import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { AuthService } from '../services/api';

export default function LoginScreen({ onLoginSuccess }: { onLoginSuccess: (user: any) => void }) {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!employeeId || !password) {
      Alert.alert("Missing Fields", "Please enter both Employee ID and Password.");
      return;
    }

    setLoading(true);
    try {
      // Use the dedicated mobile-login endpoint which shares logic with NextAuth
      const { user } = await AuthService.login({ employeeId, password }); 
      onLoginSuccess(user);
    } catch (error: any) {
      console.error("Login Error Details:", error?.response?.data || error.message);
      const msg = error?.response?.data || "Unable to connect or invalid credentials.";
      Alert.alert("Login Failed", msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>PROJEX</Text>
          <Text style={styles.subtitle}>Enterprise Mobile Workspace</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Employee ID</Text>
          <TextInput
            style={styles.input}
            placeholder="E1001"
            placeholderTextColor="#64748b"
            value={employeeId}
            onChangeText={setEmployeeId}
            autoCapitalize="characters"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#64748b"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity 
            style={styles.button} 
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Login</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Forgot Password? Contact Admin</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  content: { flex: 1, justifyContent: 'center', padding: 32 },
  header: { marginBottom: 48, alignItems: 'center' },
  title: { fontSize: 40, fontWeight: '900', color: 'white', letterSpacing: -1 },
  subtitle: { fontSize: 14, color: '#94a3b8', marginTop: 4, fontWeight: '600' },
  form: { backgroundColor: '#1e293b', padding: 24, borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10 },
  label: { fontSize: 12, fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 1 },
  input: { backgroundColor: '#0f172a', borderRadius: 12, padding: 16, color: 'white', fontSize: 16, marginBottom: 20, borderWidth: 1, borderColor: '#334155' },
  button: { backgroundColor: '#3b82f6', borderRadius: 14, padding: 18, alignItems: 'center', marginTop: 10, shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '800' },
  forgotBtn: { marginTop: 20, alignItems: 'center' },
  forgotText: { color: '#64748b', fontSize: 13, fontWeight: '600' }
});
