import { useRef, useState } from "react";
import { HiSpeakerWave, HiSpeakerXMark } from "react-icons/hi2";

function MusicToggle() {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const toggle = async () => {
    const audio = audioRef.current;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    try {
      audio.volume = 0.3;
      await audio.play();
      setPlaying(true);
    } catch (err) {
      console.warn("Could not play music:", err);
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}music.mp3`}
        loop
        preload="none"
      />
      <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3">
        {playing && (
          <p className="text-xs text-gray-400">
            "Bossa Antigua" by Kevin MacLeod (
            <a
              href="https://incompetech.com"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-white"
            >
              incompetech.com
            </a>
            ), CC BY
          </p>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause music" : "Play calming music"}
          aria-pressed={playing}
          className="rounded-full bg-white/10 p-3 text-gray-300 backdrop-blur transition hover:bg-white/20 hover:text-white"
        >
          {playing ? <HiSpeakerWave size={20} /> : <HiSpeakerXMark size={20} />}
        </button>
      </div>
    </>
  );
}

export default MusicToggle;
