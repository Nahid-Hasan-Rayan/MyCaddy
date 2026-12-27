// NHR - Nahid Hasan Rayan
// knowledgeMs.ts: golf answers in Malay, with the words golfers ask them with; the English entry with the same id is the original
import { ENTRIES } from "./think";

// NHR: id | words that ask for it, any one group with all its words present | the answer
const LINES = `
lost_ball|bola hilang;cari bola;tak jumpa bola|Anda ada tiga minit untuk mencari. Selepas itu bola dikira hilang: satu penalti, dan pukul semula dari tempat asal. Itu Peraturan 18.2.
out_of_bounds|luar sempadan;keluar sempadan;pancang putih|Luar sempadan bermaksud satu penalti, dan pukul semula dari tempat asal. Pancang putih atau pagar menandakannya. Peraturan 18.2.
ob_line|atas garisan sempadan;separuh keluar sempadan|Seluruh bola mesti melepasi garisan untuk dikira luar sempadan. Jika sebahagian masih di dalam, bola itu selamat.
provisional|bola sementara;provisional|Jika bola mungkin hilang atau luar sempadan, sebut "bola sementara", kemudian pukul satu lagi sebelum ke depan. Jika bola pertama dijumpai dalam tiga minit, main bola itu.
penalty_area|masuk air;dalam air;kawasan penalti;masuk kolam;masuk tasik|Anda boleh pukul dari situ tanpa penalti. Dengan satu penalti, ulang dari tempat asal, atau jatuhkan di belakang air pada garisan dari lubang. Kawasan merah juga benarkan jatuhan di sisi, dalam dua panjang kayu.
red_yellow|pancang merah;pancang kuning;beza merah kuning|Kedua-duanya kawasan penalti dengan kos satu pukulan. Kuning ada dua pilihan: ulang, atau undur pada garisan. Merah tambah satu lagi: jatuhkan di sisi dalam dua panjang kayu.
unplayable|tak boleh main;tak boleh pukul;tersekat|Anda boleh isytihar bola tidak boleh dimain, kecuali dalam kawasan penalti. Dengan satu penalti: ulang dari tempat asal, undur pada garisan dari lubang, atau jatuhkan dalam dua panjang kayu.
unplayable_bunker|tak boleh main bunker;tersekat bunker|Dengan satu penalti, jatuhkan di dalam bunker. Dengan dua penalti, anda boleh jatuhkan di luar bunker, di belakang pada garisan dari lubang.
bunker_touch|sentuh pasir;kena pasir;uji pasir|Jangan uji pasir atau sentuh pasir di depan atau di belakang bola. Hayunan latihan juga tidak boleh kena pasir. Peraturan 12.2.
bunker_loose|daun dalam bunker;batu dalam bunker;alih daun|Boleh. Daun, batu dan ranting boleh dialihkan di mana-mana, termasuk dalam bunker. Jika bola bergerak kerananya, satu penalti.
movable_obstruction|alih botol;pencakar;rake;alih halangan|Boleh. Benda buatan manusia yang mudah dialih, seperti pencakar atau botol, boleh dialihkan tanpa penalti. Jika bola bergerak, letak semula.
boundary_stake_move|alih pancang putih;cabut pancang putih|Tidak boleh. Pancang dan pagar sempadan mesti kekal, dan tiada pelepasan percuma daripadanya.
cart_path|laluan buggy;atas jalan;laluan kereta golf|Pelepasan percuma. Cari titik terdekat di mana laluan tidak mengganggu, kemudian jatuhkan dalam satu panjang kayu, tidak lebih dekat dengan lubang.
gur|tanah dibaiki;ground under repair;kawasan dibaiki|Tanah yang sedang dibaiki memberi pelepasan percuma. Cari titik terdekat, kemudian jatuhkan dalam satu panjang kayu, tidak lebih dekat dengan lubang.
temporary_water|lopak air;air bertakung;air hujan|Itu air sementara, jadi pelepasannya percuma. Cari titik terdekat, kemudian jatuhkan dalam satu panjang kayu. Di green, letakkan bola dengan tangan.
embedded|bola terbenam;tertanam;bola terpacak|Bola yang terbenam dalam lubang hentamannya sendiri dapat pelepasan percuma di kawasan biasa. Jatuhkan dalam satu panjang kayu di belakangnya. Tidak di dalam pasir.
animal_hole|lubang haiwan;ular;lebah;biawak|Lubang haiwan memberi pelepasan percuma. Haiwan berbahaya seperti ular atau lebah juga begitu. Jangan dekati. Jatuhkan bola jauh daripadanya.
monkey_ball|kera ambil bola;monyet ambil;monyet curi;binatang ambil bola|Tiada penalti. Letak bola lain di tempat asal, atau anggaran terbaik anda. Dan jaga makanan anda.
ball_moved|bola bergerak;tersentuh bola;terlanggar bola|Di green, atau semasa mencari, tiada penalti: letak semula. Di tempat lain, jika anda menyebabkannya bergerak, satu penalti dan letak semula.
wind_moved|angin gerakkan bola;ditiup angin|Jika angin menggerakkannya, main dari tempat ia berhenti, tanpa penalti. Tetapi di green, selepas bola ditanda dan diletak semula, ia kembali ke tempatnya.
wrong_ball|salah bola;bola orang;bola salah|Dalam strok, dua penalti, dan anda mesti kembali memukul bola sendiri. Dalam perlawanan lubang, anda kalah lubang itu.
drop_how|macam mana jatuhkan;cara jatuhkan;cara drop;macam mana drop|Jatuhkan lurus dari paras lutut, dan bola mesti kekal dalam kawasan pelepasan. Jika terkeluar, jatuhkan lagi. Jika terkeluar dua kali, letak di tempat jatuhan kedua.
club_length|panjang kayu;club length|Guna kayu paling panjang dalam beg, kecuali putter. Bagi kebanyakan orang, itulah driver.
clean_ball|cuci bola;bersihkan bola;lap bola|Di green, boleh setiap kali, selepas ditanda. Di tempat lain, boleh apabila anda mengambil pelepasan, tetapi tidak jika hanya untuk mengenal pasti bola.
preferred_lies|preferred lies;letak bola baik|Itu Peraturan Tempatan untuk keadaan basah. Anda boleh tanda, angkat, bersihkan dan letak bola di fairway. Hanya jika kelab umumkan hari ini.
identify_ball|kenal pasti bola;bola saya ke|Tanda tempatnya, angkat dan periksa. Jangan bersihkan lebih daripada perlu. Tulis tanda sendiri pada setiap bola sebelum mula.
flagstick|cabut bendera;bendera dalam lubang;kena bendera;tinggal bendera|Anda boleh putt dengan bendera di dalam lubang, dan tiada penalti jika bola mengenainya. Peraturan 13.2.
green_repair|baiki green;kesan bola di green;kesan paku|Boleh. Anda boleh baiki hampir semua kerosakan di green, seperti kesan bola dan paku kasut, serta sapu pasir.
mark_ball|tanda bola;macam mana tanda|Letak syiling betul-betul di belakang bola, kemudian angkat. Jika mengganggu garisan orang lain, alih penanda satu kepala putter, dan ingat untuk letak semula.
hit_other_ball|terkena bola lain;langgar bola lain|Di green, jika kedua-dua bola di atas green, dua penalti untuk pemain yang putt. Di tempat lain tiada penalti. Bola yang bergerak diletak semula.
hit_person|terkena orang;kena orang;kena buggy|Pastikan semua orang selamat dahulu. Kemudian main dari tempat bola berhenti. Tiada penalti jika tidak sengaja.
double_hit|pukul dua kali;terpukul dua kali|Terpukul dua kali tanpa sengaja dikira satu pukulan sahaja, tanpa penalti. Peraturan 10.1.
whiff|tak kena bola;pukul angin;terlepas bola|Jika anda memang berniat memukul, ia dikira satu pukulan walaupun tidak kena. Hayunan latihan tidak dikira.
tee_outside|luar tee;depan tee marker;salah tee|Letak bola di antara penanda dan sehingga dua panjang kayu di belakangnya. Memukul dari luar kawasan itu dua penalti dalam strok, dan pukul semula.
fourteen_clubs|berapa kayu boleh;empat belas kayu;had kayu|Paling banyak empat belas, dan kurang pun boleh. Lebih daripada itu dua penalti bagi setiap lubang, sehingga empat.
advice_rule|minta nasihat;beri nasihat;tanya kawan kayu apa|Anda tidak boleh bertanya atau memberitahu pemain lain tentang pilihan kayu atau cara memukul. Jarak dan Peraturan boleh dikongsi.
device_rule|boleh guna app;alat jarak;guna telefon pertandingan|Jarak dan arah dibenarkan, kecuali Jawatankuasa melarangnya. Beza ketinggian dan nasihat kayu tidak. Sebab itu saya hanya beri jarak dalam Pertandingan.
order_of_play|siapa dulu;siapa pukul dulu;giliran siapa|Di tee, skor terbaik lubang lepas mula dahulu. Kemudian, siapa paling jauh dari lubang. Main santai: siapa sedia, dia pukul.
concede|gimme;bagi putt;tak payah putt|Dalam perlawanan lubang, lawan boleh menghadiahkan putt. Dalam strok, setiap putt mesti dimasukkan.
scorecard_wrong|salah kad skor;silap kad;tandatangan kad|Anda bertanggungjawab atas skor setiap lubang. Skor yang lebih rendah daripada sebenar bermaksud dibatalkan. Skor yang lebih tinggi kekal.
late_start|lambat tee;lewat tee;terlambat|Dalam pertandingan, lewat sehingga lima minit dua penalti pada lubang pertama. Lebih lewat, dibatalkan. Untuk main santai, telefon kelab.
stop_play|bila berhenti main;bila sambung main;peraturan siren|Satu siren panjang bermaksud berhenti serta-merta. Tanda bola dan masuk ke dalam. Untuk kilat, anda boleh berhenti bila-bila masa. Sambung hanya apabila kelab benarkan.
play_as_lies|main seperti;tekan rumput;patahkan dahan|Main bola di mana ia berhenti. Jangan tekan rumput atau patahkan dahan untuk memudahkan pukulan. Itu dua penalti. Peraturan 8.1.
divot_rule|bola dalam divot;kesan rumput|Maaf, tiada pelepasan percuma daripada divot. Main seperti sedia ada.
tree_root|akar;belakang pokok pelepasan;akar pokok|Pokok dan akar sebahagian daripada padang, jadi tiada pelepasan percuma. Main, atau ambil satu penalti untuk bola tidak boleh dimain.
wrong_green|salah green;green lain|Anda tidak boleh pukul dari green yang salah. Ambil pelepasan percuma di luar green itu, dalam satu panjang kayu.
hole_out|mesti habiskan;boleh angkat bola;kutip bola|Dalam strok, anda mesti habiskan setiap lubang. Dalam Stableford, angkat bola apabila tiada mata lagi.
handicap|apa itu handicap;apa itu indeks;handicap index|Indeks Handicap menunjukkan potensi anda. Ia purata lapan skor terbaik daripada dua puluh skor terakhir, diselaraskan mengikut kesukaran padang.
stroke_index|stroke index;indeks strok|Stroke index menyusun lubang untuk pemberian pukulan. Indeks satu dapat pukulan pertama, indeks lapan belas yang terakhir.
stableford|stableford;kira mata|Mata bagi setiap lubang berbanding par bersih anda: dua untuk par, tiga untuk birdie, satu untuk bogey. Mata terbanyak menang.
match_play|match play;perlawanan lubang|Anda menang lubang, bukan pukulan. Dua di depan bermaksud mendahului dua lubang.
stroke_play|stroke play;main strok|Kira setiap pukulan sepanjang pusingan. Jumlah paling rendah menang, dan setiap putt mesti dimasukkan.
par_birdie|apa itu birdie;apa itu bogey;apa itu eagle|Par ialah skor yang dijangka. Satu di bawah ialah birdie, dua di bawah eagle. Satu di atas ialah bogey, dua di atas double bogey.
net_gross|gross;net skor;skor bersih|Gross ialah semua pukulan anda. Net ialah gross tolak pukulan handicap anda.
skins|skins|Setiap lubang bernilai satu skin. Skor paling rendah seorang diri memenanginya. Jika seri, skin dibawa ke lubang seterusnya.
scramble|scramble|Semua pukul dari tee, pilih bola terbaik, dan semua main dari situ sehingga masuk. Sesuai untuk pemain baharu.
average_score|skor purata;skor biasa;skor bagus|Ramai pemain kelab membuat sembilan puluh hingga seratus. Bandingkan diri dengan bulan lepas, bukan dengan orang lain.
hole_in_one|hole in one;sekali masuk|Bagi pemain amatur, lebih kurang satu dalam dua belas ribu lima ratus di par tiga. Ikut tradisi, dia yang belanja minum.
fairway|apa itu fairway|Fairway ialah rumput pendek di antara tee dan green. Bola duduk elok di situ.
rough|apa itu rough|Rough ialah rumput panjang di tepi fairway. Ia menahan kepala kayu dan mengurangkan pusingan bola.
dogleg|dogleg|Dogleg ialah lubang yang membelok dalam perjalanan ke green.
chip_pitch|beza chip pitch;apa itu chip;apa itu pitch|Chip rendah dan bergolek, seperti putt yang melompat sedikit. Pitch terbang lebih tinggi dan berhenti lebih cepat.
draw_fade|draw;fade|Bagi pemain tangan kanan, draw melengkung perlahan ke kiri, dan fade ke kanan. Bagi pemain kidal, sebaliknya.
slice_hook|apa itu slice;apa itu hook|Slice melengkung kuat ke kanan bagi pemain tangan kanan. Hook melengkung kuat ke kiri.
gir|gir;green in regulation|Anda di atas green dengan dua putt berbaki untuk par.
loft_bounce|loft;bounce|Loft ialah kecondongan muka kayu. Lebih loft bermaksud lebih tinggi dan lebih pendek. Bounce menghalang wedge daripada terbenam.
carry_roll|carry;terbang dan golek|Carry ialah jarak bola terbang sebelum mendarat. Untuk air dan bunker, carry yang penting.
break_term|break;arah rumput;grain|Break ialah lengkungan putt di cerun. Mengikut arah rumput bola lebih laju, melawan arah rumput lebih perlahan.
grip|pegang kayu;cara pegang;grip|Pegang dengan jari, bukan tapak tangan. Kedua-dua tangan bekerja sebagai satu. Genggam ringan, seperti memegang tiub ubat gigi tanpa memicitnya.
stance|cara berdiri;kedudukan kaki;stance|Kaki seluas bahu untuk besi, lebar sedikit untuk driver. Bongkok dari pinggul, belakang lurus, lutut lembut, dan biarkan tangan tergantung.
ball_position|kedudukan bola;letak bola di mana|Tengah kaki untuk wedge dan besi pendek. Ke depan sedikit apabila kayu lebih panjang. Untuk driver, sebaris dengan tumit depan.
aim_how|cara sasar;macam mana sasar;aim|Berdiri di belakang bola dan pilih satu titik kecil semeter di depan. Halakan muka kayu ke titik itu dahulu, kemudian susun kaki selari.
tempo|tempo;hayun laju;terlalu laju|Undur perlahan, dan biarkan laju bertambah melalui bola. Kira satu, dua semasa undur dan tiga semasa kena.
slice_fix|betulkan slice;kenapa slice;bola ke kanan;selalu slice|Slice berlaku apabila muka kayu terbuka berbanding laluannya. Pusingkan kedua-dua tangan sedikit menjauhi sasaran, dan pastikan bahu tidak terbuka.
hook_fix|betulkan hook;kenapa hook;bola ke kiri;selalu hook|Hook berlaku apabila muka kayu tertutup terlalu awal. Longgarkan sedikit kekuatan grip dan teruskan pusingan dada melalui bola.
top_fix|topping;pukul atas bola;bola golek saja|Biasanya anda terbangun semasa menghayun. Kekalkan dada di atas bola sehingga ia pergi, dan pukul ke bawah.
fat_fix|pukul tanah dulu;kena tanah;fat|Berat badan anda tertinggal di belakang. Letak sedikit lebih berat di kaki depan, dan tamatkan dengan perut menghadap sasaran.
thin_fix|thin;kena nipis|Pukulan nipis berlaku apabila anda menarik ke atas. Pastikan tidak berdiri terlalu jauh, dan kekalkan lutut lembut.
shank_fix|shank|Berdiri jauh sedikit dari bola, jangan berat di hujung kaki, dan buat beberapa pukulan pendek yang perlahan. Ia akan hilang.
more_distance|pukul lebih jauh;tambah jarak;nak jauh|Kena tengah muka kayu dahulu. Itu lebih bernilai daripada laju. Kemudian pusing bahu sepenuhnya dan mula turun dengan bahagian bawah badan.
driver_tips|guna driver;pukul driver;tips driver|Tee supaya separuh bola di atas driver. Bola sebaris tumit depan, berat sedikit di kaki belakang, dan sapu ke atas. Jika hari ini teruk, guna kayu tiga.
iron_strike|pukul besi;guna besi|Bola dahulu, kemudian rumput. Tangan ke depan sedikit semasa kena, dan berat bergerak ke kaki depan.
backswing|backswing;hayun ke belakang|Pusing bahu dan biarkan tangan ikut. Pendek dan seimbang lebih baik daripada panjang dan longgar.
downswing|downswing;hayun turun|Mula dari bawah: berat ke kaki depan, pinggul berpusing, dan tangan mengikut.
follow_through|follow through;tamat hayunan|Tamat dengan tinggi, dada menghadap sasaran dan berat di kaki depan. Tahan sehingga bola mendarat.
head_still|kepala;angkat kepala|Pandang rumput tempat bola tadi sehingga bahu belakang melepasi. Kemudian biarkan kepala berpusing sekali.
bunker_how|keluar bunker;pukul bunker;cara bunker;dalam bunker|Buka muka kayu, benamkan kaki, bola ke depan. Pukul pasir dua jari di belakang bola dan teruskan sehingga habis. Anda melontar pasir ke green, dan bola ikut sekali.
fairway_bunker|bunker fairway|Ambil satu kayu lebih, bola di tengah, kaki senyap, dan kena bola dahulu sebelum pasir. Pastikan loft cukup untuk melepasi bibir.
buried_lie|terbenam dalam pasir;tertanam bunker|Tutup sedikit muka kayu, bola di tengah, dan pukul kuat di belakangnya. Bola akan keluar rendah dan bergolek. Keluarkan sahaja dahulu.
chip_how|cara chip;macam mana chip|Kaki rapat, berat di kaki depan, tangan ke depan sedikit, dan ayun seperti putt. Daratkan di hujung green dan biarkan ia bergolek.
pitch_how|cara pitch;macam mana pitch;separuh pukulan|Ayun ke belakang dan ke depan sama panjang. Ubah panjang ayunan untuk jarak, bukan kelajuan.
putt_how|cara putt;macam mana putt;tiga putt|Mata di atas bola, tangan ringan, dan ayun bahu dengan pergelangan senyap. Untuk putt jauh, fikirkan jarak sahaja.
putt_distance|jarak putt;putt terlalu kuat;putt pendek|Pandang lubang semasa ayunan latihan, kemudian ulang rasa yang sama. Sasarkan bulatan selebar semeter di sekeliling lubang.
short_putts|putt dekat;putt satu meter|Pilih satu titik di belakang lubang, diamkan kepala, dan dengar bola jatuh. Jangan pandang.
read_green|baca green;baca garisan|Lihat dari belakang bola, rendah, kemudian rasa cerun dengan kaki. Bayangkan ke mana air akan mengalir.
uphill_downhill|cerun;bukit;bola atas kaki|Selarikan bahu dengan cerun dan ayun mengikutnya. Bola lebih tinggi daripada kaki cenderung ke kiri, lebih rendah ke kanan, bagi pemain tangan kanan.
rough_shot|pukul dari rough;rumput panjang|Ambil lebih loft, pegang kuat sedikit, dan pukul ke bawah. Kembali ke rumput pendek dahulu.
trees_shot|bawah pokok;dalam hutan;belakang pokok|Kurang loft, bola ke belakang, dan ayunan pendek. Cari ruang paling luas, walaupun ke tepi. Kembali ke fairway sudah satu kemenangan.
wet_grass|rumput basah;main hujan|Simpan tuala kering di bawah payung. Pukul bersih dengan ayunan licin. Bola tidak banyak bergolek di tanah basah.
wind_how|main angin;angin kuat;lawan angin|Bila berangin, ayun mudah. Ambil lebih kayu, bola ke belakang sedikit, dan ayunan tiga suku. Pukul lebih kuat hanya membuatnya naik.
warm_up|panaskan badan;warm up|Ayun dua kayu perlahan-lahan, pusing bahu, dan longgarkan pinggul. Kemudian beberapa wedge pendek, dan lima minit terakhir untuk putt jauh.
practice_how|macam mana berlatih;cara latihan;nak improve;jadi lebih baik|Separuh masa latihan dalam seratus meter dan di green. Di situlah kebanyakan pukulan. Tukar kayu dan sasaran setiap beberapa bola.
lessons|ambil kelas;belajar dengan pro;jurulatih|Beberapa kelas awal menjimatkan bertahun-tahun. Tanya pro di tempat latihan. Saya boleh bantu di padang, tetapi saya tidak nampak ayunan anda.
swing_think|fikir apa masa hayun;fikir masa pukul|Satu fikiran sahaja. Pilih sasaran, tarik nafas, dan ayun sehingga habis.
nerves_first|gementar;nervous;takut tee pertama|Semua orang gementar di situ. Ambil kayu yang paling anda suka, hembus nafas perlahan, dan buat ayunan latihan yang paling licin.
bad_hole|lubang teruk;main teruk;marah|Lubang itu sudah tamat. Marah untuk sepuluh langkah, kemudian lepaskan. Tee seterusnya: kayu mudah, tengah fairway.
focus|fokus;hilang tumpuan|Tiada siapa boleh fokus empat jam. Fokus apabila anda mengambil kayu, dan lepaskan selepas pukulan.
confidence|hilang yakin;tak yakin;keyakinan|Golf memang susah, dan anda masih di sini. Kembali kepada pukulan yang anda percaya, dan buat dua kali.
pressure|tekanan;tertekan|Tarik nafas empat kiraan dan hembus enam, dua kali. Kemudian buat seperti biasa, pada kelajuan yang sama.
routine|rutin|Berdiri di belakang bola, bayangkan pukulan, satu ayunan latihan, kemudian pukul dalam sepuluh saat. Sama setiap kali.
par3_plan|main par tiga;strategi par tiga|Sasar tengah green, bukan bendera, dan ambil kayu yang cukup. Kebanyakan pukulan tersasar kerana pendek.
par5_plan|main par lima;strategi par lima|Fikir dari belakang: pilih jarak wedge kegemaran, kemudian dua pukulan mudah yang meninggalkannya.
course_management|strategi;main bijak;urus padang|Simpan driver apabila bahaya dalam jangkauannya, ambil satu kayu lebih ke green, dan selepas pukulan buruk, kembali ke permainan sahaja.
lay_up_when|bila lay up;patut lay up|Lay up jika anda perlukan pukulan terbaik untuk melepasinya. Jika pukulan biasa cukup, teruskan.
club_up|antara dua kayu;kayu mana satu|Antara dua kayu, ambil yang lebih panjang dan ayun licin, kecuali bahaya di belakang green.
first_tee_club|kayu apa tee pertama|Di lubang sempit, guna kayu paling panjang yang anda boleh kekalkan dalam permainan. Hilang dua puluh meter tidak mengapa. Hilang bola kos dua pukulan.
`;

// NHR: one Malay entry
interface EntryMs {
  asks: string[][];
  answer: string;
}
const MS: Record<string, EntryMs> = Object.fromEntries(LINES.trim().split("\n").map((l) => {
  const [id, asks, answer] = l.split("|") as [string, string, string];
  return [id, { asks: asks.split(";").map((a) => a.split(" ")), answer }];
}));

// NHR: the answers alone, for the recordings and for an entry that was found in English
export const KNOW_MS: Record<string, string> = Object.fromEntries(Object.entries(MS).map(([id, e]) => [id, e.answer]));

// NHR: the entry a Malay question asks for: the longest group of words that is all there; the topic comes from the English entry
export function knowMs(t: string): { id: string; answer: string; topic: string } | null {
  const said = new Set(t.split(" "));
  let best: { id: string; n: number } | null = null;
  for (const [id, e] of Object.entries(MS)) for (const a of e.asks) if (a.every((w) => said.has(w)) && a.join("").length > (best?.n ?? 0)) best = { id, n: a.join("").length };
  return best ? { id: best.id, answer: KNOW_MS[best.id]!, topic: ENTRIES[best.id]?.topic ?? "golf" } : null;
}
