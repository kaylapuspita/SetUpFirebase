import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  FlatList, Image, Alert, ActivityIndicator, KeyboardAvoidingView, Platform 
} from 'react-native';

// Import config dari file firebase.ts yang sudah kita buat tadi
import { auth, db } from './config/firebase'; 

// Import fungsi Firebase
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut 
} from 'firebase/auth';
import { 
  collection, addDoc, onSnapshot, query, 
  doc, updateDoc, deleteDoc, orderBy, where 
} from 'firebase/firestore';

// Import library untuk gambar
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

// Definisi tipe data Todo
interface Todo {
  id: string;
  task: string;
  status: string;
  image: string;
  userId: string;
}

export default function App() {
  // State untuk Auth
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // State untuk Input Todo
  const [task, setTask] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);

  // 1. CEK STATUS LOGIN (AUTH)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // 2. AMBIL DATA TODO DARI FIRESTORE (READ)
  useEffect(() => {
    if (user) {
      // Hanya ambil data milik user yang sedang login
      const q = query(
        collection(db, "todos"), 
        where("userId", "==", user.uid),
        orderBy("createdAt", "desc")
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Todo[];
        setTodos(data);
      });
      return unsubscribe;
    }
  }, [user]);

  // --- FUNGSI AUTHENTICATION ---
  const handleRegister = () => {
    if (!email || !password) return Alert.alert("Error", "Isi email dan password");
    createUserWithEmailAndPassword(auth, email, password)
      .then(() => Alert.alert("Sukses", "Akun berhasil dibuat!"))
      .catch(err => Alert.alert("Gagal Daftar", err.message));
  };

  const handleLogin = () => {
    if (!email || !password) return Alert.alert("Error", "Isi email dan password");
    signInWithEmailAndPassword(auth, email, password)
      .catch(err => Alert.alert("Gagal Login", err.message));
  };

  const handleLogout = () => {
    signOut(auth);
  };

  // --- FUNGSI AMBIL GAMBAR (BASE64) ---
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.1, // Penting: Kualitas rendah agar ukuran teks base64 tidak melebihi 1MB
    });

    if (!result.canceled) {
      // Mengubah file gambar menjadi string teks (Base64)
      const base64 = await FileSystem.readAsStringAsync(result.assets[0].uri, {
        encoding: 'base64',
      });
      setImage(`data:image/jpeg;base64,${base64}`);
    }
  };

  // --- FUNGSI CRUD FIRESTORE ---
  
  // CREATE (Tambah Todo)
  const addTodo = async () => {
    if (!task) return Alert.alert("Error", "Tulis nama tugas dulu");
    try {
      await addDoc(collection(db, "todos"), {
        task: task,
        status: "Undone",
        image: image || "", // Simpan string base64 gambar
        userId: user.uid,
        createdAt: new Date()
      });
      setTask(''); // Reset input
      setImage(null); // Reset gambar
    } catch (err) {
      Alert.alert("Error", "Gagal menambah tugas");
    }
  };

  // UPDATE (Ganti Status Done/Undone)
  const toggleStatus = async (id: string, currentStatus: string) => {
    const docRef = doc(db, "todos", id);
    await updateDoc(docRef, {
      status: currentStatus === "Done" ? "Undone" : "Done"
    });
  };

  // DELETE (Hapus Todo)
  const deleteTodo = async (id: string) => {
    Alert.alert("Hapus", "Yakin ingin menghapus tugas ini?", [
      { text: "Batal" },
      { text: "Ya, Hapus", onPress: async () => await deleteDoc(doc(db, "todos", id)) }
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" /></View>;

  // --- TAMPILAN JIKA BELUM LOGIN ---
  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Login / Register</Text>
        <TextInput 
          placeholder="Email" 
          style={styles.input} 
          value={email} 
          onChangeText={setEmail} 
          autoCapitalize="none"
        />
        <TextInput 
          placeholder="Password" 
          style={styles.input} 
          value={password} 
          onChangeText={setPassword} 
          secureTextEntry 
        />
        <TouchableOpacity style={[styles.btn, {backgroundColor: '#4CAF50'}]} onPress={handleLogin}>
          <Text style={styles.btnText}>LOGIN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, {backgroundColor: '#2196F3', marginTop: 10}]} onPress={handleRegister}>
          <Text style={styles.btnText}>REGISTER</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --- TAMPILAN UTAMA (TODO LIST) ---
  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.userEmail}>User: {user.email}</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={{color: 'red', fontWeight: 'bold'}}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>My Todo List</Text>

      {/* Input Section */}
      <View style={styles.inputContainer}>
        <TextInput 
          placeholder="Apa yang ingin dikerjakan?" 
          style={styles.input} 
          value={task} 
          onChangeText={setTask} 
        />
        <View style={styles.row}>
          <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
            <Text>{image ? "✅ Gambar OK" : "📸 Tambah Foto"}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={addTodo}>
            <Text style={styles.btnText}>TAMBAH</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* List Section */}
      <FlatList
        data={todos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.todoCard}>
            <View style={{flex: 1}}>
              <Text style={[styles.todoTask, item.status === "Done" && styles.textDone]}>
                {item.task}
              </Text>
              {item.image ? (
                <Image source={{uri: item.image}} style={styles.todoImage} />
              ) : null}
              <Text style={styles.statusLabel}>Status: {item.status}</Text>
            </View>
            
            <View style={styles.actionBtns}>
              <TouchableOpacity 
                onPress={() => toggleStatus(item.id, item.status)}
                style={[styles.smallBtn, {backgroundColor: '#e1ffdf'}]}
              >
                <Text>{item.status === "Done" ? "↩️" : "✅"}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => deleteTodo(item.id)}
                style={[styles.smallBtn, {backgroundColor: '#ffdada'}]}
              >
                <Text>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, alignItems: 'center' },
  userEmail: { fontSize: 12, color: '#666' },
  inputContainer: { backgroundColor: '#fff', padding: 15, borderRadius: 10, elevation: 3, marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  imagePicker: { backgroundColor: '#eee', flex: 1, marginRight: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  addBtn: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, flex: 1, alignItems: 'center' },
  btn: { padding: 15, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  todoCard: { 
    backgroundColor: '#fff', padding: 15, borderRadius: 10, 
    flexDirection: 'row', marginBottom: 10, alignItems: 'center', elevation: 2 
  },
  todoTask: { fontSize: 18, fontWeight: '600' },
  textDone: { textDecorationLine: 'line-through', color: 'gray' },
  todoImage: { width: 100, height: 100, borderRadius: 8, marginTop: 10 },
  statusLabel: { fontSize: 12, color: '#2196F3', marginTop: 5, fontWeight: 'bold' },
  actionBtns: { marginLeft: 10 },
  smallBtn: { padding: 10, borderRadius: 8, marginBottom: 5, alignItems: 'center' }
});