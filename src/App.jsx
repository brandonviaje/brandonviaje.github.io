import "./styles/index.css";
import { Routes, Route } from "react-router-dom";
import About from "./components/About";
import Projects from "./components/Projects";
import Writings from "./components/Writings";
import Post from "./components/Post";
import Moments from "./components/Moments";
import MusicToggle from "./components/MusicToggle";

function App() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden text-white">
      <MusicToggle />
      <main className="flex-1">
        <Routes>
          <Route index element={<About />} />
          <Route path="projects" element={<Projects />} />
          <Route path="writings" element={<Writings />} />
          <Route path="writings/:slug" element={<Post />} />
          <Route path="moments" element={<Moments />} />
        </Routes>
      </main>
      <footer className="pb-6 text-center text-xs tracking-wide text-gray-500">© {new Date().getFullYear()} Brandon Viaje</footer>
    </div>
  );
}

export default App;
