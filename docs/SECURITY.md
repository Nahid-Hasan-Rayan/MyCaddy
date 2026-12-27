# Security: what is protected, how, and what is not

No app can promise that nobody will ever break it. This page says what MyCaddy does, how each rule is checked, and what risk is left. It follows the groups of the OWASP Mobile Application Security Verification Standard. See also [the threat model](evidence/THREAT-MODEL.md).

## What an attacker could try

| Attack | What stops it | How it is checked | What is left |
|---|---|---|---|
| Read the data from a copied or lost phone | SQLCipher database, key in the phone's keystore, no phone backups | `security.test.ts`, P0 spike | An unlocked phone in someone's hand |
| A fake update signed with the public Android debug key | The project's own signing key, once `tools/signing-key.ps1` has been run | The build prints who signed the APK | **Until that script is run, releases carry the public debug key** |
| Listen to the network | TLS only, one network adapter, two read-only hosts, no cookies | `security.test.ts` | The services see the request itself |
| Join a group uninvited | Random six-character code, ten tries a minute, twelve hours, and the organiser's yes for every player | Relay tests | A person the organiser lets in |
| Take over a group | Organiser token made with a server secret, compared in constant time | Relay tests | A leaked server secret |
| Speak commands near the phone, live, recorded or as a cloned voice | A bar shows when the microphone is on. A clear score is said aloud as it is stored and can be undone; a doubtful one, one that replaces another, joining and leaving are asked first. Deleting everything and giving access need a finger. With voice ID on, private answers need the owner's voice | `handsfree.test.ts`, `security.test.ts` | **A good copy of the owner's voice can pass voice ID.** It keeps honest players apart, and is not a lock |
| Put commands into a name, a message or a web page | Names are cleaned and only shown or said. The microphone is closed while the caddy talks. What comes from the internet is never carried out | `handsfree.test.ts`, `oneVoice.test.ts` | None known |
| Use the call notes to read messages | Left out of the public APK. In the separate build, the code reads only the title of a call or message. No field exists for the text. Off by default, only during a round, eight hours at most | `security.test.ts` reads the Android source | Android itself gives such access to every notification |
| Get secrets from the repository | No keys in code, secrets in GitHub and in the host's environment | `security.test.ts`, GitHub secret scanning | Human error |

## Why voice is not treated as a password

Published attacks show that copied and generated voices fool commercial assistants often enough to matter. So nothing that destroys data, or opens the phone to the app, can be done by voice alone.

## Research behind this

- OWASP MASVS and the Android app security risk list (developer.android.com/privacy-and-security/risks)
- Android 13 blocks notification access for some apps installed outside a store until the owner allows it, and Android 15 hides one-time codes from such apps
- "Hello Me, Meet the Real Me: Audio Deepfake Attacks on Voice Assistants" (arXiv 2302.10328): more than 30% of attacks passed
- "Evaluating Synthetic Command Attacks on Smart Voice Assistants" (arXiv 2411.08316)

## Controls

| Threat | Control |
|---|---|
| Stolen phone | SQLCipher database, key in the Android Keystore, readable only while unlocked, never backed up |
| Cloud backup copies data | `allowBackup: false` |
| Forwarded invite link | organiser approves every join, codes expire after 12 hours |
| Player forges another's score | relay accepts a player's own scores only |
| Relay restart or tampering | memory only, no logs of names or scores, clients keep the truth and resend |
| Broken or tampered course pack | zod validation rejects a bad pack whole. Packs can be signed with Ed25519 (`tools/pack`), and checking the signature in the app is on the roadmap |
| Wording proxy abuse | allow-listed facts only, Competition refused by schema, budget and cache, number guard on the server and again on the phone |
| Leftover exports | delete-all removes the export file, the lobby token and the device id |
| Voice recordings | read once for voice ID and deleted at once; only numeric models are kept, in the encrypted store, never exported |
| Someone else's voice | voice ID needs each golfer's own agreement, matches under 60% are ignored, and a score for anyone but the phone owner is read back |

Permissions: fine location while in use (also used for the compass in the demo walk), microphone only while a conversation is open or hands-free is switched on, with the app on screen, activity recognition for the demo step counter. Background location and contacts are blocked in the manifest.

## Reporting a problem

Please write to [nhrayan@gmail.com](mailto:nhrayan@gmail.com) and not in a public issue. Say what you did, what happened, and which version it was. You will get an answer.
