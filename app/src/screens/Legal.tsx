// NHR - Nahid Hasan Rayan
// Legal.tsx: read the terms and privacy notice in English or Malay, and accept a new version
import React, { useState } from "react";
import { useOnTop } from "../ui/onTop";
import { Modal, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "../state";
import { Button, H1, IconButton, Num, Row, Screen, Small, T, Toggle, Track, useLook, Credit } from "../ui/kit";
import { Icon } from "../ui/icons";
import { radius } from "../ui/theme";
import { acceptNow, legalDoc, legalText, type LegalKind, type LegalLang } from "../core/legal";

// NHR: the document body, shared by the reader and the gate
function Body({ kind, lang }: { kind: LegalKind; lang: LegalLang }) {
  const { p } = useLook();
  const d = legalDoc(kind, lang);
  return (
    <>
      <H1>{d.title}</H1>
      <Small>{lang === "ms" ? `Versi ${d.version}` : `Version ${d.version}`}</Small>
      <View style={{ marginTop: 18, padding: 18, borderRadius: radius.md, backgroundColor: p.accent }}>
        <T size={13} weight="700" color={p.onAccent} style={{ opacity: 0.85, marginBottom: 6 }}>{lang === "ms" ? "Secara ringkas" : "At a glance"}</T>
        {d.glance.map((x) => (
          <Row key={x} gap={12} style={{ alignItems: "flex-start", paddingVertical: 7 }}><Icon name="check" size={18} color={p.onAccent} width={2.6} /><T size={16} weight="600" color={p.onAccent} style={{ flex: 1 }}>{x}</T></Row>
        ))}
      </View>
      <T muted style={{ marginTop: 18, marginBottom: 6 }}>{d.intro}</T>
      {d.sections.map((s) => {
        const [, n, title] = /^(\d+)\. (.+)$/.exec(s.h) ?? [];
        return (
          <View key={s.h} style={{ marginTop: 12, padding: 18, borderRadius: radius.md, backgroundColor: p.surface }}>
            <Row gap={12} style={{ marginBottom: 8, alignItems: "baseline" }}><Num size={20} color={p.accent}>{n ?? ""}</Num><T size={18} weight="800" tight style={{ flex: 1 }}>{title ?? s.h}</T></Row>
            {s.p.map((x, i) => <T key={i} size={15.5} muted style={{ marginTop: i ? 10 : 0 }}>{x}</T>)}
          </View>
        );
      })}
    </>
  );
}

// NHR: full-screen reader opened from onboarding or Me
export function LegalReader({ kind, onClose }: { kind: LegalKind | null; onClose: () => void }) {
  const app = useApp();
  const { p } = useLook();
  const { top, bottom } = useSafeAreaInsets();
  const [lang, setLang] = useState<LegalLang>(app.settings.lang);
  const up = useOnTop(kind !== null);
  return (
    <Modal visible={up} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: p.bg, paddingTop: top }}>
        <Row style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
          <IconButton name="back" label="Close" onPress={onClose} />
          <View style={{ flex: 1 }}><Track label="Language" options={[["en", "English"], ["ms", "Bahasa Melayu"]]} value={lang} onChange={setLang} /></View>
        </Row>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: bottom + 32 }}>
          {kind ? <Body kind={kind} lang={lang} /> : null}
          {kind ? <Button style={{ marginTop: 20 }} kind="alt" icon="send" title={lang === "ms" ? "Kongsi salinan" : "Share a copy"} onPress={() => void app.shareText(legalText(kind, lang))} /> : null}
          <Credit line />
        </ScrollView>
      </View>
    </Modal>
  );
}

// NHR: shown when the terms or notice changed since the golfer last agreed; the app waits until they do
export function LegalGate() {
  const app = useApp();
  const [ok, setOk] = useState(false);
  const [open, setOpen] = useState<LegalKind | null>(null);
  const ms = app.settings.lang === "ms";
  const [del, setDel] = useState(false);
  return (
    <Screen footer={<Button flex={1} title={ms ? "Saya setuju" : "I agree"} disabled={!ok} onPress={() => void app.update({ legal: acceptNow(Date.now()) }).then(() => app.flash(ms ? "Terima kasih" : "Thank you"))} />}>
      <H1>{ms ? "Terma kami telah dikemas kini" : "Our terms have changed"}</H1>
      <T muted style={{ marginTop: 8 }}>{ms ? "Sila baca versi baharu. Data anda tidak berubah dan masih di telefon ini." : "Please read the new version. Your data has not changed and is still on this phone."}</T>
      <Button style={{ marginTop: 18 }} kind="alt" title={ms ? "Baca Terma Penggunaan" : "Read the Terms of Use"} onPress={() => setOpen("terms")} />
      <Button style={{ marginTop: 10 }} kind="alt" title={ms ? "Baca Notis Privasi" : "Read the Privacy Notice"} onPress={() => setOpen("privacy")} />
      <View style={{ marginTop: 20 }}><Toggle last label={ms ? "Saya telah membaca dan bersetuju" : "I have read and agree"} hint={ms ? "Jika tidak, anda boleh eksport atau padam data anda di bawah" : "If not, you can export or delete your data below"} value={ok} onChange={setOk} /></View>
      <Button style={{ marginTop: 14 }} kind="ghost" title={ms ? "Eksport data saya" : "Export my data"} onPress={() => void app.exportAll()} />
      {del ? (
        <Row style={{ marginTop: 10 }}>
          <Button flex={1} kind="alt" title={ms ? "Simpan data saya" : "Keep my data"} onPress={() => setDel(false)} />
          <Button flex={1} kind="danger" title={ms ? "Ya, padam semua" : "Yes, delete it all"} onPress={() => void app.wipe()} />
        </Row>
      ) : <Button style={{ marginTop: 10 }} kind="ghost" title={ms ? "Padam semua" : "Delete everything"} onPress={() => setDel(true)} />}
      <LegalReader kind={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}
