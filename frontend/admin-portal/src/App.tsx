import { Routes, Route, Navigate } from 'react-router-dom'
import { AdminAppShell } from './components/layout/AdminAppShell'
import { AdminDashboard } from './pages/AdminDashboard'
import { QuestionsList } from './pages/QuestionsList'
import { QuestionEditor } from './pages/QuestionEditor'

function App() {
  return (
    <AdminAppShell>
      <Routes>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/questions" element={<QuestionsList />} />
        <Route path="/admin/questions/new" element={<QuestionEditor />} />
        <Route path="/admin/questions/:id/edit" element={<QuestionEditor />} />
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminAppShell>
  )
}

export default App
