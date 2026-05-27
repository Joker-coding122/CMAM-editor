import { Navigate, Route, Routes } from "react-router-dom";
import { EmbedHostPage } from "./pages/EmbedHostPage";
import { StandalonePage } from "./pages/StandalonePage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/standalone" replace />} />
      <Route path="/standalone" element={<StandalonePage />} />
      <Route path="/embed" element={<EmbedHostPage />} />
    </Routes>
  );
}
