// NHR - Nahid Hasan Rayan
// about.ts: how the caddy presents itself and the app: who it is, what the app does, what is new in it, why it can be trusted, and what is still open

// NHR: one part of the story; "tell me more" and "yes" go on to the next part
export interface Part {
  id: "intro" | "app" | "different" | "trust" | "inside" | "limits" | "who" | "next" | "supervisor";
  ask: RegExp;
  en: string;
  ms: string;
}

const APP = "(?:(?:this|the|your|my|that|it|mycaddy|my caddy|my caddie) ?(?:golf )?(?:app|application|apps|up|project|system|software|product|thing)?|(?:app|application|project))";
const TO = "(?: (?:to|for) (?:me|us|them|him|her|everyone|everybody|my \\w+|the \\w+|our \\w+|all of us))?";
const re = (x: string): RegExp => new RegExp(`^(?:${x})$`);

// NHR: the story, in the order it is told
export const STORY: Part[] = [
  {
    id: "intro",
    ask: re(`(?:introduce|introduced|introducing|present|introduction of|introduction) ?(?:your ?self|yourselves|you)?${TO}|(?:who|what) (?:exactly )?are you(?: mango)?|(?:describe|explain) your ?self${TO}|tell (?:me|us|them|everyone|the class)(?: \\w+){0,2} about (?:yourself|your self|you)|perkenalkan diri(?: \\w+)?|siapa (?:awak|anda|kamu)`),
    en: "Hello, I'm Mango, your golf caddy. I measure the shot, weigh the trouble, and give you one clear call, with how sure I am. I know the Rules, I learn how far you really hit it, and I do it all on this phone, without the internet. Ask me anything about golf.",
    ms: "Helo, saya Mango, kedi golf anda. Saya ukur jarak, timbang bahaya, dan beri satu cadangan yang jelas. Saya tahu Peraturan, saya belajar jarak sebenar anda, dan semuanya berlaku dalam telefon ini tanpa internet.",
  },
  {
    id: "app",
    ask: re(`(?:explain|describe|summari[sz]e|present|introduce|demonstrate) ${APP}${TO}(?: (?:briefly|quickly|in short|simply))?|(?:tell|teach|talk) (?:me|us|them|to us|to me)?(?: \\w+){0,2} ?about ${APP}|what (?:does|can|do|is|s) ${APP}(?: (?:do|does|about|for|all about))*|what is (?:mycaddy|my caddy|my caddie)|how (?:does |do )?${APP} works?|(?:explain|tell (?:me|us)|show (?:me|us)) how ${APP} works|(?:give (?:me|us) )?(?:an? |the )?(?:(?:short|quick|brief) )?(?:summary|overview|introduction)(?: (?:of|to|about) ${APP})?|what are the (?:main )?features(?: of ${APP})?|(?:terangkan|ceritakan tentang|apa itu) (?:aplikasi|app)(?: ini)?`),
    en: "MyCaddy is a golf caddy you can talk to. It shows how far the pin is, and how far off that could be. It picks a club from your own shots and the real map. It warns you about water, storms and heat, keeps the score by voice, and lets you rehearse a hole with a digital twin of your swing. It works with no signal. Shall I tell you what makes it different?",
    ms: "MyCaddy ialah kedi golf yang boleh anda ajak bercakap. Ia tunjuk jarak ke pin dan berapa jauh ia mungkin tersasar. Ia pilih kayu daripada pukulan anda sendiri. Ia beri amaran tentang air dan ribut, simpan skor dengan suara, dan berfungsi tanpa isyarat. Mahu tahu apa yang istimewa?",
  },
  {
    id: "different",
    ask: re(`(?:what|how|why|tell (?:me|us) (?:what|how|why))(?: (?:makes?|made|is|s|are|so))* (?:${APP}|you)(?: (?:is|so|is so))? ?(?:unique|different|special|innovative|better|new|original|stand out|novel)(?: (?:from|than|to) .+)?|what (?:is|s) (?:so )?(?:unique|different|special|innovative|new|novel|the innovation|the novelty)(?: (?:about|in|of|with) (?:${APP}|you))?|why should (?:i|we|anyone|people) use (?:${APP}|you)|(?:how|why) is it (?:unique|different|innovative|special)|apa (?:yang )?istimewa(?: .+)?`),
    en: "Three things. Many golf apps show one confident number, but I show my doubt, and tell you where every number comes from. The Rules are built into everything I say, so in Competition I can't give advice by accident. And I learn you. Your digital twin plans with your shots, not a professional's. Shall I tell you why you can trust it?",
    ms: "Tiga perkara. Saya tunjuk berapa pasti saya, dan dari mana setiap nombor datang. Peraturan ada dalam setiap ayat saya, jadi tiada nasihat dalam pertandingan. Dan saya belajar daripada pukulan anda sendiri. Mahu tahu kenapa ia boleh dipercayai?",
  },
  {
    id: "trust",
    ask: re(`(?:why|how|can|should|tell (?:me|us) why)(?: (?:is|are|do|should|can|could|i|we|you|people))* (?:${APP}|you|trust)? ?(?:be )?(?:reliable|trusted|trustworthy|accurate|safe to use|trust|dependable|correct)(?: (?:${APP}|you|your (?:numbers|advice|distances)))?|how (?:reliable|accurate|good|trustworthy) (?:is|are) (?:${APP}|you)|(?:is|are) (?:${APP}|you|your (?:numbers|distances|advice)) (?:really |any )?(?:accurate|reliable|good|correct|trustworthy|safe|right)|how (?:were you|was (?:it|${APP})|is ${APP}) tested|kenapa (?:saya )?(?:boleh |patut )?percaya(?: .+)?`),
    en: "Because you can check me. Every distance comes with its margin. Every number I say must match the facts, or it's blocked. More than nine hundred automatic tests run on every change, and they caught every fault that was planted to fool them. One thing is still open: my distances have to be measured on a real course.",
    ms: "Kerana anda boleh semak saya. Setiap jarak ada julatnya. Setiap nombor yang saya sebut mesti sepadan dengan fakta. Lebih sembilan ratus ujian automatik dijalankan bagi setiap perubahan. Satu perkara masih terbuka: jarak saya perlu diukur di padang sebenar.",
  },
  {
    id: "inside",
    ask: re(`how (?:were you|was ${APP}|is ${APP}|are you) (?:built|made|created|developed|programmed)|what (?:technology|tech|technologies|model|ai|stack)(?: \\w+){0,2} (?:do you|does ${APP}|did you|is|are)(?: \\w+){0,3}|how do you (?:think|understand|work|know)(?: \\w+){0,3}|(?:do you|does ${APP}) use (?:ai|artificial intelligence|machine learning)`),
    en: "Everything happens on this phone. A small trained model works out what you mean. An engine written once does the distances, the hazards, the Rules and the flight of the ball. One gate checks every sentence before I say it. Your scores are encrypted, and there's no account.",
    ms: "Semuanya berlaku dalam telefon ini. Satu model kecil memahami maksud anda. Satu enjin mengira jarak, bahaya, Peraturan dan penerbangan bola. Satu pintu menyemak setiap ayat sebelum saya sebut. Skor anda disulitkan, dan tiada akaun.",
  },
  {
    id: "limits",
    ask: re(`what (?:are|is) (?:your|the)(?: (?:app s|main|biggest))? (?:limits?|limitations?|weakness(?:es)?|problems?|flaws?|drawbacks?)(?: of ${APP})?|what (?:can t|can you not|cannot) (?:you|${APP}|do)(?: do)?|what are you (?:bad|not good) at`),
    en: "I can't see your swing or your ball. I've been tested on one phone. My distances still need a real course and a tape measure, and a referee should check how I read the Rules. I'd rather tell you that than pretend.",
    ms: "Saya tidak nampak hayunan atau bola anda. Saya diuji pada satu telefon sahaja. Jarak saya masih perlu diukur di padang sebenar, dan pengadil patut semak cara saya baca Peraturan.",
  },
  {
    id: "next",
    ask: re(`what(?: is| s)? (?:next|the future|coming next)(?: for (?:you|${APP}))|what (?:is|s) the (?:future|roadmap|plan) (?:of|for) ${APP}|what will you (?:do|add|learn) next`),
    en: "First the proof: real golfers, and taped distances on a real course. After that, more courses, and an iPhone version.",
    ms: "Mula-mula bukti: pemain sebenar, dan jarak yang diukur di padang sebenar. Selepas itu, lebih banyak padang, dan versi iPhone.",
  },
  {
    id: "who",
    ask: re(`who (?:is|s) (?:${APP}|it) for|who (?:should|can|would) use (?:${APP}|you)|what problem (?:does|do) (?:${APP}|you) solve|why (?:was|did) (?:${APP}|you|he|nahid)(?: \\w+){0,2} (?:made|built|created|build|make|create)(?: (?:${APP}|you))?`),
    en: "I'm for anyone who plays without a caddie. A phone's position is often five to ten metres out, and that can be a whole club. So I tell you how sure I am, and I keep you inside the Rules.",
    ms: "Saya untuk sesiapa yang bermain tanpa kedi. Kedudukan telefon sering tersasar lima hingga sepuluh meter, dan itu boleh jadi beza satu kayu. Jadi saya beritahu berapa pasti saya.",
  },
  {
    id: "supervisor",
    ask: re(`(?:who (?:is|s|was)|tell (?:me|us) about|do you know)(?: (?:the|this|your|our|his|project|nahid s|my))* (?:supervisor|advisor|professor|(?:(?:prof|professor|dr|doctor) )*(?:h[ae]m+[ie][dt]+[ao]h?|mido|amido)?(?: \\w+)? ?(?:fu ?j[iu] ?ta|fujitsu|fugita|fujita))(?: (?:of|for) ${APP})?|who supervise[sd]? (?:${APP}|you|nahid|this)`),
    en: "Professor Doctor Hamido Fujita supervises the MyCaddy project. Nahid Hasan Rayan designed and built it.",
    ms: "Profesor Doktor Hamido Fujita menyelia projek MyCaddy. Nahid Hasan Rayan yang mereka dan membinanya.",
  },
];

// NHR: "tell me more" after one part goes on with the next of these
const CHAIN: Part["id"][] = ["intro", "app", "different", "trust", "inside", "limits", "next"];
const MORE = /^(?:(?:oh|ah|uh|hey|yes|yeah|yep|sure|ok|okay|please|and|ya|boleh|baik) ?)*(?:(?:tell|give|say)(?: (?:me|us))? (?:some )?more|more|go on|carry on|continue|what else|anything else|go ahead|please|do it|why|lagi|teruskan)?(?: please)?$/;
const lead = /^(?:(?:please|ok|okay|so|now|and|well|mango|can you|could you|would you|will you|i want you to|i want to know|do you want to|let s|just) )+/;

// NHR: the part that is asked for, or null; before is the part told in the last turn
export function storyFor(t: string, before: Part["id"] | null): Part | null {
  const x = t.replace(lead, "").replace(/ (?:please|now|mango|briefly|in detail)$/, "");
  const p = STORY.find((s) => s.ask.test(x));
  if (p) return p;
  if (!before || !t || !MORE.test(t)) return null;
  const i = CHAIN.indexOf(before);
  return i < 0 || i === CHAIN.length - 1 ? null : STORY.find((s) => s.id === CHAIN[i + 1])!;
}
