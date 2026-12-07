export const levels = Array.from({ length: 6 }, (_, index) => `Primary ${index + 1}`);
export const subjects = [
  'English Language', 'Mother Tongue Language', 'Mathematics', 'Science', 'Art',
  'Music', 'Physical Education', 'Social Studies', 'Character and Citizenship Education',
];

export interface Teacher {
  name: string;
  subject: string;
  email: string;
  contactNumber: string;
}

export interface ClassInput {
  level: string;
  name: string;
  teacherEmail: string;
}

export interface SchoolClass {
  level: string;
  name: string;
  formTeacher: { name: string };
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateTeacher(teacher: Teacher): Partial<Record<keyof Teacher, string>> {
  const errors: Partial<Record<keyof Teacher, string>> = {};
  if (!teacher.name.trim()) errors.name = 'Enter a name.';
  if (!subjects.includes(teacher.subject)) errors.subject = 'Select a subject.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(teacher.email.trim())) errors.email = 'This email address is invalid.';
  if (!/^\d{4} ?\d{4}$/.test(teacher.contactNumber.trim())) errors.contactNumber = 'Enter an 8-digit work contact number.';
  return errors;
}

export function validateClass(input: ClassInput): Partial<Record<keyof ClassInput, string>> {
  const errors: Partial<Record<keyof ClassInput, string>> = {};
  if (!levels.includes(input.level)) errors.level = 'Select a class level.';
  if (!input.name.trim()) errors.name = 'Enter a class name.';
  if (!input.teacherEmail.trim()) errors.teacherEmail = 'Assign a form teacher.';
  return errors;
}
