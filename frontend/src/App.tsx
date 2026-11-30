import { Navigate, Route, Routes } from 'react-router';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { AppLayout } from './components/AppLayout';
import { AssigneesPage } from './pages/AssigneesPage';
import { AssigneeFormPage } from './pages/AssigneeFormPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectFormPage } from './pages/ProjectFormPage';

export default function App() {
  return (
    <Routes>
      <Route element={<LoginPage />} path="/login" />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route element={<Navigate replace to="/projects" />} path="/" />
          <Route element={<ProjectsPage />} path="/projects" />
          <Route element={<ProjectFormPage />} path="/projects/new" />
          <Route element={<ProjectFormPage />} path="/projects/:id/edit" />
          <Route element={<AssigneesPage />} path="/assignees" />
          <Route element={<AssigneeFormPage />} path="/assignees/new" />
          <Route element={<AssigneeFormPage />} path="/assignees/:id/edit" />
          <Route element={<NotFoundPage />} path="*" />
        </Route>
      </Route>
    </Routes>
  );
}
