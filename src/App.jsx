import "./styles/index.css";
import { Routes, Route } from "react-router-dom";
import About from "./components/About";
import Projects from "./components/Projects";
import Writings from "./components/Writings";
import Post from "./components/Post";
import MusicToggle from "./components/MusicToggle";

function App() {
  return (
    <div className="overflow-x-hidden min-h-screen text-white">
      <MusicToggle />
      <Routes>
        <Route index element={<About />} />
        <Route path="projects" element={<Projects />} />
        <Route path="writings" element={<Writings />} />
        <Route path="writings/:slug" element={<Post />} />
      </Routes>
    </div>
  );
}

export default App;
