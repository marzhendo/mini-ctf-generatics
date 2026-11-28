# Mini CTF Generatics

Platform kompetisi kuis dan teka-teki IT individu secara langsung untuk acara Generatics TDI HMIF, dengan tampilan seluler untuk peserta dan layar panggung untuk proyektor aula.

## Language

**Participant**:
Mahasiswa atau pemain individu yang bergabung dalam sebuah **MatchSession** menggunakan nama panggilan dan **ChibiAvatar** pilihannya.
_Avoid_: Operator, User, Hacker, Player

**ChibiAvatar**:
Karakter piksel bergaya chibi yang dipilih **Participant** sebelum memasuki ruang tunggu dan tampil di **Lobby**, arena bermain, podium proyektor, serta **MatchArchive**.
_Avoid_: Sprite, Skin, Maskot, Icon

**Challenge**:
Satu butir pertanyaan atau teka-teki berurutan dari tingkat 1 sampai 10 yang harus dijawab oleh **Participant** dalam satu kali kesempatan.
_Avoid_: Node, Level Node, Breach Target

**Submission**:
Catatan satu kali percobaan jawaban yang dikirimkan **Participant** untuk sebuah **Challenge**, yang menentukan penambahan skor dan perpindahan ke **Challenge** berikutnya.
_Avoid_: Flag Execution, Payload Attempt

**MatchSession**:
Satu putaran kompetisi aktif yang dikelola oleh **Host** dengan status menunggu, berjalan, dijeda, atau selesai.
_Avoid_: Tournament Run, Live Battle

**MatchArchive**:
Rekaman permanen hasil akhir sebuah **MatchSession** yang menyimpan judul acara, tanggal, jumlah **Participant**, juara 1 sampai 3, serta klasemen lengkap.
_Avoid_: Backup Dump, Leaderboard Snapshot

**Host**:
Panitia atau MC yang mengatur jalannya **MatchSession**, mengelola **Challenge**, memicu **BonusBox**, dan menyimpan **MatchArchive** melalui panel admin terproteksi kode akses.
_Avoid_: Admin Operator, Stage Master

**Lobby**:
Ruang tunggu sebelum **MatchSession** dimulai, tempat seluruh **Participant** berkumpul bersama **ChibiAvatar** masing-masing hingga **Host** memulai pertandingan.
_Avoid_: Briefing Room, Standby Terminal

**BonusBox**:
Kotak hadiah yang diluncurkan **Host** secara manual di tengah **MatchSession** dan hanya bisa diklaim oleh 3 **Participant** tercepat untuk mendapatkan satu **ActionCard**.
_Avoid_: Air Drop, Supply Crate, Loot Drop

**ActionCard**:
Efek taktis satu kali pakai yang didapat **Participant** dari **BonusBox**, yaitu Poin 2x, Bekukan Layar 15 Detik, Kurangi 100 Poin, atau Curi 100 Poin.
_Avoid_: Tactical Skill, Cyber Attack, EMP
