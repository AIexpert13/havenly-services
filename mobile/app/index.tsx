import { Link } from "expo-router";
import { SafeAreaView, StyleSheet, Text, View, Pressable } from "react-native";

const navy = "#18324B";
const green = "#3C806D";

export default function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.brandRow}>
          <View style={styles.logo}><Text style={styles.logoText}>H</Text></View>
          <Text style={styles.brand}>havenly</Text>
        </View>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR HOME, IN GOOD HANDS</Text>
          <Text style={styles.title}>Trusted help for your home.</Text>
          <Text style={styles.subtitle}>Find local professionals for the jobs that matter, and manage everything in one place.</Text>
        </View>
        <View style={styles.choiceCard}>
          <Text style={styles.cardTitle}>How would you like to use Havenly?</Text>
          <Link href="/customer" asChild>
            <Pressable style={styles.primaryButton}>
              <Text style={styles.primaryText}>I need a home service</Text>
              <Text style={styles.buttonArrow}>›</Text>
            </Pressable>
          </Link>
          <Link href="/professional" asChild>
            <Pressable style={styles.secondaryButton}>
              <Text style={styles.secondaryText}>I'm a service professional</Text>
              <Text style={styles.secondaryArrow}>›</Text>
            </Pressable>
          </Link>
          <Text style={styles.note}>One app. Two experiences. Built for the UK.</Text>
        </View>
        <Text style={styles.footer}>Havenly · Local services, made simpler</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8F7F4" },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 20, justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 13, backgroundColor: green, alignItems: "center", justifyContent: "center" },
  logoText: { color: "#FFFFFF", fontSize: 22, fontWeight: "800" },
  brand: { color: navy, fontSize: 25, fontWeight: "800", letterSpacing: -0.8 },
  hero: { marginTop: 44, marginBottom: 28 },
  eyebrow: { color: green, fontSize: 11, fontWeight: "800", letterSpacing: 1.8, marginBottom: 14 },
  title: { color: navy, fontSize: 39, lineHeight: 45, fontWeight: "800", letterSpacing: -1.5, maxWidth: 330 },
  subtitle: { color: "#647383", fontSize: 16, lineHeight: 25, marginTop: 16, maxWidth: 340 },
  choiceCard: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 20, borderWidth: 1, borderColor: "#E9E7E0" },
  cardTitle: { color: navy, fontSize: 17, fontWeight: "700", marginBottom: 18 },
  primaryButton: { backgroundColor: navy, minHeight: 56, borderRadius: 15, paddingHorizontal: 17, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  primaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  buttonArrow: { color: "#FFFFFF", fontSize: 26 },
  secondaryButton: { backgroundColor: "#EDF3F0", minHeight: 56, borderRadius: 15, paddingHorizontal: 17, marginTop: 11, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  secondaryText: { color: navy, fontSize: 15, fontWeight: "700" },
  secondaryArrow: { color: green, fontSize: 26 },
  note: { color: "#8A969F", textAlign: "center", fontSize: 12, marginTop: 17 },
  footer: { color: "#9AA3A9", fontSize: 11, textAlign: "center", marginTop: 20 }
});
