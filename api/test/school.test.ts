import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeEmail, validateClass, validateTeacher, type ClassInput, type Teacher } from '../../shared/school.js';

const teacher: Teacher = {
  name: 'Mary',
  subject: 'Mathematics',
  email: 'mary@example.com',
  contactNumber: '68129414',
};
const schoolClass: ClassInput = { level: 'Primary 1', name: 'Class 1A', teacherEmail: teacher.email };

test('normalizes email case and surrounding whitespace while preserving the local part’s plus tag', () => {
  assert.equal(normalizeEmail('  Mary+School@Example.COM  '), 'mary+school@example.com');
});

test('accepts all nine subjects offered in the teacher form', () => {
  const subjects = [
    'English Language', 'Mother Tongue Language', 'Mathematics', 'Science', 'Art',
    'Music', 'Physical Education', 'Social Studies', 'Character and Citizenship Education',
  ];
  for (const subject of subjects) {
    assert.deepEqual(validateTeacher({ ...teacher, subject }), {}, subject);
  }
});

test('accepts eight contact digits with an optional space between groups of four', () => {
  for (const contactNumber of ['01234567', '0123 4567']) {
    assert.deepEqual(validateTeacher({ ...teacher, contactNumber }), {}, contactNumber);
  }
});

test('rejects short, long, nonnumeric and incorrectly grouped contact numbers', () => {
  for (const contactNumber of ['1234567', '123456789', '123A5678', '12 345678', '1234-5678']) {
    assert.deepEqual(Object.keys(validateTeacher({ ...teacher, contactNumber })), ['contactNumber'], contactNumber);
  }
});

test('flags malformed teacher email addresses and accepts a padded valid address', () => {
  for (const email of ['mary.example.com', 'mary@@example.com', 'mary@example', 'ma ry@example.com']) {
    assert.deepEqual(Object.keys(validateTeacher({ ...teacher, email })), ['email'], email);
  }
  assert.deepEqual(validateTeacher({ ...teacher, email: '  Mary+School@example.com  ' }), {});
});

test('reports all missing teacher fields together and identifies an unsupported subject', () => {
  const empty = { name: '  ', subject: '', email: ' ', contactNumber: '' };
  assert.deepEqual(Object.keys(validateTeacher(empty)).sort(), ['contactNumber', 'email', 'name', 'subject']);
  assert.deepEqual(Object.keys(validateTeacher({ ...teacher, subject: 'Other' })), ['subject']);
});

test('accepts Primary 1 through Primary 6 and flags out-of-range levels', () => {
  for (let grade = 1; grade <= 6; grade++) {
    assert.deepEqual(validateClass({ ...schoolClass, level: `Primary ${grade}` }), {}, `Primary ${grade}`);
  }
  for (const level of ['Primary 0', 'Primary 7']) {
    assert.deepEqual(Object.keys(validateClass({ ...schoolClass, level })), ['level'], level);
  }
});

test('reports missing class level, name and form teacher in one validation pass', () => {
  const errors = validateClass({ level: '', name: '  ', teacherEmail: '  ' });
  assert.deepEqual(Object.keys(errors).sort(), ['level', 'name', 'teacherEmail']);
});
