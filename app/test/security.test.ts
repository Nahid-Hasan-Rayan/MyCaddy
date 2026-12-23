// NHR - Nahid Hasan Rayan
// security.test.ts: rules the code must keep, checked on every change, so a later edit cannot quietly open a hole
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

const files = (dir: string, end: RegExp): string[] => readdirSync(dir).flatMap((f) => { const p = `${dir}/${f}`; return statSync(p).isDirectory() ? (/node_modules|\/build$/.test(p) ? [] : files(p, end)) : end.test(p) ? [p] : []; });
const text = (p: string) => readFileSync(p, "utf8");
const code = files("app/src", /\.tsx?$/);
const expo = JSON.parse(text("app/app.json")).expo;
const NATIVE = "app/optional/nhr-calls/android/src/main";

describe("security rules", () => {
  it("@M09 only the network adapter sends requests, and nothing is sent without encryption", () => {
    expect(code.filter((p) => /\bfetch\(/.test(text(p)))).toEqual(["app/src/adapters/net.ts"]);
    expect(code.filter((p) => /["'`](http|ws):\/\//.test(text(p)))).toEqual([]);
    expect(JSON.parse(text("contracts/endpoints.json")).relay).toMatch(/^wss:\/\//);
    expect(JSON.stringify(expo)).not.toMatch(/"usesCleartextTraffic":true/);
  });

  it("@M09 nothing personal goes to the phone's log, and no key is written in the code", () => {
    expect(code.filter((p) => /\bconsole\.\w+\(/.test(text(p)))).toEqual([]);
    const all = [...code, ...files("server", /\.ts$/), ...files("tools", /\.(ts|py|ps1)$/), ...files(".github", /\.yml$/)];
    expect(all.filter((p) => /sk-or-v1-\w{8}|ghp_\w{20}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC )?PRIVATE KEY/.test(text(p)))).toEqual([]);
  });

  it("@M09 the data is kept out of phone backups, and permissions the app does not need are removed", () => {
    expect(expo.android.allowBackup).toBe(false);
    for (const p of ["READ_CONTACTS", "ACCESS_BACKGROUND_LOCATION", "SYSTEM_ALERT_WINDOW", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE"]) expect(expo.android.blockedPermissions).toContain(`android.permission.${p}`);
  });

  it("@M09 the call notes never read what a message says, and only Android itself can reach the service", () => {
    const kt = files(NATIVE, /\.kt$/).map(text).join("\n");
    expect(kt).not.toMatch(/EXTRA_TEXT|EXTRA_BIG_TEXT|EXTRA_MESSAGES|MessagingStyle|android\.text|tickerText|Log\.\w\(/);
    expect(kt.match(/EXTRA_\w+/g)).toEqual(["EXTRA_TITLE"]);
    const xml = text(`${NATIVE}/AndroidManifest.xml`);
    expect(xml).toMatch(/android:exported="false"/);
    expect(xml).toMatch(/android:permission="android\.permission\.BIND_NOTIFICATION_LISTENER_SERVICE"/);
    expect(xml).not.toMatch(/uses-permission/);
  });

  it("@M09 the public build has no notification access, which Play Protect would block", () => {
    expect(existsSync("app/modules/nhr-calls")).toBe(false);
    expect(text(".github/workflows/android-apk.yml")).toMatch(/default: false/);
  });

  it("@M09 a voice alone cannot delete everything, and calls stay out of exports", () => {
    expect(code.filter((p) => /app\.wipe\(/.test(text(p)))).toEqual(["app/src/screens/Legal.tsx", "app/src/screens/Me.tsx"]);
    const s = text("app/src/state.tsx");
    const exported = s.slice(s.indexOf("const exportAll"), s.indexOf("const wipe"));
    expect(exported).not.toMatch(/missed/);
  });
});
