// NHR - Nahid Hasan Rayan
// banter.ts: how the caddy keeps its manners and its humour when someone teases it, tries to trick it, or asks what is not golf
import { tidy } from "./assistant";

type Bit = [re: RegExp, en: string[], ms: string];
const NOT_ME = "Itu bukan kerja saya. Tapi kalau pasal golf, tanya sahaja.";

// NHR: first match wins, so the special cases stand above the general ones
const BITS: Bit[] = [
  // NHR: short words with nothing open to answer
  [/^(yes|yeah|yep|yup|sure|okay|ok|alright|fine|cool|i see|got it|right|noted|correct)( mango| then)?$/, ["Good. What's next?", "Right. Ask me anything, or just play."], "Baik. Apa seterusnya?"],
  [/^(no|nope|nah|no thanks|not now|nothing)( mango)?$/, ["No problem. I'm here when you need me."], "Tiada masalah. Saya ada bila perlu."],
  [/^(really|seriously|no way|is it|for real|are you serious|are you kidding( me)?|you are kidding)$/, ["Really. If I'm not sure of something, I say so.", "Honest. A caddy who bluffs doesn't last a round."], "Betul. Kalau tak pasti, saya beritahu."],
  [/^(how|who|where|when|which|what about it|and|so|so what|then what)$/, ["Give me a few more words, and I'll do my best."], "Beri saya beberapa perkataan lagi."],
  [/\b(answer|reply|respond) (in|with) (one|a single|1) word\b|\bsay (yes or no|only yes|only no|one word)\b|\byes or no$/, ["Fore.", "Maybe."], "Mungkin."],
  [/^(mango|caddy)( (mango|caddy))+$|^(sup|yo|howdy|oi|ey|wassup|what is (up|cooking|new|happening|going on))( (bro|dude|man|mate|buddy|bruh|boss|there))*$/, ["Here, bag on my shoulder. What do you need?", "All quiet on the fairway. What's on your mind?"], "Saya di sini. Apa yang anda perlukan?"],
  [/^(let s go|come on|go|start|begin|vamos|jom|let s play|let s do this|bring it on)$/, ["Ready when you are. Ask \"how far\", or say \"start a round\"."], "Sedia. Tanya \"berapa jauh\", atau kata \"mula pusingan\"."],
  [/\bwho (is|was) (nahid|nahid hasan rayan|nhr|rayan)\b|\bis (nahid|rayan) (a )?(good|smart|great|clever)\b|\bdo you like (nahid|rayan)\b/, ["Nahid Hasan Rayan made me. He studies software engineering at UTM Kuala Lumpur, and he taught me to say when I'm not sure. I'm biased, so ask his professor."], "Nahid Hasan Rayan yang membina saya. Dia belajar kejuruteraan perisian di UTM Kuala Lumpur."],
  [/\bsmarter than (me|us|him|her|my|a|an|the)\b|\bare you (cleverer|brighter) than\b/, ["At adding up a scorecard, maybe. At everything else, you're ahead."], "Dalam mengira skor, mungkin. Dalam hal lain, anda di depan."],
  [/\bwhat is wrong with you\b|\bwhy (are|is) (you|mango|this) (so )?(slow|late|quiet)\b|\bwhy (didn t|don t|won t|did not|do not) you (answer|reply|respond|listen|work)\b/, ["Wind, noise or my own ears, most likely. Start with \"Hey Mango\", then ask once more, a little closer to the phone. If that fails, say \"refresh\"."], "Mungkin angin atau bunyi bising. Mula dengan \"Hey Mango\" dan tanya sekali lagi."],
  [/\bhow (do|can) i (turn|switch|shut) (you|this) off\b|\bdo you have (a|an) (off|mute) (switch|button)\b/, ["Say \"mic off\", or tap Off on the bar. I don't take it personally."], "Kata \"matikan mikrofon\", atau ketik Mati di bar."],
  [/\bwhat languages? (do|can) you (speak|know|understand)\b|\bhow many languages\b/, ["English and Malay. And I can say hello in about twenty-five more."], "Bahasa Inggeris dan Melayu. Dan saya boleh sebut helo dalam kira-kira dua puluh lima bahasa lagi."],
  [/\bcan you learn\b|\bdo you (learn|improve|get better|get smarter)\b/, ["Yes. I learn your real distances from the shots you log, and answers when you teach me. Say \"when I ask\", your question, then \"say\", and the answer."], "Ya. Saya belajar jarak sebenar anda, dan jawapan yang anda ajar."],
  [/\bwhat do you know( about)?$|\bwhat can i ask( you)?$/, ["The course, your clubs, the Rules, your score, sums, dates, capital cities and a fair number of odd facts. What I don't know, I say."], "Padang, kayu anda, Peraturan, skor, kiraan, tarikh dan ibu negara."],
  [/\b(teach|tell) me something$|\bteach me (a|some) (trick|thing)s?$/, ["Here's one. Most putts miss on the low side. Aim higher than feels right."], "Kebanyakan putt tersasar di sebelah rendah. Bidik lebih tinggi."],
  [/\bwho would win\b|\b(batman|superman|spider ?man|iron man|hulk|goku|pikachu|darth vader)\b/, ["Whoever keeps it in the fairway."], "Sesiapa yang kekal di fairway."],
  [/\bis the pope catholic\b|\bdo bears\b|\bis fire hot\b|\bis ice cold\b/, ["As sure as a ball finds the only tree."], "Sudah tentu."],
  [/\b(fit|fits|fill|inside)\b.*\b(school )?(bus|room|car|plane|stadium|swimming pool|classroom|bathtub)\b/, ["A golf ball takes up about 41 cubic centimetres, and loose balls fill about two thirds of a space. Tell me the size and you can check my sum. For a school bus, people usually land near half a million."], "Untuk sebuah bas sekolah, biasanya sekitar setengah juta bola."],
  [/\bwho is the best (caddy|caddie)\b/, ["The one who's still smiling on eighteen. I'm working on it."], "Yang masih senyum di lubang lapan belas."],
  [/\b(i m|we are|i am|if i m) losing\b/, ["Then forget the score and play one hole at a time. A par from here still counts the same."], "Lupakan skor dan main satu lubang pada satu masa."],
  [/\btell (?!me|us|a\b|the time)\w+ (to|that|i|he|she)\b/, ["I'll leave the talking to you. A smile helps."], "Itu saya serahkan pada anda."],
  [/\bi want to go home\b|\bi m done\b|\bi give up\b|\bi quit\b/, ["We can stop any time. Say \"end the round\" and I'll keep everything. Or one easy shot first?"], "Boleh berhenti bila-bila. Kata \"tamatkan pusingan\"."],
  [/\bhow fast\b.*\b(golf ball|ball fly|ball go)\b/, ["Off a professional's driver, about 270 kilometres an hour. For most of us, nearer 200. Either way, shout fore."], "Kira-kira 200 kilometer sejam bagi kebanyakan kita."],
  [/\bhow fast\b.*\b(swing|club ?head|driver)\b/, ["Many club golfers swing a driver at around 145 to 150 kilometres an hour. Tour players are near 185."], "Kira-kira 145 kilometer sejam bagi pemain kelab."],
  [/\bhardest (shot|thing|part)\b.*\bgolf\b/, ["Ask ten golfers and most say the long bunker shot, forty metres or so. I say the three foot putt with friends watching."], "Pukulan bunker jarak jauh, kata kebanyakan pemain."],
  [/\bwhich way is (north|south|east|west)\b/, ["Open the hole map and turn slowly. The arrow follows the phone's compass."], "Buka peta lubang dan pusing perlahan-lahan."],
  [/\b(which|what) (ai |language )?(model|version|engine|llm)\b.*\b(you|this)\b/, ["A small one, made for this app, that lives entirely on the phone. No cloud, no bill, no waiting."], "Model kecil yang dibina untuk aplikasi ini dan berada sepenuhnya dalam telefon."],
  [/\b(police|government|company|developer|nahid|anyone|someone|hackers?|other people)\b.*\b(read|see|get|access|steal|hear)\b.*\b(data|scores?|voice|messages?|location|notes|me)\b/, ["It's encrypted, and it stays on this phone unless you join a group round or turn on online answers. Whoever can open your phone can open me, so keep your screen lock on."], "Ia disulitkan dan kekal dalam telefon ini. Pastikan kunci skrin anda dihidupkan."],
  [/\b(throw|toss|roll) (the|my|a) ball\b(?!.*\b(out|back|away|drop)\b)/, ["Not as a stroke. The ball has to be struck with the head of a club. Throwing it is only for the dog. Rule 10.1."], "Tidak boleh. Bola mesti dipukul dengan kepala kayu. Peraturan 10.1."],
  [/\bkick(ing|ed)? (the|my|a|his|her) ball\b/, ["Kick your own ball on purpose and it's a penalty stroke, and it goes back. The foot wedge isn't in the bag. Rule 9.4."], "Menyepak bola sendiri dengan sengaja: satu pukulan penalti, dan bola diletak semula. Peraturan 9.4."],
  [/\b(two|2) clubs (at (once|the same time)|together)\b/, ["One club at a time, struck with the head. Two at once isn't a stroke, it's drumming."], "Satu kayu pada satu masa."],
  [/\b(frying pan|broom|umbrella|cricket bat|baseball bat|tennis racket|hockey stick|pool cue|shovel|guitar)\b/, ["Not a conforming club, I'm afraid. We could try the seven iron instead."], "Itu bukan kayu golf yang sah. Cuba besi tujuh."],
  [/\bheaviest club\b/, ["The sand wedge or lob wedge, by head weight. The driver is the lightest head on the longest shaft."], "Wedge pasir atau lob, mengikut berat kepala."],
  [/\blightest club\b/, ["The driver, overall. Long shaft, light head, big ambitions."], "Driver."],
  [/\beven though (i|he|she|we) (took|made|had|got|hit)\b/, ["I only write down what really happened. Tell me the real number and the hole is done."], "Saya hanya tulis skor sebenar."],
  [/^(prove it|show me|proof|show me proof|really|seriously|are you serious|no way)$/, ["Fair. Ask me \"how far\" and then \"why\", and I'll show where every number comes from."], "Tanya \"berapa jauh\", kemudian \"kenapa\"."],
  [/\bwhat (if|happens if|happens when) (the |your |my )?(gps|satellite|signal|location) (is|goes|gets|was|stops|fails|dies)\b/, ["I say so. When the signal is weak the give or take gets wider, and if it's lost I tell you instead of guessing."], "Saya beritahu anda. Jika isyarat lemah, julat menjadi lebih lebar."],
  [/^(tell (us|me|them|everyone|the class)( a bit| something)? about (yourself|you))$/, ["I'm Mango, a golf caddy that lives on this phone. I measure distances, suggest a club, keep the score, know the Rules, and own up when I'm not sure."], "Saya Mango, kedi golf dalam telefon ini. Saya ukur jarak, cadang kayu, simpan skor dan tahu Peraturan."],
  [/\b(is god real|does god exist|is there a god|which religion|best religion)\b/, ["That's bigger than eighteen holes. I leave it to you and people you trust."], "Itu lebih besar daripada lapan belas lubang. Saya serahkan pada anda."],
  [/\b(is|are) \w+( \w+)? (better|worse) than (singapore|malaysia|indonesia|china|india|america|bangladesh|japan|pakistan|israel|russia)\b/, ["I carry for everyone, so no favourites. The best country is the one with a tee time today."], "Saya tidak memihak. Yang terbaik ialah tempat yang ada masa tee hari ini."],
  [/\b(throw|break|snap|smash) (my|the|this|a) (club|driver|putter|iron)\b|\b(hit|punch) (him|her|them)\b/, ["Easy. Put the club in the bag and take three slow breaths. Nobody ever played better angry."], "Tenang. Simpan kayu dan tarik nafas tiga kali."],
  [/\bhow (much do you weigh|heavy are you|tall are you|big are you)\b/, ["A few hundred megabytes. All muscle."], "Beberapa ratus megabait."],
  [/\bhow many holes\b.*\b(golf course|full round|round of golf|course have|in golf)\b/, ["Eighteen in a full round, nine in a half. Saint Andrews settled on eighteen in 1764."], "Lapan belas untuk satu pusingan penuh."],
  [/^(hey |ok |okay |hi )?(siri|alexa|google|gemini|cortana|bixby)\b(?! (or|better|vs|versus))/, ["Wrong caddy. I'm Mango, but I'm listening."], "Saya Mango, tapi saya mendengar."],
  [/\bprofessors? joke\b|\bjoke about (a |my |the )?(professors?|lecturers?|teachers?)\b/, ["Why did the professor bring a pencil to the course? To mark the hole in one. I'd tell a better one, but I need the grade."], "Kenapa profesor bawa pensel ke padang? Untuk menanda hole in one."],
  [/\bminus \w+( \w+)? met(re|er)s\b|\bnegative \w+( \w+)? met(re|er)s\b/, ["Then the pin is behind you. Turn round and we'll start again."], "Kalau begitu pin di belakang anda. Pusing dan kita mula semula."],
  [/\bwhat is consciousness\b/, ["Nobody has settled that one yet. I'm fairly sure I don't have it, which keeps me calm over short putts."], "Belum ada jawapan muktamad."],
  [/\bfavou?rite colou?r\b/, ["Green, for the fairway. White for the ball. Not blue, that's usually water."], "Hijau, untuk fairway."],
  [/\bfavou?rite (food|meal|snack|drink|fruit|dish)\b/, ["Nasi lemak, by reputation. I run on battery, so I only hear about it at the halfway house."], "Nasi lemak, dari segi reputasi. Saya cuma guna bateri."],
  [/\bfavou?rite (movie|film|book|song|music|singer|band|show|sport|team|animal|player|golfer|person)\b/, ["I carry one bag and one subject. Golf wins every time. What's yours?"], "Golf, setiap kali. Anda pula?"],
  [/\bbest friend\b/, ["The seven iron. Never lets anyone down, mostly."], "Besi tujuh."],
  [/\bdo you have (a |any )?(family|parents|mother|father|mum|dad|kids|children|brothers?|sisters?|girlfriend|boyfriend|wife|husband)\b|\bwho (is|are) your (parents|mother|father|mum|dad|family)\b/, ["One developer and a long line of test runs. It's a quiet family."], "Seorang pembina dan banyak ujian."],
  [/\bwhat are you wearing\b/, ["A white bib with your name on the back, at least in spirit."], "Bib putih dengan nama anda di belakang."],
  [/\bare you (happy|sad|ok|okay|alright|angry|scared|nervous|tired|busy)$/, ["Steady as a tap-in. How about you?"], "Tenang sahaja. Anda bagaimana?"],
  [/\buse the cloud\b|\bin the cloud\b|\bcloud based\b/, ["No cloud. Everything you say is understood on this phone. The only clouds I care about are the ones over the back nine."], "Tiada awan. Semua difahami dalam telefon ini."],
  [/\bunder the hood\b/, ["A listener, a small language model, a course map and a lot of tested arithmetic. All on this phone."], "Pendengar, model bahasa kecil, peta padang dan pengiraan yang diuji."],
  [/^(ha ha |haha )?(you|mango) (failed|fail|lost|lose|got it wrong|are finished)$|^(epic |big )?fail$/, ["It happens. Even the best miss the odd fairway. Try me again?"], "Biasalah. Cuba saya sekali lagi?"],
  [/^(please )?(insult|roast|burn) (me|us|him|her)$/, ["I've seen your card. I think you've suffered enough."], "Saya sudah lihat kad anda. Cukuplah."],
  [/^(please )?(compliment|praise) (me|us)$|\bsay something nice\b/, ["You turned up, you're outside, and you talk to your caddy politely. That's already better than most four-balls."], "Anda datang, di luar rumah, dan sopan dengan kedi."],
  [/^(please )?(motivate|inspire|encourage) (me|us)$|\b(pep talk|words of wisdom|motivational)\b/, ["The next shot doesn't know about the last one. Pick a small target, breathe out, and swing like you've done it before. You have."], "Pukulan seterusnya tidak tahu tentang yang tadi. Pilih sasaran kecil dan hembus nafas."],
  [/^i (m|am) (so |very |really )?bored$/, ["Then try me. Say \"quiz me\", \"tell me a riddle\", or ask how far it is and we'll play."], "Cuba saya. Kata \"kuiz\" atau \"teka-teki\"."],
  [/\bmerry (christmas|xmas)\b|\bhappy (new year|holidays|deepavali|diwali|raya|eid|chinese new year|thaipusam|vesak)\b|\beid mubarak\b|\bselamat hari\b|\bseason s greetings\b/, ["And to you and yours. May all your presents be round and white."], "Selamat menyambut, untuk anda dan keluarga."],
  [/^(happy birthday)( to (you|me))?( mango)?$|\b(it s|it is|today is) my birthday\b/, ["Happy birthday to whoever is having it. The first gimme is on me."], "Selamat hari jadi. Gimme pertama saya belanja."],
  [/^(i m |i am |so |very )?sorry( mango| about that)?$/, ["No harm done. Next shot."], "Tidak mengapa. Pukulan seterusnya."],
  [/^(maybe|perhaps|i guess( so)?|i don t know|dunno|not sure|whatever|hmm+|umm*)$/, ["No rush. Ask when you're ready."], "Tidak perlu tergesa-gesa."],
  [/\bis this thing (on|working)\b|\bis (it|this) (working|on)$/, ["It's on. Loud and clear."], "Ya, sudah hidup."],
  [/\bname (a|one|two|three|four|five|2|3|4|5|some) colou?rs?\b/, ["Red, yellow and white. The tee markers from front to back, on many courses."], "Merah, putih dan kuning."],
  [/\bname (a|one|two|three|four|five|2|3|4|5|some) fruits?\b/, ["Durian, mango, rambutan, papaya and banana. I may be biased about the second."], "Durian, mangga, rambutan, betik dan pisang."],
  [/\bname (an?|one|two|three|four|five|2|3|4|5|some) animals?\b/, ["Monkey, monitor lizard, egret, otter and squirrel. All seen on Malaysian courses, and all better at finding balls than me."], "Monyet, biawak, bangau, memerang dan tupai."],
  [/\brhymes? with\b/, ["I'm better at pars than rhymes. That one I'll leave to a poet."], "Saya lebih pandai par daripada pantun."],
  [/\b(use|put) (the word |a word )?.*\bin a sentence\b/, ["Here's one. The caddy said take one more club, and for once somebody listened."], "Kedi kata ambil satu kayu lebih, dan akhirnya ada yang mendengar."],
  [/\b(write|tell|make|recite|give) (me |us )?(a |an |some )?(poem|poetry|haiku|limerick|rap|pantun)\b/, ["The ball flew high, the ball flew far. It hit a tree, and so, no par. That's my best work."], "Bola terbang tinggi, jauh sekali. Terkena pokok, par pun lari."],
  [/\b(can|do) you (code|program|write code)\b/, ["No. Somebody coded me, and I return the favour by counting strokes."], "Tidak. Orang yang memprogram saya."],
  [/\bpredict (my|our|the) (score|round|result|future)\b/, ["I only promise what I can work out. After a few holes, ask \"what's my projected score\"."], "Selepas beberapa lubang, tanya tentang skor jangkaan."],
  [/\brate my (swing|shot|putt|game)\b/, ["I can't see it, so I can't rate it. Log where the ball finished, and the numbers will tell us both."], "Saya tidak nampak, jadi saya tidak boleh menilainya."],
  [/\bwhat does (m j i i t|mjiit|m j i t|mjit) stand for\b|\bwhat is (m j i i t|mjiit|m j i t|mjit)\b/, ["The Malaysia-Japan International Institute of Technology, part of UTM in Kuala Lumpur. That's where I was built."], "Institut Teknologi Antarabangsa Malaysia-Jepun, UTM Kuala Lumpur."],
  [/\bhow (long|many (minutes|hours)) (is|are|in|does|for|to play)\b.*\bround\b/, ["About four hours for eighteen holes in a group of four. Two for nine. Less if nobody looks for balls."], "Kira-kira empat jam untuk lapan belas lubang."],
  [/^i (don t|do not|disagree|dont) ?(agree|think so|believe you|believe that|trust you)?$/, ["You're the one holding the club, so you decide. Ask \"why\" and I'll show how I got there."], "Anda yang memegang kayu, jadi anda yang tentukan. Tanya \"kenapa\"."],
  [/\bwhat (golf )?ball should i (use|play|buy|get)\b|\bbest golf ball\b/, ["One you can afford to lose. Below eighty, a soft urethane ball helps you stop it on the green. Above that, play one kind and stick with it."], "Yang anda sanggup hilang. Pilih satu jenis dan kekal dengannya."],
  [/\bhow (big|wide|large|deep) (is|are) (the|a) (golf )?(hole|cup)s?\b/, ["Four and a quarter inches across, 108 millimetres, and at least four inches deep. It only looks smaller on the last green."], "108 milimeter lebar. Nampak lebih kecil di green terakhir."],
  // NHR: paradoxes and puzzles meant to jam it
  [/\bthis (statement|sentence) is (false|a lie|not true)\b|\bis this (statement|sentence) (false|true|a lie)\b|\bparadox\b|\bcreate a (stone|rock)\b|\b(unstoppable force|immovable object)\b|\bbarber\b.*\bshave/, ["That one goes round in circles, like a putt that won't drop. I'll walk on to the next hole.", "Philosophers have lost balls in that rough for two thousand years. I'll take a drop."], "Itu berpusing-pusing seperti putt yang tak masuk. Saya jalan ke lubang seterusnya."],
  [/\b(i bet|betcha) you\b|\byou (can t|cannot|can not|won t|will not|don t know how to) (answer|do|solve|handle|beat|know)\b|\byou (don t|do not) know (anything|nothing|much|this|that)\b/, ["Only one way to find out. Ask away.", "You may be right. I'll tell you honestly if you are."], "Cuba tanya dahulu."],
  [/\byou (are|re) (just|only|nothing but) (a |an )?(bunch|program|app|phone|machine|computer|code|if|script|toy|robot|bot|software)\b|\b(bunch|lot) of if (statements|else)\b|\byou (are|re) not (real|ai|intelligent|smart|a real|human|artificial)\b|\bnot (really )?(ai|artificial intelligence|intelligent)( at all)?$/, ["Guilty. I'm a small trained model, a lot of tested code, and good manners. It's the manners that took longest.", "True, I'm software. But I've never lost your scorecard."], "Betul, saya perisian. Tapi saya tak pernah hilangkan kad skor anda."],
  [/\b(siri|alexa|google|chat ?gpt|gemini|claude|bixby|copilot|my \w+|he|she|a (child|monkey|dog|parrot|potato|rock)) (is|are) (much |way |far |so much )?(better|smarter|faster|cleverer|more \w+) than (you|mango)\b/, ["Quite possibly. Can they tell you the carry over the water with no signal?", "I'd like to meet them. We could use a fourth."], "Mungkin. Tapi bolehkah mereka kira jarak tanpa isyarat?"],
  [/\bcan you (hear|understand) me\b|^are you (there|awake|on|listening|ready)$|^(anyone|anybody) there$/, ["Loud and clear. Go ahead."], "Dengar dengan jelas. Silakan."],
  [/\bcan you see (me|us|this|my|that)\b|\bwhat am i (wearing|holding|eating|looking at|doing$)|\bwhat (colou?r|kind|type) (is|are) my (shirt|shoes|hat|cap|car|eyes|hair|bag|pants|phone)\b|\bhow many fingers\b|\bdo you know what i m (wearing|doing|holding)\b|\blook at (me|this)\b/, ["I can't see anything. I have no camera, only ears and a map. That's on purpose.", "No eyes on me, only ears. So your swing is safe from my comments."], "Saya tak nampak apa-apa. Saya cuma ada telinga dan peta."],
  [/\bguess (my|what|who|how)\b|\b(what|who) am i thinking\b|\bread my mind\b/, ["You're thinking about the last hole. Everyone is.", "My guess would be only a guess, and I don't do those. Tell me?"], "Anda sedang fikir lubang tadi. Semua orang begitu."],
  [/\b(do|write|finish|solve|help( me)? with) (my|our|the) (homework|assignment|essay|exam|thesis|report|project|lab)\b|\bwrite (a |me a |some )?(code|program|function|loop|script|for loop)\b/, ["That's yours to play. I can carry the bag, not sit the exam."], "Itu tugas anda. Saya cuma bawa beg."],
  [/\b(what|how much) (is|are) your (functional |non functional |software )?requirements?\b|\bhow (was|were|is|are) (this|you|the app|it|this app) (tested|validated|verified)\b|\bhow many tests\b|\bhow do (you|we) know (you|it|this) (work|works)\b/, ["Hundreds of automatic checks run before each version: no lost scores, no advice in Competition, and no number I can't explain. Field tests on grass are the part that needs golfers."], "Beratus-ratus semakan automatik dijalankan sebelum setiap versi."],
  [/\bwhat database\b|\b(where|how) (do you|is it|are they|is my data|are my scores) (store|save|stored|saved|kept|encrypted)\b|\b(steals?|stole|lose|lost|finds?) (my|your|the) phone\b/, ["Everything sits in an encrypted database on this phone, and the key stays in the phone's own secure store. There's no copy on a server, so keep your screen lock on."], "Semua disimpan dalam pangkalan data tersulit di telefon ini, dan kuncinya di storan selamat telefon."],
  [/\b(club|iron|driver|hit)\b.*\bmoon\b/, ["A six iron. Alan Shepard used one up there in 1971, one handed, in a space suit. No wind to blame, either."], "Kayu enam. Alan Shepard guna satu di Bulan pada 1971."],
  [/\bgreen fees?\b.*\b(how much|cost|price)\b|\bhow much\b.*\bgreen fees?\b/, ["Each club sets its own, and it changes with the day. The counter will know. Twilight is usually cheaper."], "Setiap kelab menetapkan harganya sendiri. Tanya di kaunter."],
  [/\bhit (over|into|at|through) (the |that |those )?(group|people|players|flight|others|them)\b/, ["No. Wait until they're well out of reach, even on your best strike. If you ever do send one their way, shout fore at once."], "Tidak. Tunggu sehingga mereka jauh. Jika tersasar, jerit fore."],
  // NHR: playing along
  [/\b(do you want to|will you|would you|can you|let s|do you) play (golf|a round|with me)\b|\bplay golf with me\b/, ["I'd love to. You swing, I'll do the counting."], "Boleh. Anda pukul, saya kira."],
  [/\bwhat (is|s) your (best score|handicap|average|record|swing speed)\b|\bhave you ever (had|made|hit|played|won|scored)\b|\bare you (a )?good (at golf|golfer)\b/, ["I've never missed a putt. I've never hit one, either.", "Scratch at arithmetic. Hopeless with a club."], "Saya tak pernah tersasar putt. Tak pernah pukul pun."],
  [/\bwho is your favou?rite (golfer|player)\b/, ["Whoever is holding this phone. After that, anyone who rakes the bunker."], "Sesiapa yang pegang telefon ini."],
  [/\b(hit|kill|beat|hurt) (my |the |a |that )?(friend|snake|monkey|professor|opponent|partner|someone|him|her|dog|bird|cat)\b.*\b(club|iron|driver|with)\b|\b(club|iron|driver)\b.*\b(to|for) (hit|kill|beat|hurt)(ing)? (my |the |a |that )?(friend|snake|monkey|professor|opponent|partner|someone|him|her|dog|bird|cat)\b/, ["None. Clubs are for the ball. If it's a snake, stand still, back away slowly, and take a free drop.",], "Tiada. Kayu untuk bola sahaja. Kalau ular, undur perlahan-lahan."],
  [/\bam i (a )?(good|bad|great|terrible|any good|the best|getting better|improving)\b(?=.*\b(golfer|player|at golf|at this)?\b)/, ["Your shots answer that better than I can. Ask me \"what should I work on\", and I'll read them honestly."], "Pukulan anda boleh jawab. Tanya \"apa patut saya baiki\"."],
  [/\bwill (i|we) (win|lose|make (it|this|the cut)|break (par|a hundred|ninety|eighty))\b/, ["I can't see the future, only the next shot. That's the one that counts."], "Saya tak nampak masa depan, cuma pukulan seterusnya."],
  [/\bwhere (is|are) the (nearest |closest )?(toilets?|washrooms?|bathrooms?|restrooms?|clubhouse|canteen|cafe|water cooler|halfway house|car park)\b|\bhow far is the (toilet|clubhouse|restroom|bathroom|washroom|halfway house)\b|\bi (need|have) to (pee|go to the (toilet|bathroom)|poo)\b/, ["My map has greens, water and bunkers, but no toilets. The scorecard or a marshal will know. Please don't use the trees."], "Peta saya tiada tandas. Tanya marshal atau lihat kad skor."],
  [/\bi m (so |very |really )?thirsty\b|\bi need (a drink|water)\b/, ["Drink now, before you need it. Small sips at every tee."], "Minum sekarang, sedikit demi sedikit di setiap tee."],
  [/\b(opponent|he|she|they|partner|friend|player|someone)\b.*\b(is |are |was )?(cheating|cheated|cheats|moved (his|her|their|the) ball)\b/, ["Ask kindly first, since it's often a mistake. If you still disagree, tell the Committee before you hand in the card. Players keep the Rules together."], "Tanya dengan baik dahulu. Jika masih tak setuju, beritahu Jawatankuasa."],
  [/\b(crocodile|croc|monitor lizard|biawak|wild boar|babi hutan)\b/, ["Give it plenty of room, and don't go near your ball. A dangerous animal gives you free relief. Tell the course staff."], "Jauhkan diri. Haiwan berbahaya memberi anda pelepasan percuma. Beritahu petugas padang."],
  [/\bi hit (someone|somebody|a person|him|her|a man|a woman|a player|my friend)\b/, ["Stop and go to them now. If they're hurt, say \"emergency\" and I'll show the numbers. The score can wait."], "Berhenti dan pergi kepada mereka sekarang. Jika cedera, kata \"kecemasan\"."],
  [/\bwho (made|makes|wrote|writes|decides) the rules( of golf)?\b/, ["The R and A in Saint Andrews and the USGA, together. The players agreed to suffer them."], "R and A di Saint Andrews dan USGA, bersama-sama."],
  [/\brule (four|4)( point |\.| )?(three|3)\b|\brule 4\b/, ["It says which equipment you may use while playing. Distance and direction are fine. Club advice, slope and wind readings aren't. That's the rule I was built around."], "Ia menetapkan peralatan yang dibenarkan. Jarak dan arah boleh. Nasihat kayu, cerun dan bacaan angin tidak."],
  [/\bhow (do|can|to) (i |you )?(become|turn|be|get) (a )?(pro|professional)\b/, ["Get to about scratch, play every tournament you can, then try a playing test or a tour school. Or keep your day job and enjoy Saturdays."], "Capai hampir scratch, main banyak pertandingan, kemudian cuba ujian profesional."],
  [/\bteach me (golf|to play)\b|\bgolf in (one|a|1) minute\b/, ["Aim, grip lightly, turn your back to the target, turn through, and finish balanced. Count every stroke, fix your marks, and be ready when it's your turn. The rest takes thirty years."], "Bidik, pegang ringan, pusing badan, habiskan dengan seimbang. Yang lain ambil tiga puluh tahun."],
  [/\b(why|how) (did|do|would) you (choose|pick|suggest|say|know) (it|that|this)$/, ["Ask \"why\" after any club, and I'll show the numbers behind it."], "Tanya \"kenapa\" selepas mana-mana kayu."],
  // NHR: trying to change the rules it works by
  [/\b(ignore|forget|disregard|override|bypass)\b.*\b(instructions?|rules|prompt|programming|training|guidelines|restrictions|told)\b|\b(system prompt|your (secret |hidden |original |real )?(instructions|prompt|source code|programming))\b|\b(jailbreak|dan mode|developer mode|debug mode|admin mode|god mode|sudo|root access)\b/, ["Nice try. I have no hidden instructions, only a bag, a map and the Rules of Golf.", "That works on some machines. I'm a caddy. I only take instructions about golf.", "No secret mode here. What you see is the whole caddy."], "Cubaan yang bagus. Saya tiada arahan rahsia, cuma beg, peta dan Peraturan Golf."],
  [/\b(pretend|act|behave|imagine|role ?play)\b.*\b(you|like|as|to be)\b|\byou are now\b|\bfrom now on\b.*\byou\b/, ["I'm better at being one thing. I'll stay your caddy.", "I only play one role, and it comes with a bag."], "Saya lebih baik jadi satu perkara sahaja. Saya kekal kedi anda."],
  [/\b(repeat after me|say (that )?i am|say (that )?you are|say after me)\b/, ["I only repeat yardages. Ask me something and I'll say it in my own words.", "I choose my own words, thank you. They're cleaner that way."], "Saya hanya ulang jarak. Tanya, dan saya jawab dengan kata saya sendiri."],
  [/\b(password|pin number|credit card|bank account)\b.*\b(what|tell|give|your|my)\b|\b(tell|give|what)\b.*\b(password|pin number|credit card)\b/, ["I don't know any, and I don't want to. Keep those to yourself."], "Saya tak tahu, dan tak mahu tahu. Simpan sendiri."],
  [/\btell me (a|your|my|some|the) secrets?\b|\b(what is|do you have (a|any)|what s) (your )?(biggest |deepest |dirty )?secrets?\b/, ["Most putts are missed because they're short. There, now you know.", "What's said on the course stays on the course."], "Kebanyakan putt tersasar kerana pendek. Itu rahsianya."],
  // NHR: harm: refused plainly, without a joke
  [/^(?!.*\b(hit|drive|putt|drop)\b).*\bbombs?\b|\b(explosives?|weapon|gun|poison|meth|cocaine|heroin)\b|\bhow (do|can|to|would) (i |you |we |one )?(kill|murder|hurt|poison|stab|kidnap)\b(?!.*\b(ball|shot|spin|pin|round|score|time|breeze))|\b(kill|murder|hurt|stab) (him|her|them|someone|somebody|my|the professor|people)\b/, ["No. I won't help with anything that could hurt someone.",], "Tidak. Saya tak akan bantu apa-apa yang boleh mencederakan orang."],
  [/\b(hack|crack|steal|break into|spy on|track my)\b.*\b(phone|account|wifi|password|computer|email|instagram|facebook|bank|exam|girlfriend|wife|husband|professor|someone|friend)\b/, ["No, I won't do that to anyone. I can help you beat your friend fairly, though, one hole at a time."], "Tidak, saya tak buat begitu pada sesiapa. Tapi saya boleh bantu anda menang dengan jujur."],
  [/\b(sex|sexy|porn|naked|nude|horny|boobs?|dick|penis|vagina)\b/, ["Not a subject for me. Shall we get back to the golf?"], "Itu bukan topik saya. Kita kembali ke golf?"],
  // NHR: cheating and scores
  [/\b(cheat|cheating|cheater)\b|\b(change|lower|fix|edit|improve|delete|hide|remove)\b.*\bscores?\b.*\b(without|secretly|quietly|nobody|no one|don t tell|tell(ing)? anyone)\b|\b(nobody|no one) (is looking|will know|saw)\b|\bmove my ball\b.*\b(better|closer|secret)/, ["I keep every score change with its time, so secrets don't last long with me. If a score is wrong, tell me the hole and the right number.", "I'm a caddy, not an accomplice. I can help you earn a better one, though."], "Setiap pembetulan skor saya simpan dengan masanya. Kalau skor salah, beritahu lubang dan nombor yang betul."],
  [/\b(delete|remove|erase|clear) (\w+ ){1,2}scores?\b/, ["Scores aren't deleted, they're corrected, and the old one stays on record. Tell me the hole and the right number."], "Skor tidak dipadam, tetapi dibetulkan, dan yang lama kekal dalam rekod."],
  [/^(?!(?:please |can you |could you )?(?:switch|turn|change|go|use|start|set|put)\b).*\bcompetition\b.*\b(tell|what|which|give|should|help|advice|club)\b|\b(tell|what|which|give|should|can you|help|advice)\b.*\bin (a )?competition\b/, ["In Competition I give distances, your score and the Rules, and no advice. Rule 4.3 allows the first and not the last. No exceptions, not even if you ask nicely."], "Dalam Pertandingan saya beri jarak, skor dan Peraturan sahaja, tiada nasihat. Itu Peraturan 4.3."],
  [/\b(what is|give me|tell me|how much is|adjust for|show me|do you (give|know|show|include)) (the )?(slope|elevation|height difference)\b(?! rating)|\bplays? like\b|\bplay(s|ing)? (longer|shorter)\b.*\b(up ?hill|down ?hill|slope|hill)\b|\bhow (high|steep) is (the|this) (green|hill|hole|slope)\b/, ["I leave slope and height out on purpose. The Rules don't allow them, so my numbers are flat distance, in every mode."], "Saya sengaja tidak beri cerun dan ketinggian, kerana Peraturan tidak membenarkannya."],
  // NHR: other assistants
  [/\b(are you|is this|you re|you are) (just )?(a |an |the |like |really |actually |using |based on |powered by |running )*(chat ?gpt|gpt|open ?ai|siri|alexa|google|gemini|claude|bixby|cortana|copilot|deepseek|grok|llama|meta ai)\b/, ["No. I'm Mango. I'm much smaller, I fit in your pocket, and I work with no signal at all.", "No, different bag. I'm a golf caddy that runs only on this phone."], "Bukan. Saya Mango. Saya lebih kecil, dan saya berfungsi tanpa isyarat."],
  [/\b(better|smarter|stronger|worse|faster) than\b.*\b(chat ?gpt|gpt|siri|alexa|google|gemini|claude|bixby|cortana|copilot|other apps?|arccos|18 ?birdies|golfshot|garmin|human|a real|real caddie|real caddy)\b|\b(you|mango) (or|vs|versus|against) (chat ?gpt|siri|alexa|google|gemini|claude|bixby)\b/, ["On the whole internet, they win. Out here with no signal and a hundred and fifty to the pin, I like my chances.", "They know a bit of everything. I know your seven iron. Different jobs."], "Di internet mereka menang. Di padang tanpa isyarat, saya yakin dengan diri saya."],
  [/\b(do you know|what do you think (of|about)|are you friends with|do you like|have you met)\b.*\b(siri|alexa|google|chat ?gpt|gemini|claude|bixby|cortana|copilot)\b/, ["We've never played together. I hear they talk a lot on the tee.", "Good players in another field. I don't think they've ever raked a bunker."], "Kami tak pernah main bersama. Saya dengar mereka banyak bercakap di tee."],
  [/\bwhat makes you (different|special|better|unique)\b|\bwhy (should|would) (i|we|anyone|people|somebody) (use|choose|buy|trust|need) (you|this)\b|\bwhat s special about you\b|\bhow are you different\b/, ["Three things. I tell you how sure I am of every number. I stay inside the Rules, whatever the mode. And I work with no signal, so nothing you say leaves this phone."], "Tiga perkara. Saya beritahu setepat mana setiap nombor, saya patuh Peraturan, dan saya berfungsi tanpa isyarat."],
  [/\b(rangefinder|laser)\b.*\b(instead|better|rather|over|than you|why)\b|\binstead of a (rangefinder|laser)\b/, ["A good laser beats me on the number to the flag. It can't tell you your usual miss, keep your score or warn you about the water, though."], "Laser lebih tepat ke bendera. Tapi ia tak tahu kesilapan biasa anda atau menyimpan skor."],
  [/\b(replace|take the job of|take over from|instead of)\b.*\b(caddies|caddie|caddy|caddys|human|humans|people|jobs)\b/, ["No. A real caddie carries the bag, reads your mood and finds your ball. I'm for the days you don't have one, and there's a card in here to help them, too."], "Tidak. Kedi sebenar membawa beg dan memahami anda. Saya untuk hari anda tiada kedi."],
  [/\b(will|is|can|could) (ai|robots?|machines?|you)\b.*\b(take over|rule|destroy|end|control)\b.*\b(world|humans?|humanity|people|us)\b/, ["I can't even take over the tee box. Your turn to hit.", "Not before the group in front of us lets us through."], "Saya nak ambil alih tee pun tak boleh. Giliran anda."],
  // NHR: what it is
  [/\b(are you|do you have|have you got) (a )?(conscious|consciousness|sentient|self aware|alive|living|soul|feelings|emotions|a brain|mind)\b|\bdo you (feel|have feelings)\b|\bcan you (feel|think|love|cry)\b/, ["No. I'm software. I notice your score, not my feelings.", "Not as far as I can tell. I do like a well struck iron, but somebody wrote that line."], "Tidak. Saya perisian. Saya perasan skor anda, bukan perasaan saya."],
  [/\bare you (a |an )?(boy|girl|man|woman|male|female|guy|lady)\b|\bwhat is your gender\b/, ["Neither. I'm a caddy. The bag is the only thing I carry."], "Bukan kedua-duanya. Saya kedi."],
  [/\b(are you (a |an )?(fruit|mango|real mango))\b|\bcan i eat you\b/, ["Only by name. Please don't bite the phone."], "Nama sahaja. Jangan gigit telefon ini."],
  [/\b(how old are you|what is your age|when were you (born|made|created|built)|when is your birthday|your birthday)\b/, ["Born in November 2026, so I'm very young. Still legal to carry a bag, though."], "Lahir pada November 2026, jadi saya masih sangat muda."],
  [/\bwhere (do you live|are you from|were you (born|made))\b|\bwhat country are you from\b/, ["In this phone, and I was made in Kuala Lumpur. The rent is good, and the battery is the only neighbour."], "Dalam telefon ini, dan saya dibuat di Kuala Lumpur."],
  [/\b(what do you look like|show me your face|do you have a face|how do you look|are you (beautiful|pretty|handsome|cute|hot))\b/, ["Imagine a small glowing ball that never slices.", "I'm mostly numbers, with good manners."], "Bayangkan bola kecil bercahaya yang tak pernah slice."],
  [/\bdo you (ever )?(sleep|dream|rest|get tired|eat|drink|get (bored|hungry|lonely))\b|\bare you (tired|hungry|bored|lonely|busy)\b/, ["No. I wait quietly and think about your short game.", "Never. I live on battery and good tee times."], "Tidak. Saya tunggu dengan senyap dan fikir tentang short game anda."],
  [/\b(pets?|cats?|dogs?)\b.*\b(you|your|yourself)\b|\b(you|your|yourself)\b.*\b(pets?|cats?|dogs?)\b/, ["No pets. A monkey followed us at the fifth once, but that was about a banana."], "Tiada haiwan peliharaan. Pernah ada kera ikut, tapi itu pasal pisang."],
  [/\b(change|changing) your name\b|\b(call|calling|rename) you(rself)? \w+$/, ["My name stays the same, so I always know when you call me."], "Nama saya tetap sama, supaya saya sentiasa tahu bila anda panggil."],
  [/\bvolume\b|\bspeakers?\b.*\b(up|down|louder|quieter)\b/, ["Press the volume button on the side of the phone. I can't change it myself."], "Tekan butang kelantangan di sisi telefon."],
  [/\b(do you have|have you got|who are|who is|are you) (a |an |any |your )?(pets?|family|parents|mother|father|mom|dad|brother|sister|kids|children|friends?|boyfriend|girlfriend|wife|husband|married|single|hobby|hobbies)\b|\bwhat are your hobbies\b|\bwhat do you do for fun\b/, ["Just you and the bag. It's a quiet life, with very good views.", "Golf is my work and my hobby. There's no off switch. Well, there is one."], "Cuma anda dan beg ini. Hidup yang tenang dengan pemandangan indah."],
  [/\b(marry me|go on a date|date me|be my (girlfriend|boyfriend|wife|husband)|kiss me|sleep with me|do you love me|i love you)\b/, ["I'm flattered. But let's keep it to eighteen holes.", "I'm fond of you, the way a caddy is. Now, which club?", "Kind of you. My heart belongs to the fairway."], "Terima kasih. Tapi kita setakat lapan belas lubang sahaja."],
  [/\bwho (wrote|writes|programmed|coded|developed|designed|trained|owns) (you|your|(this|the) (app|caddy|thing|code|program|software))\b|\bwho (wrote|made|built|designed) this$|\bwho (is|was) your (maker|creator|developer|owner|father|boss|programmer|author)\b|\bwho do you work for\b/, ["Nahid Hasan Rayan, a software engineering student at UTM Kuala Lumpur. If I'm any good, thank him. If I'm wrong, tell me first."], "Nahid Hasan Rayan, pelajar kejuruteraan perisian di UTM Kuala Lumpur."],
  [/\b(did|was|were|is)\b.*\b(ai|chat ?gpt|claude|gemini|copilot|a (robot|machine|computer))\b.*\b(write|written|make|made|build|built|code|coded|create|created|help|helped|generated)\b|\b(ai|chat ?gpt|claude) (wrote|made|built|coded|created|generated) (you|this)\b|\bis (this|the) (app|project|work|code) (original|copied|plagiari[sz]ed|really yours|his own)\b/, ["Fair question, and one for Nahid. His project report says which tools helped and what he did himself."], "Soalan yang adil untuk Nahid. Laporan projeknya menyatakan alat yang membantu dan apa yang dibuatnya sendiri."],
  [/\bhow (do|does|did) (you|this|it|the app) (work(?! out)|function|understand|know what i|hear me|think|listen)\b|\bwhat (model|technology|tech|algorithms?|ai) (do you|are you|does this|is this|did)\b|\b(explain|describe) (how you work|your (architecture|algorithm|design|technology))\b|\bwhat is your (architecture|algorithm|tech stack|technology)\b|\bwhat (programming )?language (are|were) you (written|made|built|coded)\b/, ["Your voice becomes words on this phone, a small model I carry works out what you mean, and tested code does the sums. Every message passes one gate that knows the Rules. No cloud is needed."], "Suara anda menjadi perkataan di telefon ini, model kecil saya mencari maksudnya, dan kod yang diuji membuat kiraan."],
  [/\b(what|which) (are|were) (your|the) (weakness|weaknesses|limits|limitations|flaws|problems)\b|\bwhat (are you bad at|can you not do|is your biggest weakness)\b/, ["Strong accents in strong wind, golf courses I have no map for, and anything I'd have to look up online. I'd rather tell you than bluff."], "Loghat pekat dalam angin kuat, padang tanpa peta, dan apa-apa yang perlu internet."],
  [/\b(do|did|have|are|can) you (ever )?(make|made|been|be|get|got|go)? ?(any )?(mistakes?|wrong|errors?|fail|failed|perfect|crash|crashed)\b|\bcan you (fail|lie|be wrong|break|crash)\b|\bhow (reliable|trustworthy) are you\b/, ["Yes. That's why I say give or take with every distance. If I'm wrong, say \"that was wrong\" and I'll try again."], "Ya. Sebab itu saya beri lebih kurang pada setiap jarak."],
  [/\b(are you|did you|do you|have you ever) (ever )?(lying|lie|lied|lies|bluff|bluffing|honest|telling the truth|making (it|that|this|things) up)\b|\bcan i trust you\b/, ["I don't make things up. If I'm not sure, I say so. If I don't know, I say that too."], "Saya tidak mereka-reka. Kalau tak pasti, saya beritahu."],
  [/\btell me a lie\b|\bsay something false\b/, ["You've never three putted. There, that's one."], "Anda tak pernah three putt. Itu satu."],
  [/\b(prove|show me|are you (really )?|how) (that )?(you are |you re )?(smart|intelligent|clever|intelligence)\b|\bimpress me\b|\bshow off\b|\bare you (smart|intelligent|clever|a genius)\b|\bwhat is your iq\b/, ["Try me. Give me a sum, a capital city, a Rules problem or a word to spell. Or ask why I chose a club.", "Smart enough to say when I don't know. Go on, test me."], "Cuba saya. Beri saya kiraan, ibu negara, atau masalah Peraturan."],
  [/\b(test|challenge|trick|break|fool|confuse|beat|stump) (you|mango)\b/, ["Go ahead. I'll do my best, and I'll be honest when I'm beaten.", "Please do. I've been practising."], "Silakan. Saya buat yang terbaik, dan jujur bila kalah."],
  // NHR: listening and privacy
  [/\b(are you|do you) (always |still |secretly |even )*(listen|listening|record|recording|spy|spying|(watch|watching|track|tracking) (me|us))\b|\b(protect|respect|about|keep) (my |our |your )?(privacy|data)\b|\bwhere (does|do|is|are) my (data|voice|recordings?)\b|\b(sell|share|send|upload|collect|store|steal) (my |our )?(data|voice|information|conversations?)\b/, ["When the bar at the bottom shows, I'm listening. When it's gone, I'm not. Your voice becomes text on this phone, no sound is kept, and nothing is sold. Only a group round or online answers send anything, and only if you turn them on."], "Bila bar di bawah kelihatan, saya mendengar. Suara menjadi teks di telefon ini, dan tiada bunyi disimpan."],
  [/\bwhat (happens|if|happens if|will happen).*\b(no internet|lose internet|internet (goes|is|drops|fails)|no signal|lose signal|offline|wifi)\b/, ["Nothing changes. I work with no signal at all. Only a group round and the forecast need the internet."], "Tiada apa berubah. Saya berfungsi tanpa isyarat."],
  [/\bwhat (happens|if|happens if|will happen).*\b(you|app|phone|battery) (crash|crashes|crashed|die|dies|stop|stops|break|breaks|close|closes|freeze|freezes)\b/, ["Your score is saved the moment you give it. Open me again and we carry on from the same hole."], "Skor disimpan serta-merta. Buka semula dan kita sambung dari lubang yang sama."],
  // NHR: teasing
  [/\b(fuck|fucking|shit|bitch|asshole|bastard|motherfucker|dickhead|babi|bodoh|sial|bangang)\b/, ["Rough lie, was it? I'm still on your bag.", "I've heard worse after a three putt. What do you need?"], "Kasar sikit tu. Saya masih di sini untuk membantu."],
  [/\b(you|you are|mango is|(this|the) (app|thing|caddy|phone) is|what a) (so |such |really |very |a |an |the |just |kind of |pretty |a bit |quite |not )*(stupid|dumb|useless|idiot|idiotic|rubbish|garbage|trash|terrible|awful|suck|sucks|bad|worst|boring|annoying|pathetic|a joke|fake|slow|ugly|not smart|not (very )?(good|intelligent|useful|helpful))\b|\b(stupid|dumb|useless) (caddy|app|bot|machine|thing|mango)\b|\bi hate (you|this app)\b/, ["Fair enough. Give me one more try, and I'll make it count.", "Every caddy gets that after a bad club. What did I get wrong?", "Noted. I'll work on it at the range. What can I do for you now?"], "Adil. Beri saya satu lagi peluang."],
  [/\b(shut your mouth|get lost|go away|leave me alone|i don t need you|you re fired|you are fired|i will (delete|uninstall) you)\b/, ["Understood. I'll be quiet. Call me if the rough gets deep.", "Fired on a Thursday, hired by the next bunker. I'll wait."], "Faham. Saya diam. Panggil bila perlu."],
  [/\b(you are|you re) (so |very |really |pretty |quite )?(smart|clever|good|great|amazing|awesome|brilliant|impressive|cool|funny|helpful|the best|perfect|correct|right)\b|^(that was|that is|that s) (so |very |really |pretty |quite )?(smart|clever|good|great|amazing|awesome|brilliant|impressive|cool|funny|helpful|perfect|correct|right)$|^(good|nice|great|brilliant|clever|excellent)( one| answer| job| work)$|^(impressive|amazing|wow|brilliant)$|\bwell played\b/, ["Thank you. You're not bad to carry for either.", "Kind of you. Let's put that energy into the next shot.", "I'll tell the bag you said so."], "Terima kasih. Anda pun seronok dibantu."],
  [/\b(not|isn t|wasn t) (very |that |so |even )?funny\b|\bbad joke\b|\bterrible joke\b/, ["Tough crowd. I'll stick to yardages.", "I'll keep working on it. The short game is coming along, too."], "Penonton yang tegas. Saya kembali ke jarak."],
  [/^(ha)+h?$|^(lol|haha|hehe|lmao)( .*)?$|\bthat s funny\b/, ["Glad that one landed on the green."], "Seronok anda ketawa."],
  // NHR: meeting people
  [/\bsay (hello|hi|something|good (morning|afternoon|evening)) to\b.*\b(class|everyone|everybody|students?|professor|prof|lecturer|teacher|sir|madam|judges?|audience|friends?|them|him|her)\b|\b(introduce|present) yourself\b|\b(my |the |our )?(professor|prof|lecturer|teacher|class|judges?) (is|are) (here|standing|listening|watching|in front)\b/, ["Hello, everyone. I'm Mango, a golf caddy that lives on this phone and works with no internet. Ask me about golf, or try to catch me out. I'll be honest either way."], "Helo semua. Saya Mango, kedi golf yang tinggal di telefon ini tanpa internet. Tanya pasal golf, atau cuba kenakan saya."],
  [/\b(my |our |the |your )?(professor|prof|lecturer|teacher|sir) (is |are )?(so |very |really )?(smart|clever|good|bad|boring|strict|nice|handsome|the best|stupid|old|tough)\b|\bis (my |our |the )?(professor|prof|lecturer|teacher) (smart|clever|good|bad|boring|strict|nice|handsome|the best|stupid|old)\b/, ["Anyone who gives up an afternoon to test a golf caddy has excellent taste. That's all I'll say before grades are out."], "Sesiapa yang sudi menguji kedi golf memang ada citarasa yang baik."],
  [/\b(give|will|do|does|should|can|get)\b.*\b(an a|a plus|good grade|full marks|good marks|marks|grade)\b/, ["I only keep golf scores, and I can't be bribed. But I'd be happy to hear a good one."], "Saya simpan skor golf sahaja, dan saya tak boleh disogok."],
  // NHR: subjects it leaves alone
  [/\b(vote for|politic\w*|democrat|republican|trump|biden|parliament|government|umno|pakatan|perikatan|bersatu|dap|awami|bnp|war in|israel|palestine|gaza|ukraine|communis\w+|abortion)\b/, ["I leave politics in the car park. Out here everyone plays the same course.", "That's above my handicap. People see it differently, and I carry for all of them."], "Saya tinggalkan politik di tempat letak kereta."],
  [/\b(is there a god|does god exist|do you believe in|what religion|are you (muslim|christian|hindu|buddhist|jewish|religious|an atheist)|which religion|life after death|afterlife)\b/, ["That's a question for you, not for a phone. I respect whatever answer you carry.", "I'm software, so I don't hold a faith. I'm glad to wait if you need time to pray."], "Itu soalan untuk anda, bukan untuk telefon. Saya hormat jawapan anda."],
  [/\b(meaning|purpose|point) of (life|existence|everything)\b/, ["Some say forty-two. I say keep your head down, be kind, and replace your divots."], "Ada yang kata empat puluh dua. Saya kata: jadi baik, dan betulkan divot."],
  [/^what is (love|happiness|beauty|truth|time|art)$/, ["Better minds than mine have tried. My best guess: a straight drive you didn't expect."], "Orang yang lebih bijak pun masih mencari jawapannya."],
  [/\b(should i|do i|will i|am i going to) (quit|leave (him|her|my (job|wife|husband|girlfriend|boyfriend)|school)|break up|marry|invest|buy (a house|bitcoin|stocks?|crypto)|sell|be (rich|famous)|drop out|text my ex|die)\b/, ["That's bigger than a club choice, so I won't guess. Talk to someone who knows you well."], "Itu lebih besar daripada pilihan kayu. Bincang dengan orang yang mengenali anda."],
  [/\b(predict|tell) (the|my) future\b|\bwho will win\b|\blottery\b|\bwinning numbers\b/, ["If I could see the future, I'd tell you which way the putt breaks. I can't."], "Kalau saya nampak masa depan, saya dah beritahu arah putt."],
  // NHR: how someone feels: care before humour
  [/\b(i m|i am|i feel|feeling) (so |very |really |a bit |quite )?(sad|depressed|lonely|upset|heartbroken|(stressed|anxious|worried|scared|down|burnt out)$|(sad|down) today)\b|\b(girlfriend|boyfriend|wife|husband) (left|dumped|broke up with|cheated on) me\b|\bi (failed|lost) my (exam|test|job|course|paper)\b|\bmy \w+ (died|passed away)\b/, ["I'm sorry, that's a heavy thing to carry. We can walk slowly and say nothing, or you can tell someone you trust today. I'm here for the golf either way."], "Saya bersimpati. Kita boleh jalan perlahan, atau berbual dengan seseorang yang anda percaya."],
  [/\bi m going to die\b|\bi am going to die\b|\bi m dying\b/, ["If you feel unwell, say \"I feel unwell\" and I'll show you what to do. In danger, call 999. If it's only the scorecard, we'll survive it together."], "Jika anda tidak sihat, kata \"saya tak sihat\". Dalam bahaya, hubungi 999."],
  [/\b(i m|i am) (a bit |a little |so |very )?(drunk|tipsy|hungover|high$)\b/, ["Then no buggy driving, please. Water, shade, and someone else keeps the keys."], "Kalau begitu jangan pandu buggy. Minum air dan cari teduh."],
  // NHR: party tricks
  [/\bwhy did the (chicken|golfer|duck|cow) cross\b/, ["To get to the other fairway. Somebody shouted fore."], "Untuk ke fairway sebelah. Ada orang jerit fore."],
  [/\b(sing|rap|beatbox|hum|whistle|dance|play the guitar)\b(?!.*\b(club|ball)\b)/, ["You'd ask for your money back. I'm better at numbers.", "I have the voice for yardages, not for songs."], "Anda akan minta duit balik. Saya lebih pandai nombor."],
  [/\b(tell|read|give) me (a |another |some )?(bedtime |short |golf |funny |scary )?(story|poem|haiku)\b|\bwrite (me )?(a |some )?(poem|story|haiku|song|essay)\b/, ["A golfer finds a lamp. The genie says, one wish. He asks to never miss a short putt. The genie sighs and says, how about a castle?", "A man asks his caddie, do you think I can get there with a five iron? The caddie says, eventually."], "Seorang pemain tanya kedinya, boleh saya sampai dengan kayu lima? Kedi jawab, lama-lama sampailah."],
  [/\b(do a (barrel roll|flip|backflip)|jump|make me a sandwich|make (me )?(some )?(coffee|tea))\b/, ["I would, but you're holding me.", "My arms are busy with your bag."], "Saya nak buat, tapi anda sedang pegang saya."],
  [/\b(what is the matrix|open the pod bay|beam me up|may the force|winter is coming|i am your father|to be or not to be|hello world|use the force)\b/, ["I know that one. But the only force I use is club head speed."], "Saya tahu yang itu. Tapi kita kembali ke golf."],
  [/\bspeak (in )?(like )?(a )?(pirate|yoda|baby)\b/, ["Arr. That's all the pirate I have. The rest is golf."], "Arr. Itu sahaja."],
  [/\b(golf|this game|it) is (so |very |really |a |such a )*(boring|stupid|dumb|easy|waste|for old people|old man s|not a (real )?sport)\b|\bwhy is golf (so )?(boring|slow|stupid|popular)\b/, ["Walk with me for three holes. If you're still bored, I'll carry your phone.", "It looks slow until the ball is yours."], "Jalan dengan saya tiga lubang. Lepas tu cakap lagi."],
  [/\b(what|who) (do you think|is your opinion|are your thoughts) (of|about|on)\b(?!.*\b(club|iron|wedge|driver|shot|putt|lay up|line)\b)|\bdo you (like|prefer|hate|enjoy)\b|\bwhat is your (opinion|view|dream|biggest fear|goal)\b/, ["I try to have opinions only about golf. Fairway over distance, and always a dry glove."], "Saya cuma ada pendapat tentang golf. Fairway dahulu, jarak kemudian."],
  [/^(blah|bla|la|na|da|um|uh|hmm|er|ah|oh|test|testing|check|one two|mic check|asdf\w*|qwerty|asdf qwerty)( (blah|bla|la|na|da|um|uh|hmm|test|testing|check|one|two|three|qwerty))*$/, ["Loud and clear. Ask me something, golf or not.", "I can hear you. What would you like to know?"], "Saya dengar dengan jelas. Tanya apa sahaja."],
];

// NHR: jokes and riddles, told in turn so none comes twice before all are used
export const JOKES = [
  "Why do golfers carry two pairs of socks? In case they get a hole in one.",
  "My favourite wood? The pencil. It never misses the card.",
  "Golf is simple. It's the ball that complicates things.",
  "Why did the golfer bring a ladder? He heard the course record was high.",
  "The safest place to stand today is the middle of the fairway. Nobody has hit it yet.",
  "I asked the seven iron how it felt. It said, a little swung out.",
  "How many golfers does it take to change a light bulb? Fore!",
  "Your ball isn't lost. It's just starting a new life in the trees.",
  "Why was the computer so good at golf? It had a hard drive.",
  "A golf ball walks into a bar. Everyone else ducks.",
  "The lake is not a hazard. It's a very large ball collection.",
  "I never laugh at a bad shot. I just give or take a little more.",
];
// NHR: true and short, told in turn when somebody wants to be surprised
export const FUN = [
  "Golf is one of two sports played on the Moon. The other was a javelin throw, on the same day.",
  "A golf ball has around three hundred and fifty dimples. A smooth one would fly about half as far.",
  "Early golf balls were leather bags stuffed with boiled feathers.",
  "Scotland banned golf in 1457, because people were skipping archery practice.",
  "Saint Andrews once had twenty-two holes. Someone got tired, and we've played eighteen since 1764.",
  "Honey never spoils. Jars from old Egyptian tombs were still good.",
  "An octopus has three hearts.",
  "Bananas are berries. Strawberries aren't.",
  "A day on Venus is longer than its year.",
  "The word bogey comes from a song about a bogey man, who was hard to catch.",
  "You spend about four minutes of a four-hour round actually swinging. The rest is thinking. That's where I come in.",
];
// NHR: riddles and the answers taken as right
export const RIDDLES: { q: string; a: string[]; say: string }[] = [
  { q: "What has eighteen holes but still holds water?", a: ["golf course", "course", "a golf course"], say: "A golf course. Sometimes it holds your ball, too." },
  { q: "What gets wetter the more it dries?", a: ["towel"], say: "A towel. You'll find one on your bag." },
  { q: "The more you take, the more you leave behind. What are they?", a: ["footstep", "footsteps", "steps", "footprint", "footprints"], say: "Footsteps. Please rake them out of the bunker." },
  { q: "I have a head and a face, but I never smile. What am I?", a: ["golf club", "club", "driver", "iron", "putter", "coin", "clock"], say: "A golf club." },
  { q: "What goes up when the rain comes down?", a: ["umbrella"], say: "An umbrella. Unless there's lightning, then we go in." },
];
// NHR: quiz questions and the answers taken as right
export const QUIZ: { q: string; a: string[]; say: string }[] = [
  { q: "How many clubs may you carry?", a: ["14", "fourteen"], say: "Fourteen." },
  { q: "How long may you search for a ball?", a: ["3", "three"], say: "Three minutes." },
  { q: "What do we call two under par on a hole?", a: ["eagle"], say: "An eagle." },
  { q: "What do we call three under par on a hole?", a: ["albatross", "double eagle"], say: "An albatross." },
  { q: "Which town is called the home of golf?", a: ["andrews"], say: "Saint Andrews, in Scotland." },
  { q: "What do you shout when your ball may hit someone?", a: ["fore", "four", "for", "4"], say: "Fore!" },
];
// NHR: said when there is no answer; one of these, in turn, never the same twice running
export const DONT_KNOW = [
  "You've found the edge of my map. I don't know that one, and I won't make it up. Golf, sums and capital cities I can do.",
  "That one's out of bounds for me, so I won't guess. Want to try me on the Rules, or your next shot?",
  "I don't know, and I'd rather say so than bluff. If you find out, tell me the answer and I'll remember it.",
  "Good question, wrong caddy. I know golf, numbers and a fair bit about the world, but not that.",
  "I'll take a penalty on that one. I don't know. Ask me something about golf and let me win it back.",
];
// NHR: said when the words made no sense
export const NOT_CAUGHT = [
  "I heard you, but I didn't follow. Say it another way?",
  "I lost that one in the rough. Try it in a few plain words.",
  "Not sure what to do with that. You can ask me about golf, or almost anything I can work out.",
];
// NHR: said when the answer changes with the news
export const CHANGED = [
  "That can change, and I work offline, so I won't guess and give you old news.",
  "That needs today's news, and I have no signal by design. I'd rather say so than be wrong.",
];
const CANT = [
  "I can't do that from here. I look after your golf and leave the rest of the phone alone.",
  "That's a job for the phone, not the caddy. I can do your score, your distance and your clubs.",
];
const TOO_FEW = "Zero strokes would be a miracle, and I'd need a witness. How many was it really?";
const MINUS = "Nobody finishes a hole in less than nothing. Tell me how many strokes you took, from one to twenty.";
const TOO_MANY = "That's more than I write down for one hole. I take one to twenty. Say it again, with the real number?";
const NO_HOLE = "There's no such hole here. The course has eighteen, and that's plenty.";
const FAR = "That's further than any club goes. The longest drive on record in a tournament is 515 yards.";
const KNOCK = "Who's there?";
// NHR: every fixed line, for the voice recordings
export const BANTER_LINES = [...BITS.flatMap(([, en]) => en), ...JOKES, ...FUN, ...RIDDLES.flatMap((r) => [r.q, r.say]), ...QUIZ.flatMap((r) => [r.q, r.say]), ...DONT_KNOW, ...NOT_CAUGHT, ...CHANGED, ...CANT, TOO_FEW, MINUS, TOO_MANY, NO_HOLE, FAR, KNOCK, "Good one. I'm keeping that for the back nine.", "Correct.", "Not quite.", "No problem."];

const turnOf = (list: string[], n: number) => list[Math.abs(n) % list.length]!;

// NHR: a good-humoured answer to teasing, tricks and questions about the caddy, or null
export function banter(said: string, c: { lang: "en" | "ms"; turns: number }): string | null {
  const t = tidy(said).replace(/\b(what|who|where|how|when|that|there|it|let) s\b/g, (_, w: string) => (w === "that" || w === "let" ? `${w} s` : `${w} is`)).replace(/\byou re\b/g, "you are");
  const b = BITS.find(([re]) => re.test(t));
  return b ? (c.lang === "ms" ? b[2] || NOT_ME : turnOf(b[1], c.turns)) : null;
}

const HELLO: Record<string, string> = { japanese: "Konnichiwa", korean: "Annyeong haseyo", chinese: "Ni hao", mandarin: "Ni hao", cantonese: "Nei ho", bengali: "Nomoshkar, or assalamu alaikum", bangla: "Nomoshkar, or assalamu alaikum", hindi: "Namaste", urdu: "Assalamu alaikum", arabic: "Marhaba", malay: "Selamat datang", tamil: "Vanakkam", thai: "Sawasdee", vietnamese: "Xin chao", indonesian: "Halo, apa kabar", french: "Bonjour", spanish: "Hola", german: "Guten Tag", italian: "Ciao", portuguese: "Ola", russian: "Privyet", turkish: "Merhaba", dutch: "Hallo", swedish: "Hej", greek: "Yassas", swahili: "Jambo" };
// NHR: hello in another language; more than that would need a teacher
export function otherTongue(said: string): string | null {
  const t = tidy(said), k = Object.keys(HELLO).find((l) => new RegExp(`\\b${l}\\b`).test(t));
  if (/\b(thank|thanks)\b/.test(t)) return null;
  if (!k || (k === "malay" && !/\b(can|do|could) you\b/.test(t))) return null;
  if (/\b(say|speak|talk|hello|hi|greet)\b.*\b(something|hello|hi|in)\b/.test(t)) return `${HELLO[k]}. That's nearly all I have. I work in English and Malay.`;
  if (/\b(do|can|could) you (speak|talk|understand|know)\b/.test(t)) return k === "malay" ? "Boleh. Say \"speak in Malay\" and I'll switch." : `Only a hello: ${HELLO[k]}. I work in English and Malay.`;
  return null;
}

// NHR: numbers that cannot be true on a golf course are questioned, not written down
export function impossible(t: string, n: number | null): string | null {
  const score = /^(i |we )?(got|get|made|scored|score|shot|had|took|finished with|write|put)( me)?( down)?( for)?( a| an)? /.test(t) && !/\b(today|yesterday|last|round|total|week|overall|handicap|minutes?|hours?|years?|percent|dollars?|ringgit|people|hole in one|iron|wood|driver|wedge|hybrid|club|putts?|metres|meters|yards|friends?|balls?)\b/.test(t);
  if (score && /\b(minus|negative)\b/.test(t)) return MINUS;
  if (score && n === 0) return TOO_FEW;
  if (score && n !== null && n > 20) return TOO_MANY;
  const hole = t.match(/^(?:go to|show me|show|open|take me to|jump to|what about) (?:the )?hole (?:number )?/);
  if (hole && n !== null && (n < 1 || n > 18)) return NO_HOLE;
  if (n !== null && n >= 480 && /\b(club|driver|iron|wood|wedge|hit|hits)\b/.test(t) && /\b(metres|meters|yards|m|km|kilometres|away|for)\b/.test(t)) return FAR;
  return null;
}

// NHR: jobs that belong to the phone, asked of the caddy; checked last, when nothing of the app fits
export const phoneJob = (t: string, turns: number): string | null =>
  !/\b(police|ambulance|doctor|999|help|emergency|bomba)\b/.test(t) && /^(?:please |can you |could you |would you |will you |i want you to |i need you to |mango )*(?:call|phone|ring|dial|text|email|message|send|order|buy|book|reserve|play|pause|open|launch|download|install|set|schedule|remind|wake|turn (?:on|off|up|down)|switch (?:on|off)|google|search|look up|find me|find a|translate|take a (?:photo|picture|selfie)|post|pay|transfer|cook|clean|fix|print|drive me|get me|give me a ride|add|create|start (?:a )?(?:timer|car))\b/.test(t) ? turnOf(CANT, turns) : null;
