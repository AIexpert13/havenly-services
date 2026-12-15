import { Link } from "expo-router";
import { SafeAreaView, ScrollView, StyleSheet, Text, View, Pressable } from "react-native";

const services = [
  ["Plumbing", "Repairs, leaks and installations"],
  ["Electrical", "Lighting, sockets and repairs"],
  ["Cleaning", "Regular and one-off home cleaning"],
  ["Handyman", "Small jobs and home maintenance"],
  ["Painting", "Interior decorating and finishing"],
  ["Gardening", "Outdoor care and maintenance"]
];

export default function CustomerHome() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Link href="/" style={styles.back}>‹  Back</Link>
        <Text style={styles.kicker}>CUSTOMER SPACE</Text>
        <Text style={styles.title}>What can we help with?</Text>
        <Text style={styles.sub}>Choose a service to start finding local professionals.</Text>
        <View style={styles.grid}>
          {services.map(([name, description]) => (
            <Pressable key={name} style={styles.card}>
              <View style={styles.icon}><Text style={styles.iconText}>{name.charAt(0)}</Text></View>
              <Text style={styles.name}>{name}</Text>
              <Text style={styles.description}>{description}</Text>
              <Text style={styles.action}>Explore professionals  ›</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.helper}>Service search and live availability will connect to your Havenly account in the next integration stage.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#F8F7F4"},content:{padding:22,paddingBottom:40},back:{color:"#3C806D",fontSize:15,marginBottom:28},kicker:{color:"#3C806D",fontSize:11,fontWeight:"800",letterSpacing:1.6},title:{fontSize:32,lineHeight:38,fontWeight:"800",color:"#18324B",marginTop:10},sub:{fontSize:15,lineHeight:23,color:"#687784",marginTop:9,marginBottom:22},grid:{gap:12},card:{backgroundColor:"#FFFFFF",borderRadius:18,padding:17,borderWidth:1,borderColor:"#E9E7E0"},icon:{width:38,height:38,borderRadius:12,backgroundColor:"#EDF3F0",alignItems:"center",justifyContent:"center",marginBottom:12},iconText:{fontSize:18,fontWeight:"800",color:"#3C806D"},name:{fontSize:17,fontWeight:"800",color:"#18324B"},description:{fontSize:13,color:"#71808A",marginTop:5},action:{fontSize:13,fontWeight:"700",color:"#3C806D",marginTop:14},helper:{fontSize:12,lineHeight:19,color:"#8A969F",marginTop:22}
});
