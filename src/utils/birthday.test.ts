import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIRTHDAY_MESSAGE_TEMPLATES,
  buildBirthdayMessageFromTemplate,
  buildIsoDobFromParts,
  buildShareUrl,
  collectWishPhotos,
  computeBirthdayStats,
  derivePasscodeFromDob,
  formatDobTypingInput,
  isValidDateOfBirth,
  isValidPasscode,
  isValidWishId,
  parseRouteFromSearch,
  parseTypedDobToIso,
  validateWishInput,
} from './birthday';

test('formatDobTypingInput, parseTypedDobToIso, and buildIsoDobFromParts support AD & BS typing', () => {
  assert.equal(formatDobTypingInput('14052002'), '14/05/2002');
  assert.equal(formatDobTypingInput('14-05-2002'), '14/05/2002');
  assert.equal(formatDobTypingInput('2002-05-14'), '14/05/2002');
  assert.equal(formatDobTypingInput('14'), '14');

  const ref = new Date('2026-12-04T12:00:00Z');
  assert.equal(parseTypedDobToIso('14/05/2002', ref), '2002-05-14');
  assert.equal(parseTypedDobToIso('14-05-2002', ref), '2002-05-14');
  assert.equal(parseTypedDobToIso('2002-05-14', ref), '2002-05-14');
  assert.equal(parseTypedDobToIso('14052002', ref), '2002-05-14');
  assert.equal(parseTypedDobToIso('31/02/2002', ref), null);

  assert.equal(buildIsoDobFromParts('5', '7', '2002', ref), '2002-07-05');
  assert.equal(buildIsoDobFromParts('20', '05', '2067', ref), '2067-05-20');
  assert.equal(buildIsoDobFromParts('20', '67', '2002', ref), null);
});

test('derivePasscodeFromDob and isValidPasscode work deterministically', () => {
  assert.equal(derivePasscodeFromDob('2001-05-14'), '1405');
  assert.equal(derivePasscodeFromDob('2000-12-04'), '0412');
  assert.equal(isValidPasscode('1405'), true);
  assert.equal(isValidPasscode('123'), false);
  assert.equal(isValidPasscode('abcd'), false);
});

test('isValidDateOfBirth validates AD bounds and Bikram Sambat B.S. dates', () => {
  const ref = new Date('2026-12-04T12:00:00Z');
  assert.equal(isValidDateOfBirth('2000-05-14', ref), true);
  assert.equal(isValidDateOfBirth('2026-12-04', ref), true);
  assert.equal(isValidDateOfBirth('2026-12-05', ref), false);
  assert.equal(isValidDateOfBirth('2001-02-29', ref), false);
  assert.equal(isValidDateOfBirth('2000-02-29', ref), true);
  assert.equal(isValidDateOfBirth('14-05-2000', ref), false);
  assert.equal(isValidDateOfBirth('2067-02-32', ref), true);
  assert.equal(isValidDateOfBirth('2099-01-01', ref), false);

  const bsStats = computeBirthdayStats('2060-05-14', ref);
  assert.equal(bsStats.isBikramSambat, true);
  assert.equal(bsStats.formattedDob, 'Bhadra 14, 2060 B.S.');
  assert.equal(bsStats.currentAge, 23);
});

test('buildBirthdayMessageFromTemplate generates personalized Happy Birthday messages', () => {
  assert.equal(BIRTHDAY_MESSAGE_TEMPLATES.length >= 6, true);
  for (const tpl of BIRTHDAY_MESSAGE_TEMPLATES) {
    const msg = buildBirthdayMessageFromTemplate(tpl.id, 'Sita', '2002-05-14', 'Ritesh');
    assert.ok(msg.includes('Sita'));
    assert.ok(/birthday/i.test(msg));
    assert.ok(msg.includes('Ritesh'));
    assert.ok(msg.length <= 600);
  }
});

test('computeBirthdayStats calculates exact birthday today, age, and countdown', () => {
  const ref = new Date(2026, 11, 4);
  const todayStats = computeBirthdayStats('1998-12-04', ref);
  assert.equal(todayStats.isBirthdayToday, true);
  assert.equal(todayStats.currentAge, 28);
  assert.equal(todayStats.turningAge, 28);
  assert.equal(todayStats.daysUntilNextBirthday, 0);
  assert.equal(todayStats.zodiacSign, 'Sagittarius');

  const upcomingStats = computeBirthdayStats('2002-12-10', ref);
  assert.equal(upcomingStats.isBirthdayToday, false);
  assert.equal(upcomingStats.currentAge, 23);
  assert.equal(upcomingStats.turningAge, 24);
  assert.equal(upcomingStats.daysUntilNextBirthday, 6);
});

test('validateWishInput catches missing required fields and invalid passcode', () => {
  const ref = new Date(2026, 11, 4);
  const invalid = validateWishInput(
    {
      recipientName: '   ',
      senderName: '',
      dateOfBirth: '',
      passcode: '',
      message: '',
      photoDataUrl: '',
      secondaryPhotoDataUrl: '',
      musicType: 'preset',
      musicPresetId: 'classic-piano',
      musicTitle: 'Classic Birthday Piano',
      theme: 'blush',
    },
    ref
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.recipientName);
  assert.ok(invalid.errors.dateOfBirth);
  assert.ok(invalid.errors.passcode);

  const valid = validateWishInput(
    {
      recipientName: 'Sita Gurung',
      senderName: 'Ramesh',
      dateOfBirth: '2001-08-19',
      passcode: '1908',
      message: 'Happy Birthday!',
      photoDataUrl: '',
      secondaryPhotoDataUrl: '',
      musicType: 'preset',
      musicPresetId: 'classic-piano',
      musicTitle: 'Classic Birthday Piano',
      theme: 'blush',
    },
    ref
  );
  assert.equal(valid.valid, true);
});

test('share URL building and route parsing handle wish and create routes without admin', () => {
  const url = buildShareUrl('https://example.com/', 'abc12345XYZ');
  assert.equal(url, 'https://example.com/?wish=abc12345XYZ');
  assert.deepEqual(parseRouteFromSearch('?wish=abc12345XYZ', '/'), {
    view: 'wish',
    wishId: 'abc12345XYZ',
  });
  assert.deepEqual(parseRouteFromSearch('', '/wish/abc12345XYZ'), {
    view: 'wish',
    wishId: 'abc12345XYZ',
  });
  assert.deepEqual(parseRouteFromSearch('?admin=1', '/'), {
    view: 'create',
    wishId: null,
  });
  assert.deepEqual(parseRouteFromSearch('', '/'), {
    view: 'create',
    wishId: null,
  });
  assert.equal(isValidWishId('abc12345XYZ'), true);
  assert.equal(isValidWishId('bad'), false);
});

test('collectWishPhotos normalizes up to 5 photos from array or legacy fields', () => {
  const fromArray = collectWishPhotos({
    photos: ['a', 'b', 'c', 'd', 'e', 'f'],
  });
  assert.deepEqual(fromArray, ['a', 'b', 'c', 'd', 'e']);

  const fromFields = collectWishPhotos({
    photoDataUrl: 'p1',
    secondaryPhotoDataUrl: 'p2',
    photo3DataUrl: 'p3',
    photo4DataUrl: '',
    photo5DataUrl: 'p5',
  });
  assert.deepEqual(fromFields, ['p1', 'p2', 'p3', 'p5']);
});

test('share URL building maps ais-dev preview URLs to public ais-pre URLs and preserves localhost', () => {
  assert.equal(
    buildShareUrl('https://ais-dev-abc123.asia-southeast1.run.app/', 'wish1234'),
    'https://ais-pre-abc123.asia-southeast1.run.app/?wish=wish1234'
  );
  assert.equal(
    buildShareUrl('http://localhost:3000/', 'wish1234'),
    'http://localhost:3000/?wish=wish1234'
  );
});


