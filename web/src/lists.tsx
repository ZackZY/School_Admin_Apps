import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { SchoolClass, Teacher } from '../../shared/school';
import { useRecords } from './api';

interface ListProps<T> {
  title: string;
  singular: string;
  resource: string;
  columns: string[];
  row: (item: T) => ReactNode[];
}

function RecordList<T>({ title, singular, resource, columns, row }: ListProps<T>) {
  const { items, error, retry } = useRecords<T>(resource);
  const add = <Link className="button primary" to={`/${resource}/new`}><span aria-hidden="true">＋</span> Add {singular}</Link>;
  return <>
    <div className="heading"><h1>{title}</h1>{Boolean(items?.length) && add}</div>
    {error ? <div className="card notice" role="alert">{error} <button onClick={retry}>Retry</button></div>
      : !items ? <p role="status">Loading {resource}…</p>
      : items.length === 0 ? <section className="card empty">
        <p>There are no existing {resource} yet.</p>{add}
      </section>
      : <div className="card table-card"><table aria-label={title}><thead><tr>
        {['#', ...columns].map(column => <th scope="col" key={column}>{column}</th>)}
      </tr></thead><tbody>
        {items.map((item, index) => <tr key={index}><td>{index + 1}</td>
          {row(item).map((value, i) => <td key={columns[i]}>{value}</td>)}
        </tr>)}
      </tbody></table></div>}
  </>;
}

export function Classes() {
  return <RecordList<SchoolClass> title="Classes" singular="Class" resource="classes"
    columns={['Class Level', 'Class Name', 'Form Teacher']} row={c => [c.level, c.name, c.formTeacher.name]} />;
}

export function Teachers() {
  return <RecordList<Teacher> title="Teachers" singular="Teacher" resource="teachers"
    columns={['Name', 'Subject', 'Email', 'Work Contact']}
    row={t => [t.name, t.subject, t.email, t.contactNumber.slice(0, 4) + ' ' + t.contactNumber.slice(4)]} />;
}
