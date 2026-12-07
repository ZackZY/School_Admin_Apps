CREATE TABLE teachers (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL CHECK (btrim(name) <> ''),
    subject text NOT NULL,
    email text NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
    contact_number text NOT NULL CHECK (contact_number ~ '^[0-9]{8}$')
);

CREATE TABLE classes (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level text NOT NULL,
    name text NOT NULL CHECK (btrim(name) <> ''),
    form_teacher_id integer NOT NULL UNIQUE REFERENCES teachers(id)
);
