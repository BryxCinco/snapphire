import { addListener, requestPermissionsAsync } from "expo-media-library";
import { useEffect, useRef, useState } from "react";
import { FlatList, Image, Pressable, StatusBar, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { BUILT_IN } from "../src/lib/albums.ts";
import { forget, saved, sync, type Progress, type Row } from "./src/library";

// A test screen only: it checks gallery sync and sorting speed before the real screens are built.
export default function App() {
  const { width } = useWindowDimensions(), [rows, setRows] = useState<Row[]>(saved), [step, setStep] = useState<Progress | null>(null), [note, setNote] = useState(""), [album, setAlbum] = useState<string | null>(null);
  const stop = useRef(false), busy = useRef(false), again = useRef(false);
  const run = async () => {
    if (busy.current) { again.current = true; return; }
    busy.current = true; stop.current = false;
    try {
      const p = await requestPermissionsAsync(false, ["photo"]);
      if (!p.granted) { setNote("Snapphire needs access to your photos. You can allow it in the phone's settings."); return; }
      do {
        again.current = false;
        const r = await sync((s) => { setStep(s); if (s.done % 5 === 0) setRows(saved()); }, () => stop.current);
        if (r.sorted || r.removed) setNote(`${r.sorted} sorted in ${(r.wallMs / 1000).toFixed(1)} s, ${Math.round(r.wallMs / Math.max(1, r.sorted))} ms each. ${r.gallery} in the gallery.${r.failed ? ` ${r.failed} could not be opened.` : ""}${p.accessPrivileges === "limited" ? " Only the photos you picked are included." : ""}`);
      } while (again.current && !stop.current);
    } catch (e) { setNote("Sorting stopped: " + String(e)); } finally { busy.current = false; setStep(null); setRows(saved()); }
  };
  useEffect(() => { void run(); const l = addListener(() => void run()); return () => l.remove(); }, []);
  const count = new Map<string, number>(); rows.forEach((r) => count.set(r.album, (count.get(r.album) ?? 0) + 1));
  const shown = album ? rows.filter((r) => r.album === album) : rows, side = Math.floor((width - 32 - 12) / 4);
  return <View style={s.page}><StatusBar barStyle="dark-content" />
    <View style={s.head}><Image source={require("./assets/logo.webp")} style={s.logo} /><Text style={s.title}>Snapphire</Text></View>
    <View style={s.tray}><Text style={s.big}>{step ? `Sorting ${Math.min(step.done + 1, step.total)} of ${step.total}` : `${rows.length} photos sorted`}</Text>
      <Text style={s.soft}>{step?.done ? `${Math.round(step.ms / step.done)} ms each` : note || "Checking your gallery"}</Text>
      <View style={s.row}><Btn label={step ? "Stop" : "Check gallery"} onPress={() => (step ? (stop.current = true) : void run())} />{!step && rows.length > 0 && <Btn label="Sort all again" onPress={() => { forget(); setRows([]); void run(); }} />}</View></View>
    <View style={s.chips}>{BUILT_IN.filter((a) => count.has(a.id)).map((a) => <Pressable key={a.id} accessibilityRole="button" accessibilityState={{ selected: album === a.id }} onPress={() => setAlbum(album === a.id ? null : a.id)} style={[s.chip, album === a.id && s.on]}><Text style={[s.chipText, album === a.id && s.onText]}>{a.name} {count.get(a.id)}</Text></Pressable>)}</View>
    <FlatList key={side} data={shown} numColumns={4} keyExtractor={(r) => r.id} columnWrapperStyle={{ gap: 4 }} contentContainerStyle={{ gap: 4, paddingBottom: 40 }} renderItem={({ item }) => <Image source={{ uri: item.id }} resizeMethod="resize" style={{ width: side, height: side, borderRadius: 6, backgroundColor: "#e3eafb" }} accessibilityLabel={item.name} />} /></View>;
}
const Btn = ({ label, onPress }: { label: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={s.btn}><Text style={s.btnText}>{label}</Text></Pressable>;
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f5f8ff", paddingHorizontal: 16, paddingTop: 52 }, head: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 }, logo: { width: 52, height: 52 }, title: { fontSize: 24, fontWeight: "700", color: "#0b1748" },
  tray: { backgroundColor: "#1229a4", borderRadius: 14, padding: 18, gap: 6 }, big: { color: "#fff", fontSize: 21, fontWeight: "700" }, soft: { color: "#d5deff", fontSize: 15 }, row: { flexDirection: "row", gap: 10, marginTop: 8 }, btn: { backgroundColor: "#fff", minHeight: 46, paddingHorizontal: 18, justifyContent: "center", borderRadius: 10 }, btnText: { color: "#0b1748", fontWeight: "600", fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 14 }, chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 14, borderRadius: 22, backgroundColor: "#e3eafb" }, on: { backgroundColor: "#1f3ad0" }, chipText: { color: "#0b1748", fontSize: 15 }, onText: { color: "#fff" },
});
