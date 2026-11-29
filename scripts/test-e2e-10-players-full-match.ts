import assert from 'assert';
import { registerUser } from '../app/actions/registerUser';
import { updateParticipantAvatar, verifyParticipantSession } from '../app/actions/participantSession';
import { updateEventState } from '../app/actions/updateEventState';
import { getEventState } from '../app/actions/getEventState';
import { getChallenge } from '../app/actions/getChallenge';
import { submitFlag } from '../app/actions/submitFlag';
import { triggerAirDrop } from '../app/actions/triggerAirDrop';
import { claimAirDrop } from '../app/actions/claimAirDrop';
import { deploySkill } from '../app/actions/deploySkill';
import { getLeaderboard } from '../app/actions/getLeaderboard';
import { getQuestionAnalysis } from '../app/actions/getQuestionAnalysis';
import { getUserDebrief } from '../app/actions/getUserDebrief';
import { resetTournament } from '../app/actions/resetTournament';
import { getMatchArchives, deleteMatchArchive } from '../app/actions/matchArchives';
import { CHIBI_AVATARS, AVATAR_BG_SWATCHES } from '../lib/avatars';
import { verifyPasscodeMatch, createAdminToken, requireAdminAuth } from '../lib/adminAuth';

// Kunci jawaban resmi 10 level (mengikuti SEED_CHALLENGES di mockDb.ts)
const LEVEL_ANSWERS: Record<number, string> = {
  1: 'B',
  2: 'ridha', // uji case-insensitive & trimmed
  3: 'A',
  4: ' html ',
  5: 'B',
  6: 'C',
  7: 'KeNaLi',
  8: 'B',
  9: 'B',
  10: 'B',
};

interface SimPlayerProfile {
  name: string;
  avatarId: string;
  avatarColor: string;
  wrongLevels: number[]; // level mana yang sengaja dijawab salah
}

const TEN_PLAYERS: SimPlayerProfile[] = [
  { name: 'Raka', avatarId: CHIBI_AVATARS[0].id, avatarColor: AVATAR_BG_SWATCHES[0].hex, wrongLevels: [] }, // 10/10 sempurna (Kandidat Juara 1)
  { name: 'Nadia', avatarId: CHIBI_AVATARS[1].id, avatarColor: AVATAR_BG_SWATCHES[1].hex, wrongLevels: [2] }, // 9/10 benar (Kandidat Juara 2)
  { name: 'Bagas', avatarId: CHIBI_AVATARS[2].id, avatarColor: AVATAR_BG_SWATCHES[2].hex, wrongLevels: [4, 7] }, // 8/10 benar (Kandidat Juara 3)
  { name: 'Sinta', avatarId: CHIBI_AVATARS[3].id, avatarColor: AVATAR_BG_SWATCHES[3].hex, wrongLevels: [1, 5, 9] }, // 7/10 benar
  { name: 'Dimas', avatarId: CHIBI_AVATARS[4].id, avatarColor: AVATAR_BG_SWATCHES[4].hex, wrongLevels: [2, 3, 6, 8] }, // 6/10 benar
  { name: 'Citra', avatarId: CHIBI_AVATARS[5].id, avatarColor: AVATAR_BG_SWATCHES[5].hex, wrongLevels: [1, 2, 4, 6, 10] }, // 5/10 benar
  { name: 'Fajar', avatarId: CHIBI_AVATARS[6].id, avatarColor: AVATAR_BG_SWATCHES[0].hex, wrongLevels: [1, 3, 5, 7, 9, 10] }, // 4/10 benar
  { name: 'Laras', avatarId: CHIBI_AVATARS[7].id, avatarColor: AVATAR_BG_SWATCHES[1].hex, wrongLevels: [1, 2, 3, 4, 5, 6, 7] }, // 3/10 benar
  { name: 'Taufik', avatarId: CHIBI_AVATARS[0].id, avatarColor: AVATAR_BG_SWATCHES[2].hex, wrongLevels: [1, 2, 3, 4, 5, 6, 8, 9] }, // 2/10 benar
  { name: 'Vina', avatarId: CHIBI_AVATARS[1].id, avatarColor: AVATAR_BG_SWATCHES[3].hex, wrongLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9] }, // 1/10 benar
];

async function runFullTenPlayerSimulation() {
  console.log('\n======================================================================');
  console.log('🏁 FULL E2E TEST: 10 PESERTA BERMAIN BERSAMAAN HINGGA PODIUM JUARA');
  console.log('======================================================================\n');

  // 0. Bersihkan arena sebelum mulai
  await resetTournament({ mode: 'ALL_USERS', skipArchive: true });

  // 1. Uji Gerbang Passcode Panitia
  console.log('👉 [Fase 1] Verifikasi Gerbang Kode Panitia...');
  const validPass = process.env.ADMIN_SECRET_PASSCODE || 'generatics2026';
  assert.strictEqual(verifyPasscodeMatch('asal-tebak'), false);
  assert.strictEqual(verifyPasscodeMatch(validPass), true);
  const adminCookieToken = createAdminToken();
  assert.strictEqual(requireAdminAuth(adminCookieToken).authorized, true);
  assert.strictEqual(requireAdminAuth('token-palsu').authorized, false);
  console.log('  ✅ Kode panitia & sesi HMAC terverifikasi.\n');

  // 2. Registrasi 10 Peserta Bersamaan + Pilih ChibiAvatar
  console.log('👉 [Fase 2] 10 Peserta mendaftar bersamaan dengan ChibiAvatar masing-masing...');
  const regResults = await Promise.all(
    TEN_PLAYERS.map((p) =>
      registerUser({
        name: p.name,
        avatarId: p.avatarId,
        avatarColor: p.avatarColor,
      })
    )
  );

  const players = regResults.map((r, i) => {
    assert.ok(r.success && r.user, `Gagal daftar ${TEN_PLAYERS[i].name}: ${r.error}`);
    return {
      ...TEN_PLAYERS[i],
      id: r.user.id,
    };
  });

  // Uji ganti karakter di Lobby oleh peserta terakhir (Vina)
  const avatarUpdateRes = await updateParticipantAvatar(players[9].id, 'rubah-piksel', '#FB7185');
  assert.ok(avatarUpdateRes.success && avatarUpdateRes.user?.avatar_id === 'rubah-piksel');
  players[9].avatarId = 'rubah-piksel';
  players[9].avatarColor = '#FB7185';

  const lobbyList = await getLeaderboard();
  assert.strictEqual(lobbyList.users.length, 10, 'Harus ada tepat 10 peserta di Ruang Tunggu');
  console.log(`  ✅ ${lobbyList.users.length} peserta standby dengan ChibiAvatar siap di Lobby.\n`);

  // 3. Panitia Mulai Pertandingan (Durasi 15 Menit)
  console.log('👉 [Fase 3] Panitia memulai pertandingan (durasi 15 menit)...');
  const startRes = await updateEventState({ status: 'RUNNING', duration_minutes: 15 });
  assert.ok(startRes.success && startRes.state?.status === 'RUNNING');
  assert.strictEqual(startRes.state.duration_minutes, 15);
  assert.strictEqual(startRes.state.seconds_remaining, 900);

  const liveState = await getEventState();
  assert.ok(liveState.state.seconds_remaining <= 900 && liveState.state.seconds_remaining >= 898);
  console.log(`  ✅ Pertandingan berjalan (${liveState.state.seconds_remaining}s tersisa, sinkron).\n`);

  // 4. Babak 1 (Soal 1 s.d. 4) dikerjakan bersamaan oleh 10 peserta
  console.log('👉 [Fase 4] 10 Peserta mengerjakan Soal 1–4 secara bersamaan...');
  for (let level = 1; level <= 4; level++) {
    // Pastikan kunci jawaban tidak pernah bocor ke client lewat getChallenge
    const chRes = await getChallenge(level);
    assert.ok(chRes.success && chRes.challenge);
    assert.strictEqual((chRes.challenge as unknown as Record<string, unknown>).flag_answer, undefined);

    await Promise.all(
      players.map(async (p) => {
        const shouldFail = p.wrongLevels.includes(level);
        const answer = shouldFail ? 'JAWABAN_NGASAL' : LEVEL_ANSWERS[level];
        const sub = await submitFlag({ userId: p.id, level, inputFlag: answer });
        assert.ok(sub.success, `${p.name} gagal submit Soal ${level}: ${sub.error}`);
        assert.strictEqual(sub.is_correct, !shouldFail);
        assert.strictEqual(sub.next_level, level + 1);
      })
    );
  }

  // Uji proteksi One-Shot & anti lompat level
  const dupAttempt = await submitFlag({ userId: players[0].id, level: 4, inputFlag: 'html' });
  assert.strictEqual(dupAttempt.success, false, 'One-Shot harus menolak submit ulang Soal 4');
  const skipAttempt = await submitFlag({ userId: players[0].id, level: 8, inputFlag: 'B' });
  assert.strictEqual(skipAttempt.success, false, 'Peserta tidak boleh lompat langsung ke Soal 8');
  console.log('  ✅ Soal 1–4 selesai bersamaan; aturan One-Shot & berurutan terbukti terjaga.\n');

  // 5. Kotak Bonus (BonusBox) & 4 Kartu Aksi (ActionCard) di Tengah Pertandingan
  console.log('👉 [Fase 5] Panitia meluncurkan Kotak Bonus (rebutan 3 tercepat)...');
  const dropRes = await triggerAirDrop();
  assert.ok(dropRes.success && dropRes.airDropId);

  // 5 peserta berebut bersamaan — hanya 3 tercepat yang boleh lolos!
  const claimRace = await Promise.all([
    claimAirDrop(players[0].id, dropRes.airDropId),
    claimAirDrop(players[1].id, dropRes.airDropId),
    claimAirDrop(players[2].id, dropRes.airDropId),
    claimAirDrop(players[3].id, dropRes.airDropId),
    claimAirDrop(players[4].id, dropRes.airDropId),
  ]);
  const winnersCount = claimRace.filter((r) => r.success).length;
  const rejectedCount = claimRace.filter((r) => !r.success).length;
  assert.strictEqual(winnersCount, 3, 'Kotak Bonus wajib hanya menerima 3 klaim');
  assert.strictEqual(rejectedCount, 2, 'Peserta ke-4 dan ke-5 wajib ditolak karena kuota habis');

  const claimWinners = claimRace
    .map((res, idx) => ({ res, player: players[idx] }))
    .filter((item) => item.res.success)
    .map((item) => item.player);

  // Winner 0 aktifkan Poin 2x Lipat
  const skillDouble = await deploySkill({ actorId: claimWinners[0].id, skillType: 'DOUBLE_POINTS' });
  assert.ok(skillDouble.success);

  // Winner 1 aktifkan Beku 15 Detik ke Laras (players[7]) & verifikasi Laras terblokir saat submit
  const freezeTarget = players[7];
  const skillFreeze = await deploySkill({
    actorId: claimWinners[1].id,
    skillType: 'FREEZE_TIME',
    targetId: freezeTarget.id,
  });
  assert.ok(skillFreeze.success);
  const blockedWhileFrozen = await submitFlag({
    userId: freezeTarget.id,
    level: 5,
    inputFlag: LEVEL_ANSWERS[5],
  });
  assert.strictEqual(blockedWhileFrozen.success, false, 'Peserta yang dibekukan tidak boleh bisa submit');

  // Winner 2 aktifkan Curi 100 Poin dari Dimas (players[4]), dan simulasi Kurangi 100 Poin ke Taufik
  const skillSteal = await deploySkill({
    actorId: claimWinners[2].id,
    skillType: 'STEAL_POINTS',
    targetId: players[4].id,
  });
  assert.ok(skillSteal.success);
  const skillDeduct = await deploySkill({
    actorId: claimWinners[0].id,
    skillType: 'DEDUCT_POINTS',
    targetId: players[8].id,
  });
  assert.ok(skillDeduct.success);

  // Cairkan freeze Laras agar bisa lanjut menyelesaikan Soal 5–10 (simulasi 15 detik berlalu)
  const { mockDb } = await import('../lib/mockDb');
  const larasObj = mockDb.getUserById(freezeTarget.id);
  if (larasObj) larasObj.frozen_until = new Date(Date.now() - 1000).toISOString();

  console.log('  ✅ Kotak Bonus (kuota 3 orang) & ke-4 Kartu Aksi (Poin 2x, Beku, Curi 100, Kurangi 100) terbukti berjalan.\n');

  // 6. Babak 2 (Soal 5 s.d. 10) diselesaikan bersamaan hingga tuntas 10/10
  console.log('👉 [Fase 6] Seluruh 10 peserta menyelesaikan Soal 5–10 hingga tuntas...');
  for (let level = 5; level <= 10; level++) {
    await Promise.all(
      players.map(async (p) => {
        const shouldFail = p.wrongLevels.includes(level);
        const answer = shouldFail ? 'SALAH_TOTAL' : LEVEL_ANSWERS[level];
        const sub = await submitFlag({ userId: p.id, level, inputFlag: answer });
        assert.ok(sub.success, `${p.name} gagal submit Soal ${level}: ${sub.error}`);
        assert.strictEqual(sub.is_correct, !shouldFail);
      })
    );
  }
  console.log('  ✅ Semua 10 peserta berhasil menyelesaikan 10 dari 10 soal.\n');

  // 6b. Verifikasi pertandingan otomatis selesai & terarsipkan begitu seluruh peserta tuntas 10/10
  const postFinishState = await getEventState();
  assert.strictEqual(
    postFinishState.state.status,
    'STOPPED',
    'Pertandingan wajib otomatis berstatus STOPPED saat seluruh peserta selesai'
  );
  assert.strictEqual(postFinishState.state.seconds_remaining, 0);

  const autoArchiveBeforeReset = await getMatchArchives();
  assert.ok(
    autoArchiveBeforeReset.archives.length >= 1,
    'Arsip Juara wajib otomatis tersimpan segera setelah pertandingan selesai (sebelum Reset)'
  );
  const archiveCountAfterAutoFinish = autoArchiveBeforeReset.archives.length;
  console.log('  ✅ Auto-Finish & Auto-Archive aktif otomatis saat seluruh 10 peserta selesai.\n');

  // 7. Cek Podium Klasemen Akhir & Pemenang Resmi (Juara 1, 2, 3)
  console.log('👉 [Fase 7] Menentukan Pemenang (Juara 1, 2, 3) & Verifikasi Hasil Akhir...');
  const finalLeaderboard = await getLeaderboard();
  assert.strictEqual(finalLeaderboard.users.length, 10);

  console.log('  📊 KLASEMEN AKHIR 10 PESERTA:');
  finalLeaderboard.users.forEach((u) => {
    assert.strictEqual(u.isFinished, true, `${u.name} harus berstatus Selesai (10/10)`);
    console.log(
      `     #${u.rank} | ${u.name.padEnd(7)} | ${String(u.score).padStart(4)} Poin | Avatar: ${u.avatar_id}`
    );
  });

  const juara1 = finalLeaderboard.users[0];
  const juara2 = finalLeaderboard.users[1];
  const juara3 = finalLeaderboard.users[2];
  assert.strictEqual(juara1.name, 'Raka', 'Raka (10/10 + Streak + 2X) harus menjadi Juara 1');
  assert.ok(juara1.score > juara2.score && juara2.score >= juara3.score);

  // Cek Debrief Juara 1
  const debriefRes = await getUserDebrief(juara1.id);
  assert.ok(debriefRes.success);
  assert.strictEqual(debriefRes.correctCount, 10);
  assert.strictEqual(debriefRes.rank, 1);
  console.log(`\n  🏆 Pemenang Resmi: #1 ${juara1.name} (${juara1.score} Poin), #2 ${juara2.name} (${juara2.score} Poin), #3 ${juara3.name} (${juara3.score} Poin).\n`);

  // 8. Verifikasi Analisis Soal (Quizizz Mode) untuk seluruh 10 Soal
  console.log('👉 [Fase 8] Verifikasi Analisis Akurasi Seluruh 10 Soal...');
  const analysisRes = await getQuestionAnalysis();
  assert.ok(analysisRes.success && analysisRes.data && analysisRes.data.length === 10);
  analysisRes.data.forEach((q) => {
    assert.strictEqual(q.totalSubmissions, 10, `Soal ${q.level} harus memiliki tepat 10 jawaban`);
    assert.strictEqual(q.pendingCount, 0, `Soal ${q.level} tidak boleh menyisakan peserta pending`);
    assert.strictEqual(q.correctCount + q.wrongCount, 10);
  });
  console.log('  ✅ Analisis 10 soal (jumlah benar, salah, & jawaban tercatat) akurat 100%.\n');

  // 9. Akhiri Acara -> Reset -> Otomatis Tersimpan ke Arsip (/history)
  console.log('👉 [Fase 9] Panitia menghentikan acara & Reset -> Verifikasi Auto-Archive...');
  const stopRes = await updateEventState({ status: 'STOPPED' });
  assert.ok(stopRes.success && stopRes.state?.status === 'STOPPED');

  const archiveTitle = 'Simulasi E2E 10 Peserta Bersamaan';
  const resetRes = await resetTournament({
    mode: 'ALL_USERS',
    eventTitle: archiveTitle,
  });
  assert.ok(resetRes.success);
  assert.strictEqual(resetRes.archivedCount, 10, 'Seluruh 10 peserta wajib terarsipkan sebelum reset');

  // Pastikan arena aktif bersih kembali dan sesi lama invalid
  const wipedLb = await getLeaderboard();
  assert.strictEqual(wipedLb.users.length, 0);
  const oldSession = await verifyParticipantSession(juara1.id);
  assert.strictEqual(oldSession.exists, false);

  // Pastikan arsip muncul di /history (getMatchArchives) tanpa duplikasi sesi & dengan Juara 1, 2, 3 lengkap
  const archivesRes = await getMatchArchives();
  assert.strictEqual(
    archivesRes.archives.length,
    archiveCountAfterAutoFinish,
    'Reset tidak boleh membuat duplikat arsip untuk sesi pertandingan yang sama'
  );
  const savedArch = archivesRes.archives.find((a) => a.event_title === archiveTitle);
  assert.ok(savedArch, 'Arsip pertandingan harus tersimpan permanen');
  assert.strictEqual(savedArch.total_participants, 10);
  assert.strictEqual(savedArch.standings[0].name, juara1.name);
  assert.strictEqual(savedArch.standings[0].score, juara1.score);
  assert.strictEqual(savedArch.standings[0].correct_count, 10);
  assert.strictEqual(savedArch.standings[1].name, juara2.name);
  assert.strictEqual(savedArch.standings[2].name, juara3.name);

  // Hapus arsip dummy simulasi agar daftar arsip tetap bersih
  await deleteMatchArchive(savedArch.id);
  console.log('  ✅ Auto-Archive menangkap Juara 1–3 & seluruh 10 peserta sebelum arena direset.\n');

  console.log('======================================================================');
  console.log('🎉 E2E 10 PESERTA BERSAMAAN LULUS 100% — SEMUA FITUR TERBUKTI BERFUNGSI!');
  console.log('======================================================================\n');
}

runFullTenPlayerSimulation().catch((err) => {
  console.error('❌ Simulasi 10 peserta gagal:', err);
  process.exit(1);
});
