# Threat model

Assets: score events, player names, the course pack, the organiser token, the AI proxy key.

| Threat | How it could happen | Effect | Control | Residual risk |
|---|---|---|---|---|
| Forwarded invite | The WhatsApp link is passed to a stranger | A stranger asks to join | Organiser approves every join, 4 player cap, 10 joins a minute per address, 12 hour expiry | An approved stranger sees names and scores of that lobby |
| Stolen or lost phone | Someone opens the app | Rounds, names and history visible | Encrypted local store in release builds, key in secure storage, erase-all in settings | Unlocked phone with the app open |
| Export file shared | The export is sent to the wrong person | History leaks | Export holds no keys or tokens (schema rejects them); user chooses where it goes | The content itself is personal data |
| Tampered course pack | A changed pack puts hazards in the wrong place | Wrong warnings | Ed25519 signature over canonical JSON, validator, public key inside the app | A leaked private key |
| Abused AI proxy | Someone calls the proxy directly | Quota burned, junk text | Allowlisted fields only, Competition refused, daily cap of 40, cache, fixed fallback, number guard in the app | Proxy can be switched off, static phrase bank is the default |
| Relay takeover after restart | Someone guesses a resume | Lobby hijack | Organiser token is an HMAC of the lobby id with a secret in the environment, compared in constant time | Secret leaked from the host |
| Message flood | A client sends thousands of messages | Relay slows for others | Per-socket token bucket, socket dropped after repeated refusals, 256 KB message limit, event cap per lobby | Many sockets from many addresses |
| Modified app in Competition | A player edits the client to skip the gate | Advice during a round | The lock is a Local Rule enforced by honour and the organiser, not by the relay | Cannot be fully prevented on a phone |
| Fake update | An APK signed with the public debug key replaces the app | Full access to the app's data | Own signing key from `tools/signing-key.ps1`, signer printed by each build | Open until the script has been run |
| Cloned or overheard voice | Someone nearby, or a recording, gives commands | Unwanted scores or group changes | Scores said aloud and undoable, doubtful ones asked, visible microphone bar, deleting and access only by finger, private answers only to the owner's voice when voice ID is on | A good clone can pass voice ID |
| Hostile name | A caller or player picks a name that reads like a command | Wrong action | Names are cleaned, only shown or said, and the microphone is closed while the caddy talks | None known |
| Call notes misused | Notification access shows more than calls | Private messages read | Only the title is read, no field for text, off by default, only during a round | Android grants access to all notifications at once |
| Stranger in an open group | Someone joins from the lobby with bad intent | Unwanted contact | Organiser's yes for each person, names only, no place and no chat, remove and block, advice to meet at the starter's desk, 18 or over | Nobody checks who a golfer is |
| Lobby used for adverts or insults | A name or a listing carries a number, link or rude word | Harm to readers | Choices instead of text, names reduced to letters and checked, five open groups per address, golfers can hide a group | A new rude word that is not on the list |
| Asking to block a group | Many false requests | Friends cannot get in | Asking takes no seat, six can wait, two refusals block a phone | A patient person with many phones |
| Photo of a card | It shows names and signatures of others | Private details leak | Read on the phone, never sent, copy deleted, place and time in the file dropped | The original stays in the gallery if it was taken there |
| Learned voice | Numbers that describe how the golfer says the name are taken from the phone | Biometric data leaks | Kept in the app's private folder, left out of exports and backups, never sent, deleted with one tap | On a rooted phone the file can be read |
