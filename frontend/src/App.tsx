import { Route, Routes } from 'react-router-dom';
import { HeroBanner } from './components/HeroBanner';
import { Navbar } from './components/Navbar';
import { AuthPage } from './pages/AuthPage';

const notWiredYet = async () => undefined;

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar user={null} onLogout={() => undefined} />
      <Routes>
        <Route path="/" element={<HeroBanner />} />
        <Route path="/login" element={<AuthPage mode="login" onSubmit={notWiredYet} />} />
        <Route path="/register" element={<AuthPage mode="register" onSubmit={notWiredYet} />} />
      </Routes>
    </div>
  );
}
