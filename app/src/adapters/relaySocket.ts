// NHR - Nahid Hasan Rayan
// relaySocket.ts: the phone's WebSocket and keystore behind the lobby client's small interfaces
import * as SecureStore from "expo-secure-store";
import { getRandomBytes } from "expo-crypto";
import { sturdy, type Dial, type Vault } from "../core/lobbyClient";

// NHR: only secure websockets leave the phone; plain ws is allowed for a laptop relay on the same network
export function relayUrlOk(url: string): boolean {
  if (url.startsWith("wss://")) return true;
  return /^ws:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?\/?$/.test(url);
}

// NHR: dial the relay; any socket error is treated as a close so the client reconnects
export const dial: Dial = (url, h) => {
  if (!relayUrlOk(url)) throw new Error("relay address must use wss");
  const ws = new WebSocket(url);
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    h.closed();
  };
  ws.onopen = () => h.open();
  ws.onmessage = (e: { data: unknown }) => {
    if (typeof e.data === "string") h.message(e.data);
  };
  ws.onerror = () => end();
  ws.onclose = () => end();
  return {
    send: (text) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(text);
    },
    close: () => ws.close(),
  };
};

// NHR: keystore values readable only while the phone is unlocked and never backed up to another device
export const vault: Vault = sturdy({
  get: (k) => SecureStore.getItemAsync(k),
  set: (k, v) => SecureStore.setItemAsync(k, v, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),
  del: (k) => SecureStore.deleteItemAsync(k),
});

// NHR: random hex
export const randomHex = (bytes: number) => Array.from(getRandomBytes(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
