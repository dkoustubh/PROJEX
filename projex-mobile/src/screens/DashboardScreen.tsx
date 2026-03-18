import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, SafeAreaView, FlatList, ActivityIndicator, Alert } from 'react-native';
import { TaskService, TrackerService } from '../services/api';
import { Home, Clipboard, MessageSquare, Plus, Bell, Settings, ChevronRight } from 'lucide-react-native';

export default function DashboardScreen({ user, onLogout }: { user: any, onLogout: () => void }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await TaskService.getTasks();
        setTasks(data || []);
      } catch (error) {
        console.error("Fetch Data Error:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const renderTask = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.taskCard}>
      <View style={styles.taskHeader}>
        <View style={styles.taskIcon} />
        <Text style={styles.taskTitle} numberOfLines={1}>{item.title}</Text>
      </View>
      <View style={styles.taskBadge}>
        <Text style={styles.taskBadgeText}>{item.status}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greet}>Welcome back,</Text>
          <Text style={styles.name}>{user?.name || "Member"}</Text>
        </View>
        <TouchableOpacity onPress={onLogout} style={styles.notifBtn}>
          <Bell size={20} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: '#3b82f6' }]}>
            <Text style={styles.statVal}>8h</Text>
            <Text style={styles.statLabel}>Total Hours</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: '#8b5cf6' }]}>
            <Text style={styles.statVal}>{tasks.length}</Text>
            <Text style={styles.statLabel}>Tasks</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            <ActionBtn icon={<Clipboard color="#f472b6" size={20} />} label="Daily Tracker" />
            <ActionBtn icon={<Plus color="#34d399" size={20} />} label="Create Task" />
            <ActionBtn icon={<MessageSquare color="#60a5fa" size={20} />} label="Chat" />
            <ActionBtn icon={<Settings color="#94a3b8" size={20} />} label="Settings" />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>My Tasks</Text>
            <TouchableOpacity><Text style={styles.seeAll}>See All</Text></TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color="#3b82f6" style={{ marginTop: 20 }} />
          ) : (
            <FlatList
              data={tasks}
              renderItem={renderTask}
              keyExtractor={item => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 10 }}
            />
          )}
        </View>

        <View style={[styles.section, { marginBottom: 40 }]}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.activityFeed}>
            {[1, 2].map(i => (
              <View key={i} style={styles.activityItem}>
                <View style={styles.activityDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.activityTxt}>You updated tracker for <b>VECV</b></Text>
                  <Text style={styles.activityTime}>2 hours ago</Text>
                </View>
                <ChevronRight size={16} color="#475569" />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ActionBtn({ icon, label }: { icon: any, label: string }) {
  return (
    <TouchableOpacity style={styles.actionBtn}>
      <View style={styles.actionIcon}>{icon}</View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  header: { padding: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greet: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  name: { color: 'white', fontSize: 24, fontWeight: '900', marginTop: 2 },
  notifBtn: { backgroundColor: '#1e293b', width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 24, paddingTop: 0 },
  statsRow: { flexDirection: 'row', gap: 16, marginBottom: 32 },
  statBox: { flex: 1, padding: 20, borderRadius: 24, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
  statVal: { color: 'white', fontSize: 24, fontWeight: '900' },
  statLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginTop: 4 },
  section: { marginTop: 32 },
  sectionTitle: { color: 'white', fontSize: 18, fontWeight: '800', marginBottom: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  seeAll: { color: '#3b82f6', fontSize: 13, fontWeight: '700' },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionBtn: { backgroundColor: '#1e293b', padding: 16, borderRadius: 20, width: '48%', alignItems: 'center', gap: 10 },
  actionIcon: { backgroundColor: '#0f172a', width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { color: 'white', fontSize: 12, fontWeight: '800' },
  taskCard: { backgroundColor: '#1e293b', borderRadius: 22, padding: 20, width: 180, marginRight: 16, height: 120, justifyContent: 'space-between' },
  taskHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  taskIcon: { width: 4, height: 20, borderRadius: 2, backgroundColor: '#3b82f6' },
  taskTitle: { color: 'white', fontSize: 14, fontWeight: '800', flex: 1 },
  taskBadge: { backgroundColor: '#0f172a', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, alignSelf: 'flex-start' },
  taskBadgeText: { color: '#94a3b8', fontSize: 10, fontWeight: '800' },
  activityFeed: { backgroundColor: '#1e293b', borderRadius: 24, padding: 20 },
  activityItem: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 },
  activityDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3b82f6' },
  activityTxt: { color: 'white', fontSize: 13, fontWeight: '600' },
  activityTime: { color: '#64748b', fontSize: 11, marginTop: 2 },
});
