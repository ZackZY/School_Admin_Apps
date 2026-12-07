import type { Pool } from 'pg';
import { normalizeEmail, type ClassInput, type SchoolClass, type Teacher } from '../../shared/school.js';

export async function listTeachers(pool: Pool, availableOnly: boolean) {
  const result = await pool.query<Teacher>(`
    SELECT t.name, t.subject, t.email, t.contact_number AS "contactNumber"
    FROM teachers t
    WHERE NOT $1::boolean OR NOT EXISTS (
      SELECT 1 FROM classes c WHERE c.form_teacher_id = t.id
    )
    ORDER BY t.id`, [availableOnly]);
  return result.rows;
}

export async function addTeacher(pool: Pool, teacher: Teacher) {
  await pool.query(
    'INSERT INTO teachers (name, subject, email, contact_number) VALUES ($1, $2, $3, $4)',
    [teacher.name.trim(), teacher.subject, normalizeEmail(teacher.email), teacher.contactNumber.trim().replace(' ', '')],
  );
}

export async function listClasses(pool: Pool) {
  const result = await pool.query<SchoolClass>(`
    SELECT c.level, c.name, json_build_object('name', t.name) AS "formTeacher"
    FROM classes c JOIN teachers t ON t.id = c.form_teacher_id
    ORDER BY c.id`);
  return result.rows;
}

export async function addClass(pool: Pool, input: ClassInput) {
  const result = await pool.query(`
    INSERT INTO classes (level, name, form_teacher_id)
    SELECT $1, $2, id FROM teachers WHERE email = $3`,
    [input.level, input.name.trim(), normalizeEmail(input.teacherEmail)]);
  return result.rowCount === 1;
}
