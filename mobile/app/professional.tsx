import { Link } from "expo-router";
import { SafeAreaView, StyleSheet, Text, View, Pressable } from "react-native";

export default function ProfessionalHome() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Link href="/" style={styles.back}>‹  Back</Link>
        <Text style={styles.kicker}>PROFESSIONAL SPACE</Text>
        <Text style={styles.title}>Grow your home services business.</Text>
        <Text style={styles.sub}>Manage your services, availability and customer bookings through Havenly.</Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your professional workspace</Text>
          <Text style={styles.body}>Your professional sign-in, application status, availability calendar, booking requests and earnings will be connected to your existing Havenly account in the next integration stage.</Text>
          <Pressable style={styles.button} accessibilityRole="button">
            <Text style={styles.buttonText}>Professional sign-in and registration coming next</Text>
          </Pressable>
        </View>
        <Text style={styles.footer}>Havenly helps local professionals connect with customers.</Text>
      </View>
    </SafeAreaView>
  );
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:"#F8F7F4"},content:{flex:1,padding:24},back:{color:"#3C806D",fontSize:15,marginBottom:34},kicker:{color:"#3C806D",fontSize:11,fontWeight:"800",letterSpacing:1.6},title:{fontSize:34,lineHeight:40,fontWeight:"800",color:"#18324B",marginTop:12},sub:{fontSize:15,lineHeight:24,color:"#687784",marginTop:12},card:{backgroundColor:"#FFFFFF",borderRadius:20,padding:20,marginTop:30,borderWidth:1,borderColor:"#E9E7E0"},cardTitle:{fontSize:18,fontWeight:"800",color:"#18324B"},body:{fontSize:14,lineHeight:22,color:"#687784",marginTop:12},button:{backgroundColor:"#18324B",padding:15,borderRadius:13,marginTop:20},buttonText:{color:"#FFFFFF",fontSize:13,fontWeight:"700",textAlign:"center"},footer:{marginTop:"auto",paddingTop:28,color:"#9AA3A9",fontSize:12,textAlign:"center"}});
