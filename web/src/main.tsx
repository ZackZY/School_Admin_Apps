import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { Classes, Teachers } from './lists';
import { ClassForm, TeacherForm } from './forms';
import './styles.css';

function Portal() {
  return <BrowserRouter>
    <header className="topbar">
      <NavLink to="/classes" className="brand" aria-label="School Portal home">
        <svg width="30" height="30" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path d="M2 10.5 14 5l12 5.5L14 16 2 10.5Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
          <path d="M7 13v5c3.8 3.2 10.2 3.2 14 0v-5M25 11v7" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
        </svg>School Portal
      </NavLink>
      <nav aria-label="School administration"><NavLink to="/classes">Classes</NavLink><NavLink to="/teachers">Teachers</NavLink></nav>
    </header>
    <main><Routes>
      <Route path="/" element={<Navigate replace to="/classes" />} />
      <Route path="/classes" element={<Classes />} />
      <Route path="/classes/new" element={<ClassForm />} />
      <Route path="/teachers" element={<Teachers />} />
      <Route path="/teachers/new" element={<TeacherForm />} />
      <Route path="*" element={<Navigate replace to="/classes" />} />
    </Routes></main>
  </BrowserRouter>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Portal /></StrictMode>);
