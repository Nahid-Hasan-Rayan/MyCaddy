// NHR - Nahid Hasan Rayan
// legal.ts: terms of use and privacy notice in English and Malay, with versioned acceptance

// NHR: bump a version whenever the text changes in meaning; the golfer is asked to accept again
export const TERMS_VERSION = "2026-12-31";
// NHR: privacy notice version, tracked apart from the terms
export const PRIVACY_VERSION = "2026-12-31";
// NHR: where questions, requests and complaints go
export const CONTACT = "github.com/Nahid-Hasan-Rayan/MyCaddy/issues";
// NHR: who makes and runs the app
export const MAKER = "Nahid Hasan Rayan (NHR), Kuala Lumpur, Malaysia";

// NHR: one section of a legal document
export interface Section {
  h: string;
  p: string[];
}
// NHR: a whole legal document in one language
export interface LegalDoc {
  title: string;
  version: string;
  intro: string;
  // NHR: the main points in plain words; the sections below are what counts
  glance: string[];
  sections: Section[];
}
// NHR: languages the documents exist in; the notice must be in both
export type LegalLang = "en" | "ms";
// NHR: which document
export type LegalKind = "terms" | "privacy";

const TERMS_EN: LegalDoc = {
  title: "Terms of Use",
  version: TERMS_VERSION,
  intro: `These terms are an agreement between you and ${MAKER}, the maker of MyCaddy. Please read them. By tapping "I agree" you accept them. If you do not agree, do not use the app.`,
  glance: [
    "Distances and advice are estimates. Look before you play.",
    "The club's siren and staff come before anything the app says.",
    "You check the Local Rules before using it in a competition.",
    "It is free, and your rights under Malaysian law stay whole.",
  ],
  sections: [
    { h: "1. What MyCaddy is", p: [
      "MyCaddy is a golf aid for your phone. It shows distances with an honest give or take, suggests clubs from your own shots, keeps your score and gives safety reminders.",
      "It works without an account and without a signal. Group rounds, online answers and online wording are the only features that use the internet, and all are off until you switch them on.",
      "MyCaddy is a prototype under active development. Features may change, and some course data is marked Community, Virtual or Missing.",
      "The caddy is a computer program, not a person. Its one voice is synthetic, in English and Malay, and copies nobody. It can mishear you, so check a score when it is read back.",
    ] },
    { h: "2. Who may use it", p: [
      "You may use MyCaddy if you are 18 or older. If you are under 18, use it only with the permission of a parent or guardian, who accepts these terms for you.",
      "You must use it lawfully and follow the rules of the golf course you play.",
    ] },
    { h: "3. Distances, advice and safety", p: [
      "Distances come from your phone's location and the course map. Both can be wrong. Under trees or near buildings the error grows, and the app says so. Always look before you play.",
      "Club and hazard suggestions are estimates from your own past shots. They are not a promise of any result. Forecasts and online answers come from other services and can be wrong. They are not medical, legal or financial advice.",
      "Lightning, heat and daylight alerts are reminders only. A forecast is not a warning, and MyCaddy cannot detect lightning. During a round it listens for thunder and sirens while its microphone is on. It can miss them, and it can take another sound for them. Your club's siren, the course staff and official warnings from MetMalaysia always come first. When you hear thunder or see lightning, stop play and take shelter at once.",
      "Do not use the phone while walking near carts, other players or hazards, or in any way that puts you or others at risk.",
    ] },
    { h: "4. The Rules of Golf", p: [
      "Competition mode keeps to Rule 4.3a: it shows distance only, and gives no club advice, no interpreted data and no slope. A Committee may ban distance devices by Local Rule. The \"scoring only\" setting then hides distances too.",
      "You, not MyCaddy, are responsible for checking the Local Rules and the terms of any competition before you use the app in it. MyCaddy is not approved or certified by The R&A, the USGA, the Malaysian Golf Association or any club.",
    ] },
    { h: "5. Your data", p: [
      "Your scores, shots, practice, settings and voice ID stay encrypted on your phone. How your data is handled is set out in the Privacy Notice, which forms part of these terms.",
      "You can export your data or delete everything at any time from Me.",
    ] },
    { h: "6. Group rounds", p: [
      "When you start or join a group round, the name you choose and your score events pass through the group server so other players can see them. Choose an alias if you prefer.",
      "Share an invite only with people you play with. The organiser approves each player, and a group ends after 12 hours.",
      "You must be 18 or over to put a group in the lobby or to ask to join one from it. Golfers there are strangers to us: we do not check who they are. Meet at the clubhouse or the starter's desk, and leave or remove a player whenever you want.",
      "Do not use a group round to send abusive or unlawful content, or to disrupt the service.",
    ] },
    { h: "7. Licence and ownership", p: [
      "MyCaddy, its design, code and text belong to Nahid Hasan Rayan. You get a personal, non-exclusive, non-transferable licence to use the app on devices you own or control.",
      "Beyond that, no one may copy, change, publish, share, sell, rent or use any part of MyCaddy, its code, design, voice recordings or name, for any purpose, without the owner's written permission, except where the law allows. Permission and details: nhrayan@gmail.com.",
      "Course maps include data from OpenStreetMap contributors under the Open Database Licence.",
    ] },
    { h: "8. Price", p: [
      "MyCaddy is free. If paid features are ever offered, the price and terms will be shown clearly before you pay, and nothing will be charged without your agreement.",
    ] },
    { h: "9. Our responsibility to you", p: [
      "We take reasonable care and skill in making MyCaddy. Nothing in these terms takes away any right you have under the Consumer Protection Act 1999 or any other law that cannot be excluded.",
      "Because the app is free and its distances are estimates, and to the extent the law allows, we are not responsible for loss caused by relying on a distance or suggestion without your own judgement, by a phone fault, or by events outside our reasonable control. This does not limit liability for death or personal injury caused by our negligence, or for fraud.",
    ] },
    { h: "10. Changes and ending", p: [
      "We may update these terms. When the meaning changes, the app shows the new version and asks you to accept it before you carry on. The version and date are at the top.",
      "You can stop using MyCaddy at any time and delete your data from Me. We may stop offering the app, or a feature such as group rounds, with notice in the app where we can.",
    ] },
    { h: "11. Law and disputes", p: [
      "These terms are governed by the laws of Malaysia. Please contact us first so we can try to resolve any problem.",
      "If it is not resolved, you may take it to the Tribunal for Consumer Claims Malaysia, where it applies, or to the courts of Malaysia.",
    ] },
    { h: "12. Contact", p: [
      `Maker: ${MAKER}.`,
      `Questions, requests and complaints: ${CONTACT}.`,
    ] },
  ],
};

const TERMS_MS: LegalDoc = {
  title: "Terma Penggunaan",
  version: TERMS_VERSION,
  intro: `Terma ini ialah perjanjian antara anda dengan ${MAKER}, pembuat MyCaddy. Sila baca. Dengan menekan "Saya setuju", anda menerimanya. Jika anda tidak bersetuju, jangan gunakan aplikasi ini.`,
  glance: [
    "Jarak dan nasihat ialah anggaran. Lihat sendiri sebelum bermain.",
    "Siren dan kakitangan kelab diutamakan daripada aplikasi ini.",
    "Anda menyemak Peraturan Tempatan sebelum menggunakannya dalam pertandingan.",
    "Ia percuma, dan hak anda di bawah undang-undang Malaysia kekal.",
  ],
  sections: [
    { h: "1. Apa itu MyCaddy", p: [
      "MyCaddy ialah alat bantu golf di telefon anda. Ia menunjukkan jarak dengan anggaran lebih atau kurang yang jujur, mencadangkan kayu golf berdasarkan pukulan anda sendiri, menyimpan skor dan memberi peringatan keselamatan.",
      "Ia berfungsi tanpa akaun dan tanpa liputan. Hanya pusingan berkumpulan, jawapan dalam talian dan susunan ayat dalam talian yang menggunakan internet, dan semuanya dimatikan sehingga anda menghidupkannya.",
      "MyCaddy ialah prototaip yang masih dibangunkan. Ciri boleh berubah, dan sebahagian data padang ditandakan Komuniti, Maya atau Tiada.",
      "Kedi ini program komputer, bukan orang. Satu-satunya suaranya ialah suara sintetik, dalam bahasa Inggeris dan Melayu, dan tidak meniru sesiapa. Ia boleh tersalah dengar, jadi semak skor apabila ia dibacakan.",
    ] },
    { h: "2. Siapa boleh menggunakannya", p: [
      "Anda boleh menggunakan MyCaddy jika berumur 18 tahun ke atas. Jika di bawah 18 tahun, gunakannya hanya dengan kebenaran ibu bapa atau penjaga, yang menerima terma ini bagi pihak anda.",
      "Anda mesti menggunakannya secara sah dan mematuhi peraturan padang golf tempat anda bermain.",
    ] },
    { h: "3. Jarak, nasihat dan keselamatan", p: [
      "Jarak datang daripada lokasi telefon anda dan peta padang. Kedua-duanya boleh silap. Di bawah pokok atau berhampiran bangunan ralat bertambah, dan aplikasi akan memberitahu anda. Sentiasa lihat sendiri sebelum bermain.",
      "Cadangan kayu golf dan bahaya ialah anggaran daripada pukulan lepas anda. Ia bukan janji tentang apa-apa keputusan. Ramalan dan jawapan dalam talian datang daripada perkhidmatan lain dan boleh silap. Ia bukan nasihat perubatan, undang-undang atau kewangan.",
      "Amaran kilat, panas dan cahaya siang hanyalah peringatan. Ramalan bukan amaran, dan MyCaddy tidak dapat mengesan kilat. Semasa pusingan ia mendengar guruh dan siren sementara mikrofon hidup. Ia boleh terlepas atau tersilap bunyi. Siren kelab, kakitangan padang dan amaran rasmi MetMalaysia sentiasa diutamakan. Apabila anda mendengar guruh atau melihat kilat, hentikan permainan dan berlindung dengan segera.",
      "Jangan gunakan telefon semasa berjalan berhampiran kereta golf, pemain lain atau bahaya, atau dengan cara yang membahayakan diri anda atau orang lain.",
    ] },
    { h: "4. Peraturan Golf", p: [
      "Mod Pertandingan mematuhi Peraturan 4.3a: ia menunjukkan jarak sahaja, tanpa nasihat kayu golf, tanpa data yang ditafsir dan tanpa kecerunan. Jawatankuasa boleh melarang alat pengukur jarak melalui Peraturan Tempatan. Tetapan \"skor sahaja\" kemudian menyembunyikan jarak juga.",
      "Anda, bukan MyCaddy, bertanggungjawab menyemak Peraturan Tempatan dan syarat pertandingan sebelum menggunakan aplikasi di dalamnya. MyCaddy tidak diluluskan atau diperakui oleh The R&A, USGA, Persatuan Golf Malaysia atau mana-mana kelab.",
    ] },
    { h: "5. Data anda", p: [
      "Skor, pukulan, latihan, tetapan dan ID suara anda disimpan secara tersulit di telefon anda. Cara data anda dikendalikan diterangkan dalam Notis Privasi, yang menjadi sebahagian daripada terma ini.",
      "Anda boleh mengeksport data atau memadam semuanya pada bila-bila masa melalui Saya.",
    ] },
    { h: "6. Pusingan berkumpulan", p: [
      "Apabila anda memulakan atau menyertai pusingan berkumpulan, nama yang anda pilih dan rekod skor anda melalui pelayan kumpulan supaya pemain lain dapat melihatnya. Pilih nama samaran jika anda mahu.",
      "Kongsi jemputan hanya dengan orang yang bermain bersama anda. Penganjur meluluskan setiap pemain, dan kumpulan tamat selepas 12 jam.",
      "Anda mesti berumur 18 tahun ke atas untuk meletakkan kumpulan di lobi atau meminta masuk dari lobi. Pemain di situ tidak kami kenali dan identiti mereka tidak disemak. Berjumpalah di rumah kelab atau kaunter permulaan, dan keluar atau keluarkan pemain pada bila-bila masa.",
      "Jangan gunakan pusingan berkumpulan untuk menghantar kandungan kesat atau menyalahi undang-undang, atau mengganggu perkhidmatan.",
    ] },
    { h: "7. Lesen dan pemilikan", p: [
      "MyCaddy, reka bentuk, kod dan teksnya milik Nahid Hasan Rayan. Anda diberi lesen peribadi, tidak eksklusif dan tidak boleh dipindah milik untuk menggunakan aplikasi pada peranti yang anda miliki atau kawal.",
      "Selain itu, tiada sesiapa boleh menyalin, mengubah, menerbitkan, berkongsi, menjual, menyewakan atau menggunakan mana-mana bahagian MyCaddy, kod, reka bentuk, rakaman suara atau namanya, untuk apa-apa tujuan, tanpa kebenaran bertulis pemilik, kecuali yang dibenarkan oleh undang-undang. Kebenaran dan maklumat: nhrayan@gmail.com.",
      "Peta padang mengandungi data penyumbang OpenStreetMap di bawah Lesen Pangkalan Data Terbuka.",
    ] },
    { h: "8. Harga", p: [
      "MyCaddy adalah percuma. Jika ciri berbayar ditawarkan kelak, harga dan syaratnya akan ditunjukkan dengan jelas sebelum anda membayar, dan tiada caj tanpa persetujuan anda.",
    ] },
    { h: "9. Tanggungjawab kami kepada anda", p: [
      "Kami menggunakan kemahiran dan penjagaan yang munasabah dalam membuat MyCaddy. Tiada apa-apa dalam terma ini mengurangkan hak anda di bawah Akta Perlindungan Pengguna 1999 atau undang-undang lain yang tidak boleh dikecualikan.",
      "Oleh sebab aplikasi ini percuma dan jaraknya ialah anggaran, dan setakat yang dibenarkan oleh undang-undang, kami tidak bertanggungjawab atas kerugian akibat bergantung pada jarak atau cadangan tanpa pertimbangan anda sendiri, kerosakan telefon, atau kejadian di luar kawalan munasabah kami. Ini tidak mengehadkan liabiliti bagi kematian atau kecederaan diri akibat kecuaian kami, atau bagi penipuan.",
    ] },
    { h: "10. Perubahan dan penamatan", p: [
      "Kami boleh mengemas kini terma ini. Apabila maksudnya berubah, aplikasi akan menunjukkan versi baharu dan meminta anda menerimanya sebelum meneruskan. Versi dan tarikh ada di bahagian atas.",
      "Anda boleh berhenti menggunakan MyCaddy pada bila-bila masa dan memadam data anda melalui Saya. Kami boleh berhenti menawarkan aplikasi atau sesuatu ciri seperti pusingan berkumpulan, dengan notis dalam aplikasi jika boleh.",
    ] },
    { h: "11. Undang-undang dan pertikaian", p: [
      "Terma ini ditadbir oleh undang-undang Malaysia. Sila hubungi kami dahulu supaya kami boleh cuba menyelesaikan sebarang masalah.",
      "Jika tidak selesai, anda boleh membawanya ke Tribunal Tuntutan Pengguna Malaysia, jika berkenaan, atau ke mahkamah Malaysia.",
    ] },
    { h: "12. Hubungi", p: [
      `Pembuat: ${MAKER}.`,
      `Soalan, permintaan dan aduan: ${CONTACT}.`,
    ] },
  ],
};

const PRIVACY_EN: LegalDoc = {
  title: "Privacy Notice",
  version: PRIVACY_VERSION,
  intro: `This notice is given under section 7 of the Personal Data Protection Act 2010, as amended in 2024. It explains what MyCaddy processes, why, and your rights. The data controller is ${MAKER}.`,
  glance: [
    "No account, no adverts, no tracking.",
    "In a solo round nothing leaves this phone unless you switch it on.",
    "Your voice is turned into words here. No sound is kept.",
    "See, export or delete everything at any time.",
  ],
  sections: [
    { h: "1. The short version", p: [
      "There is no account, no advertising and no analytics. In a solo round nothing leaves your phone unless you switch on the forecast or online answers. Everything you save is encrypted on the phone, and you can export it or delete it at any time.",
    ] },
    { h: "2. What is processed, and why", p: [
      "Scores, putts, penalties, shots, clubs, practice and settings: to keep your scorecard and learn how far you hit each club. Stored encrypted on your phone.",
      "The name or alias you type: to label your scorecard and, in a group round, to show other players who you are.",
      "Past rounds: each card you finish, with the names of the players on it, so you can look back and see your averages. Stored encrypted on your phone.",
      "How you felt (off by default): if you agree, your own ratings of focus, confidence, stress and tiredness, before and after a round. They are never asked for or used during play, never change a score, are never sent, and you can edit or delete each one.",
      "Your location: only while a round is open, to measure distances. It is used and then dropped. It is never stored and never sent.",
      "Your speech: after you tap the microphone, until you switch it off, or while hands-free listens for the caddy's name. During a talk or with hands-free on, the microphone also stays open while the caddy speaks, only to notice \"stop\" and its name. During a round, while the microphone is on, the same sound is checked on the phone for thunder and sirens; none of it is kept, and you can switch this off in Me, Alerts. To find them, the words of the moment are read on the phone and dropped at once; they are not kept or sent. A bar on the screen shows when the microphone is on. Speech becomes text on the phone, by the app's own engine or by the phone's recogniser in on-device mode. No recording is kept. Talk between players that is not meant for the caddy is dropped at once.",
      "What you tell the caddy (memory): notes you ask it to keep, simple facts such as what you like and your goals, words you teach it, questions it could not answer and the answers you teach it, what you ask most, and a written log of the latest 2,000 exchanges, so it can remember and suit you. Words only, never sound. Stored encrypted on your phone. You can see it, delete any part of it, or switch it off.",
      "Calls and messages (off by default): if you turn this on and allow it in the phone's settings, the app notes who called or wrote, in which app and when, only while a round is open. It never reads what a message says. Android gives this kind of access to all notifications at once; the app keeps calls and messages and ignores the rest. The list is stored encrypted on your phone, is never sent, is left out of exports, and is replaced by the next round. You can clear it at any time.",
      "Voice ID (optional): a small set of numbers that describes how you sound, so the caddy knows which golfer is speaking. No recording is kept.",
      "How you say the caddy's name (optional): if you teach it, six short recordings are turned into a small set of numbers on the phone and deleted straight afterwards. The numbers are used only to notice your call, are never sent, are left out of exports, and go when you tap Forget what you learned or Delete everything.",
      "Motion sensors: only in the demo walk, to count steps and read the compass. Not stored.",
      "A photo of a paper scorecard: only when you take or choose one. It is read on your phone, never sent, and the app's copy is deleted when you close that screen. Only the scores you confirm are kept.",
    ] },
    { h: "3. Sensitive personal data", p: [
      "A voice ID is biometric data, which the law treats as sensitive personal data. It is created only after you give explicit agreement for your own voice, it never leaves the phone, and you can delete it at any time in Voice ID or with Delete everything.",
      "Ratings of stress or tiredness say something about how you feel, so they are treated with the same care: only with your agreement, only on this phone.",
      "MyCaddy does not collect health, heart rate or any other body data. When it notices health details, beliefs or passwords in what you say, it does not keep them. It works from a list of words, so please do not rely on it to catch everything.",
    ] },
    { h: "4. Children", p: [
      "MyCaddy is meant for adults. A person under 18 should use it only with a parent or guardian, who gives consent for them. We do not knowingly collect a child's data on any server.",
    ] },
    { h: "5. What leaves the phone, and to whom", p: [
      "Group round (off until you start or join one): your shown name and score events go to the group server, run on Render, and from there to the players in your group. The server keeps them in memory only, with no logs of names or scores, and deletes the group within 24 hours. The server may be located outside Malaysia.",
      "Lobby (off until you open your group to others): any MyCaddy user can then see your shown name, the course, the tee-off time, how many places are left and the kind of round, until the group is full, late or taken off. Looking at the lobby sends only the course's name. Everyone using a group is counted, without a name.",
      "The forecast and online answers (both off by default, and switched on apart from each other): a forecast request sends the golf course's position, not yours, to Open-Meteo. A look-up sends your search words to Wikipedia. Open conversation sends your question and the last few lines of the conversation to a service run on Vercel and passed to OpenRouter with data collection denied. Names of players, contact details, long numbers and positions are taken out first. Your likes and goals are sent only if you also switch on personal online answers. Look-ups and conversation are off in Competition. As with any website, these services can see your internet address. They may be located outside Malaysia.",
      "Online wording (off by default, never in Competition): the club name and its numbers, with no name, location or score, go to a wording service run on Vercel and passed to OpenRouter with data collection denied. These services may be located outside Malaysia.",
      "Share and export: only when you choose to, to the app you pick in the share sheet.",
      "We never sell your data, and we do not share it for advertising.",
    ] },
    { h: "6. Is it compulsory?", p: [
      "Saving your golf data on the phone is needed for scoring. Location is needed for live distances; without it, you can still keep score. Speech, memory, call and message notes, voice ID, group rounds, online answers and online wording are all optional, and the app works without them.",
    ] },
    { h: "7. How long it is kept", p: [
      "Data on your phone stays until you delete it, delete the app, or tap Delete everything, which also destroys the encryption key. Group data on the server is deleted within 24 hours.",
    ] },
    { h: "8. Security", p: [
      "The database on the phone is encrypted, and its key is held in the phone's secure keystore. Network traffic for group rounds is encrypted in transit. The app's data paths are tested for security before each release. No app can promise to be unbreakable: keep a screen lock on your phone, and install MyCaddy only from its own releases page.",
      "If a breach ever affects personal data we hold on a server, we will notify the Personal Data Protection Commissioner within 72 hours, and tell you without undue delay where the law requires.",
    ] },
    { h: "9. Your rights", p: [
      "Access and portability: Me, Export my data, gives you everything in a standard JSON file, including your notes and voice ID numbers. Keep that file safe, because it is not encrypted.",
      "Correction: edit any score, name or setting in the app. Corrected scores keep their history.",
      "Withdrawing consent and deletion: switch off any optional feature, delete a voice ID, or tap Delete everything. Withdrawing does not affect what was done before.",
      "You may limit processing, or ask us to stop processing that is likely to cause you damage or distress, by contacting us. You may also complain to the Personal Data Protection Commissioner of Malaysia.",
    ] },
    { h: "10. Contact", p: [
      `Data controller: ${MAKER}.`,
      `Requests, questions and complaints: ${CONTACT}. Please do not post personal data in a public issue; ask for a private reply instead.`,
    ] },
  ],
};

const PRIVACY_MS: LegalDoc = {
  title: "Notis Privasi",
  version: PRIVACY_VERSION,
  intro: `Notis ini diberikan di bawah seksyen 7 Akta Perlindungan Data Peribadi 2010, seperti yang dipinda pada tahun 2024. Ia menerangkan apa yang diproses oleh MyCaddy, sebabnya, dan hak anda. Pengawal data ialah ${MAKER}.`,
  glance: [
    "Tiada akaun, tiada iklan, tiada penjejakan.",
    "Dalam pusingan seorang diri, tiada apa-apa keluar dari telefon ini melainkan anda menghidupkannya.",
    "Suara anda ditukar menjadi perkataan di sini. Tiada bunyi disimpan.",
    "Lihat, eksport atau padam semuanya pada bila-bila masa.",
  ],
  sections: [
    { h: "1. Ringkasnya", p: [
      "Tiada akaun, tiada iklan dan tiada analitik. Dalam pusingan solo tiada apa-apa keluar dari telefon anda kecuali anda menghidupkan ramalan atau jawapan dalam talian. Semua yang anda simpan disulitkan di telefon, dan anda boleh mengeksport atau memadamnya pada bila-bila masa.",
    ] },
    { h: "2. Apa yang diproses, dan sebabnya", p: [
      "Skor, pukulan putt, penalti, pukulan, kayu golf, latihan dan tetapan: untuk menyimpan kad skor anda dan mempelajari jarak pukulan setiap kayu. Disimpan secara tersulit di telefon anda.",
      "Nama atau nama samaran yang anda taip: untuk melabel kad skor anda dan, dalam pusingan berkumpulan, menunjukkan siapa anda kepada pemain lain.",
      "Pusingan lepas: setiap kad yang anda tamatkan, dengan nama pemain di atasnya, supaya anda boleh lihat semula purata anda. Disimpan secara disulitkan dalam telefon.",
      "Perasaan anda (dimatikan secara lalai): jika anda bersetuju, penilaian anda sendiri tentang fokus, keyakinan, tekanan dan keletihan, sebelum dan selepas pusingan. Ia tidak ditanya atau digunakan semasa bermain, tidak mengubah skor, tidak dihantar, dan anda boleh ubah atau padam setiap satu.",
      "Lokasi anda: hanya semasa pusingan dibuka, untuk mengukur jarak. Ia digunakan lalu dibuang. Ia tidak pernah disimpan dan tidak pernah dihantar.",
      "Pertuturan anda: selepas anda menekan mikrofon, sehingga anda mematikannya, atau semasa bebas tangan mendengar nama kedi. Semasa perbualan atau dengan bebas tangan, mikrofon juga kekal hidup semasa kedi bercakap, hanya untuk mendengar \"stop\" dan namanya. Semasa pusingan, sementara mikrofon hidup, bunyi yang sama diperiksa dalam telefon untuk guruh dan siren; tiada yang disimpan, dan anda boleh mematikannya di Saya, Amaran. Bar di skrin menunjukkan bila mikrofon hidup. Pertuturan ditukar kepada teks di telefon, oleh enjin aplikasi sendiri atau pengecam telefon dalam mod peranti. Tiada rakaman disimpan. Perbualan antara pemain yang bukan untuk kedi dibuang serta-merta.",
      "Apa yang anda beritahu kedi (ingatan): nota yang anda minta disimpan, fakta ringkas seperti kesukaan dan sasaran anda, perkataan yang anda ajar, apa yang paling kerap anda tanya, dan log bertulis 2,000 perbualan terkini, supaya ia ingat dan sesuai dengan anda. Perkataan sahaja, bukan bunyi. Disimpan secara tersulit di telefon anda. Anda boleh melihatnya, memadam mana-mana bahagian, atau mematikannya.",
      "Panggilan dan mesej (dimatikan secara lalai): jika anda menghidupkannya dan membenarkannya dalam tetapan telefon, aplikasi mencatat siapa yang menelefon atau menulis, dalam aplikasi mana dan bila, hanya semasa pusingan dibuka. Ia tidak pernah membaca isi mesej. Android memberi akses ini kepada semua pemberitahuan sekali gus; aplikasi menyimpan panggilan dan mesej sahaja dan mengabaikan yang lain. Senarai itu disimpan secara tersulit di telefon anda, tidak pernah dihantar, tidak dimasukkan dalam eksport, dan diganti oleh pusingan seterusnya. Anda boleh memadamnya pada bila-bila masa.",
      "ID suara (pilihan): satu set nombor kecil yang menerangkan bunyi suara anda, supaya kedi tahu pemain mana yang bercakap. Tiada rakaman disimpan.",
      "Cara anda menyebut nama kedi (pilihan): jika anda mengajarnya, enam rakaman pendek ditukar menjadi satu set nombor kecil di telefon dan terus dipadam. Nombor itu hanya digunakan untuk mengenali panggilan anda, tidak pernah dihantar, tidak disertakan dalam eksport, dan dipadam apabila anda menekan Forget what you learned atau Padam semua.",
      "Penderia gerakan: hanya dalam jalan demo, untuk mengira langkah dan membaca kompas. Tidak disimpan.",
      "Foto kad skor kertas: hanya apabila anda mengambil atau memilihnya. Ia dibaca di telefon anda, tidak pernah dihantar, dan salinan aplikasi dipadam apabila anda menutup skrin itu. Hanya skor yang anda sahkan disimpan.",
    ] },
    { h: "3. Data peribadi sensitif", p: [
      "ID suara ialah data biometrik, yang dianggap oleh undang-undang sebagai data peribadi sensitif. Ia hanya dibuat selepas anda memberi persetujuan nyata bagi suara anda sendiri, ia tidak pernah keluar dari telefon, dan anda boleh memadamnya pada bila-bila masa di ID Suara atau dengan Padam semua.",
      "Penilaian tekanan atau keletihan menunjukkan perasaan anda, jadi ia dijaga sama rapi: hanya dengan persetujuan anda, dan hanya dalam telefon ini.",
      "MyCaddy tidak mengumpul data kesihatan, kadar denyutan jantung atau data tubuh yang lain. Apabila ia mengesan butiran kesihatan, kepercayaan atau kata laluan dalam kata-kata anda, ia tidak menyimpannya. Ia menggunakan senarai perkataan, jadi jangan bergantung kepadanya untuk mengesan semuanya.",
    ] },
    { h: "4. Kanak-kanak", p: [
      "MyCaddy ditujukan untuk orang dewasa. Seseorang di bawah 18 tahun patut menggunakannya hanya bersama ibu bapa atau penjaga, yang memberi persetujuan bagi pihaknya. Kami tidak dengan sengaja mengumpul data kanak-kanak di mana-mana pelayan.",
    ] },
    { h: "5. Apa yang keluar dari telefon, dan kepada siapa", p: [
      "Pusingan berkumpulan (dimatikan sehingga anda memulakan atau menyertainya): nama yang ditunjukkan dan rekod skor anda dihantar ke pelayan kumpulan yang dijalankan di Render, dan dari situ kepada pemain dalam kumpulan anda. Pelayan menyimpannya dalam memori sahaja, tanpa log nama atau skor, dan memadam kumpulan dalam masa 24 jam. Pelayan mungkin terletak di luar Malaysia.",
      "Lobi (dimatikan sehingga anda membuka kumpulan kepada orang lain): mana-mana pengguna MyCaddy boleh melihat nama yang ditunjukkan, padang, masa mula, tempat kosong dan jenis pusingan, sehingga kumpulan penuh, lewat atau dikeluarkan. Melihat lobi hanya menghantar nama padang. Setiap kumpulan dikira tanpa nama.",
      "Ramalan dan jawapan dalam talian (kedua-duanya dimatikan secara lalai, dan dihidupkan berasingan): permintaan ramalan menghantar kedudukan padang golf, bukan kedudukan anda, kepada Open-Meteo. Carian menghantar perkataan carian anda kepada Wikipedia. Perbualan terbuka menghantar soalan anda dan beberapa baris terakhir perbualan ke perkhidmatan di Vercel dan diteruskan kepada OpenRouter dengan pengumpulan data ditolak. Nama pemain, butiran hubungan, nombor panjang dan kedudukan dibuang dahulu. Kesukaan dan sasaran anda dihantar hanya jika anda turut menghidupkan jawapan dalam talian peribadi. Carian dan perbualan dimatikan dalam Pertandingan. Seperti mana-mana laman web, perkhidmatan ini boleh melihat alamat internet anda. Ia mungkin terletak di luar Malaysia.",
      "Susunan ayat dalam talian (dimatikan secara lalai, tidak sekali-kali dalam Pertandingan): nama kayu golf dan nombornya, tanpa nama, lokasi atau skor, dihantar ke perkhidmatan susunan ayat di Vercel dan diteruskan kepada OpenRouter dengan pengumpulan data ditolak. Perkhidmatan ini mungkin terletak di luar Malaysia.",
      "Kongsi dan eksport: hanya apabila anda memilihnya, kepada aplikasi yang anda pilih dalam helaian kongsi.",
      "Kami tidak pernah menjual data anda, dan tidak berkongsinya untuk pengiklanan.",
    ] },
    { h: "6. Adakah ia wajib?", p: [
      "Menyimpan data golf di telefon diperlukan untuk skor. Lokasi diperlukan untuk jarak langsung; tanpanya, anda masih boleh menyimpan skor. Pertuturan, ingatan, nota panggilan dan mesej, ID suara, pusingan berkumpulan, jawapan dalam talian dan susunan ayat dalam talian semuanya pilihan, dan aplikasi berfungsi tanpanya.",
    ] },
    { h: "7. Tempoh simpanan", p: [
      "Data di telefon anda kekal sehingga anda memadamnya, memadam aplikasi, atau menekan Padam semua, yang turut memusnahkan kunci penyulitan. Data kumpulan di pelayan dipadam dalam masa 24 jam.",
    ] },
    { h: "8. Keselamatan", p: [
      "Pangkalan data di telefon disulitkan, dan kuncinya disimpan dalam stor kunci selamat telefon. Trafik rangkaian bagi pusingan berkumpulan disulitkan semasa penghantaran. Laluan data aplikasi diuji dari segi keselamatan sebelum setiap keluaran. Tiada aplikasi boleh menjanjikan ia tidak boleh dipecahkan: pastikan telefon anda berkunci, dan pasang MyCaddy hanya dari halaman keluarannya sendiri.",
      "Jika berlaku pelanggaran yang menjejaskan data peribadi yang kami simpan di pelayan, kami akan memaklumkan Pesuruhjaya Perlindungan Data Peribadi dalam masa 72 jam, dan memberitahu anda tanpa kelewatan yang tidak wajar jika dikehendaki oleh undang-undang.",
    ] },
    { h: "9. Hak anda", p: [
      "Akses dan kebolehpindahan: Saya, Eksport data saya, memberikan semuanya dalam fail JSON standard, termasuk nota dan nombor ID suara anda. Simpan fail itu dengan selamat, kerana ia tidak disulitkan.",
      "Pembetulan: ubah sebarang skor, nama atau tetapan dalam aplikasi. Skor yang dibetulkan mengekalkan sejarahnya.",
      "Menarik balik persetujuan dan pemadaman: matikan mana-mana ciri pilihan, padam ID suara, atau tekan Padam semua. Penarikan balik tidak menjejaskan apa yang telah dilakukan sebelumnya.",
      "Anda boleh mengehadkan pemprosesan, atau meminta kami menghentikan pemprosesan yang mungkin menyebabkan kerosakan atau tekanan kepada anda, dengan menghubungi kami. Anda juga boleh membuat aduan kepada Pesuruhjaya Perlindungan Data Peribadi Malaysia.",
    ] },
    { h: "10. Hubungi", p: [
      `Pengawal data: ${MAKER}.`,
      `Permintaan, soalan dan aduan: ${CONTACT}. Sila jangan siarkan data peribadi dalam isu awam; minta balasan peribadi.`,
    ] },
  ],
};

const DOCS: Record<LegalKind, Record<LegalLang, LegalDoc>> = {
  terms: { en: TERMS_EN, ms: TERMS_MS },
  privacy: { en: PRIVACY_EN, ms: PRIVACY_MS },
};

// NHR: the document to show, in the golfer's language
export function legalDoc(kind: LegalKind, lang: LegalLang): LegalDoc {
  return DOCS[kind][lang];
}

// NHR: what the golfer has accepted, as stored in settings
export interface Accepted {
  terms: string | null;
  privacy: string | null;
  at: number | null;
}

// NHR: true when either document is new or changed since the golfer last accepted it
export function needsAcceptance(a: Accepted): boolean {
  return a.terms !== TERMS_VERSION || a.privacy !== PRIVACY_VERSION;
}

// NHR: the record written when the golfer taps "I agree"
export function acceptNow(now: number): Accepted {
  return { terms: TERMS_VERSION, privacy: PRIVACY_VERSION, at: now };
}

// NHR: plain text of a document, for sharing or a printed copy
export function legalText(kind: LegalKind, lang: LegalLang): string {
  const d = legalDoc(kind, lang);
  return [`${d.title} (${d.version})`, "", ...d.glance.map((x) => `- ${x}`), "", d.intro, ...d.sections.flatMap((s) => ["", s.h, ...s.p])].join("\n");
}
