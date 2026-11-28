import assert from 'assert';
import { registerUser } from '../app/actions/registerUser';
import {
  updateParticipantAvatar,
  verifyParticipantSession,
} from '../app/actions/participantSession';
import { getLeaderboard } from '../app/actions/getLeaderboard';
import { updateEventState } from '../app/actions/updateEventState';
import { submitFlag } from '../app/actions/submitFlag';
import { resetTournament } from '../app/actions/resetTournament';
import {
  getMatchArchives,
  saveManualArchive,
  deleteMatchArchive,
} from '../app/actions/matchArchives';
import {
  createAdminToken,
  requireAdminAuth,
  verifyPasscodeMatch,
} from '../lib/adminAuth';

async function runV2RefactorTest() {
  console.log('\n============================================================');
  console.log('🧪 E2E VERIFICATION: V2 REFACTOR (CHIBI, AUTH GUARD, ARCHIVES)');
  console.log('============================================================\n');

  // Ensure clean start without saving test seed to archives
  await resetTournament({ mode: 'ALL_USERS', skipArchive: true });

  // 1. Admin Auth Guard Tests
  console.log('👉 [1] Verifying Admin Passcode Guard & HMAC token validation...');
  const expectedPasscode = process.env.ADMIN_SECRET_PASSCODE || 'generatics2026';
  assert.strictEqual(verifyPasscodeMatch('salah123'), false, 'Should reject invalid passcode');
  assert.strictEqual(verifyPasscodeMatch(expectedPasscode), true, 'Should accept valid passcode');

  const validToken = createAdminToken();
  assert.strictEqual(requireAdminAuth(validToken).authorized, true, 'Valid token should authorize');
  assert.strictEqual(requireAdminAuth('forged.token').authorized, false, 'Forged token must be rejected');
  assert.strictEqual(requireAdminAuth('').authorized, false, 'Empty token must be rejected');
  console.log('  ✅ Admin passcode & HMAC session checks passed.');

  // 2. ChibiAvatar Registration & Switching Tests
  console.log('👉 [2] Registering participants with ChibiAvatar presets...');
  const p1Res = await registerUser({
    name: 'Nadia',
    avatarId: 'kucing-hoodie',
    avatarColor: '#A3EA2A',
  });
  const p2Res = await registerUser({
    name: 'Bagas',
    avatarId: 'robot-mini',
    avatarColor: '#0BC2CF',
  });
  const p3Res = await registerUser({
    name: 'Rafi',
    avatarId: 'rubah-piksel',
    avatarColor: '#F59E0B',
  });
  assert.ok(p1Res.success && p1Res.user, 'Nadia registration failed');
  assert.ok(p2Res.success && p2Res.user, 'Bagas registration failed');
  assert.ok(p3Res.success && p3Res.user, 'Rafi registration failed');

  assert.strictEqual(p1Res.user.avatar_id, 'kucing-hoodie');
  assert.strictEqual(p1Res.user.avatar_color, '#A3EA2A');

  const switchRes = await updateParticipantAvatar(p1Res.user.id, 'alien-kampus', '#FB7185');
  assert.ok(switchRes.success && switchRes.user, 'Avatar switch in lobby failed');
  assert.strictEqual(switchRes.user.avatar_id, 'alien-kampus');
  assert.strictEqual(switchRes.user.avatar_color, '#FB7185');

  const lbRes = await getLeaderboard();
  const nadiaRow = lbRes.users.find((u) => u.id === p1Res.user!.id);
  assert.strictEqual(nadiaRow?.avatar_id, 'alien-kampus', 'Leaderboard must reflect updated ChibiAvatar');
  console.log('  ✅ ChibiAvatar registration, lobby switching, and leaderboard propagation passed.');

  // 3. Gameplay Submissions & Streak Verification
  console.log('👉 [3] Running gameplay submissions (One-Shot + Streak)...');
  await updateEventState({ status: 'RUNNING', duration_minutes: 15 });

  // Nadia answers Level 1 & 2 correctly
  const n1 = await submitFlag({ userId: p1Res.user.id, level: 1, inputFlag: 'B' });
  const n2 = await submitFlag({ userId: p1Res.user.id, level: 2, inputFlag: 'ridha' });
  assert.strictEqual(n1.is_correct, true);
  assert.strictEqual(n2.is_correct, true);

  // Duplicate attempt rejected
  const dup = await submitFlag({ userId: p1Res.user.id, level: 2, inputFlag: 'ridha' });
  assert.strictEqual(dup.success, false, 'One-Shot duplicate must be rejected');

  // Bagas answers Level 1 correctly, Rafi answers wrong
  await submitFlag({ userId: p2Res.user.id, level: 1, inputFlag: 'B' });
  const r1 = await submitFlag({ userId: p3Res.user.id, level: 1, inputFlag: 'D' });
  assert.strictEqual(r1.is_correct, false);
  console.log('  ✅ Core gameplay invariants preserved.');

  // 4. Auto-Archive on Tournament Reset
  console.log('👉 [4] Resetting tournament and verifying automatic MatchArchive creation...');
  const resetRes = await resetTournament({
    mode: 'ALL_USERS',
    eventTitle: 'Mini CTF Generatics Otomatis',
  });
  assert.ok(resetRes.success, 'Reset failed');
  assert.strictEqual(resetRes.archivedCount, 3, 'Expected 3 participants archived automatically');

  // Verify arena cleared & stale session returns exists: false
  const postResetLb = await getLeaderboard();
  assert.strictEqual(postResetLb.users.length, 0, 'Active leaderboard must be empty after ALL_USERS reset');
  const staleCheck = await verifyParticipantSession(p1Res.user.id);
  assert.strictEqual(staleCheck.exists, false, 'Wiped user session must report exists=false');

  // Verify MatchArchive snapshot
  const archivesRes = await getMatchArchives();
  assert.ok(archivesRes.success);
  const autoArch = archivesRes.archives.find((a) => a.event_title === 'Mini CTF Generatics Otomatis');
  assert.ok(autoArch, 'Auto-archived match must exist in getMatchArchives()');
  assert.strictEqual(autoArch.total_participants, 3);
  assert.strictEqual(autoArch.standings[0].name, 'Nadia');
  assert.strictEqual(autoArch.standings[0].avatar_id, 'alien-kampus');
  assert.strictEqual(autoArch.standings[0].score, 200);
  assert.strictEqual(autoArch.standings[0].correct_count, 2);
  assert.strictEqual(autoArch.standings[2].name, 'Rafi');
  assert.strictEqual(autoArch.standings[2].wrong_count, 1);
  console.log('  ✅ Auto-archive captured Top 3 standings + ChibiAvatars before clearing active tables.');

  // 5. Manual Archive Entry & Deletion (HCCB / PSDM Legacy Recording)
  console.log('👉 [5] Testing manual archive entry for past event winners...');
  const manualRes = await saveManualArchive({
    event_title: 'Mini CTF Generatics Pekan Lalu (HCCB)',
    event_date: '2026-11-21T10:00:00.000Z',
    duration_minutes: 30,
    standings: [
      {
        rank: 1,
        name: 'Juara Satu',
        avatar_id: 'ksatria-kopi',
        avatar_color: '#F59E0B',
        score: 2150,
        correct_count: 9,
        wrong_count: 1,
        finished: true,
      },
      {
        rank: 2,
        name: 'Juara Dua',
        avatar_id: 'bebek-koding',
        avatar_color: '#0BC2CF',
        score: 1850,
        correct_count: 8,
        wrong_count: 2,
        finished: true,
      },
      {
        rank: 3,
        name: 'Juara Tiga',
        avatar_id: 'ninja-sinyal',
        avatar_color: '#A3EA2A',
        score: 1500,
        correct_count: 7,
        wrong_count: 3,
        finished: true,
      },
    ],
  });
  assert.ok(manualRes.success && manualRes.archive, 'Manual archive save failed');

  const updatedArchives = await getMatchArchives();
  const manualFound = updatedArchives.archives.find(
    (a) => a.id === manualRes.archive!.id
  );
  assert.ok(manualFound && manualFound.standings.length === 3);

  // Clean up test archives
  await deleteMatchArchive(autoArch.id);
  await deleteMatchArchive(manualRes.archive.id);
  console.log('  ✅ Manual archive CRUD & cleanup passed.');

  console.log('\n============================================================');
  console.log('🎉 ALL V2 REFACTOR END-TO-END TESTS PASSED!');
  console.log('============================================================\n');
}

runV2RefactorTest().catch((err) => {
  console.error('❌ V2 refactor test failed:', err);
  process.exit(1);
});
