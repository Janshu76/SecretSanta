import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { BackgroundMusicPlayer } from "./components/BackgroundMusicPlayer";
import { SnowfallCanvas } from "./components/SnowfallCanvas";
import { AdminPage } from "./pages/AdminPage";
import { CreateRoomPage } from "./pages/CreateRoomPage";
import { RevealPage } from "./pages/RevealPage";
import { RoomPage } from "./pages/RoomPage";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CreateRoomPage />} />
        <Route path="/r/:roomCode" element={<RoomPage />} />
        <Route path="/r/:roomCode/reveal" element={<RevealPage />} />
        <Route path="/r/:roomCode/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Persistent falling & settling snow overlay across all scenes */}
      <SnowfallCanvas />
      {/* Persistent slow ambient music player floating above the snowbank */}
      <BackgroundMusicPlayer />
    </BrowserRouter>
  );
};
