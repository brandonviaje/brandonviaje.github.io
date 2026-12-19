import "./styles/index.css";
import { Routes, Route } from "react-router-dom";
import About from "./components/About";
import Projects from "./components/Projects";
import Moments from "./components/Moments";
import MusicToggle from "./components/MusicToggle";

function App() {
  return (
    <div className="overflow-x-hidden min-h-screen text-white">
      <MusicToggle />
      <Routes>
        <Route index element={<About />} />
        <Route path="projects" element={<Projects />} />
        <Route path="moments" element={<Moments />} />
      </Routes>
    </div>
  );
}

export default App;
