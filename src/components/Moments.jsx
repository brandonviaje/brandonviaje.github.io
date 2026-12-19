import { useEffect, useState } from "react";
import NavBar from "./NavBar";
import { moments } from "../moments";

const jp = { fontFamily: '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", Meiryo, sans-serif' };
const stripEmoji = (s) => s.replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").trim();
const SFX = { friends: "ワイワイ", food: "パクパク", places: "キラキラ" };
const sfxFor = (m) => (m.video ? "ドドド" : (SFX[m.tag] ?? "ドン!"));

const reduceMotion =
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ───────── media ───────── */
function Photo({ moment, className = "" }) {
  const style = { objectPosition: moment.focus ?? "50% 30%" };
  if (moment.video) {
    return (
      <video
        src={moment.src}
        aria-label={moment.caption}
        autoPlay={!reduceMotion}
        controls={reduceMotion}
        muted
        loop
        playsInline
        preload="metadata"
        className={`block w-full ${className}`}
        style={style}
      />
    );
  }
  return <img src={moment.src} alt={moment.caption} loading="lazy" className={`block w-full ${className}`} style={style} />;
}

// Width / height of every photo and clip, measured once in the browser.
function useAspects(list) {
  const [aspects, setAspects] = useState({});
  useEffect(() => {
    let alive = true;
    const done = (key, ratio) => alive && setAspects((a) => ({ ...a, [key]: ratio }));
    list.forEach((m) => {
      if (m.video) {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.onloadedmetadata = () => done(m.photo, v.videoWidth / v.videoHeight);
        v.onerror = () => done(m.photo, 0.75);
        v.src = m.src;
      } else {
        const img = new Image();
        img.onload = () => done(m.photo, img.naturalWidth / img.naturalHeight);
        img.onerror = () => done(m.photo, 0.75);
        img.src = m.src;
      }
    });
    return () => {
      alive = false;
    };
  }, [list]);
  return aspects;
}

/* ───────── page layout ───────── */

const SPANS = {
  tall: "col-span-2 row-span-3", 
  halfTall: "col-span-3 row-span-4", 
  wide: "col-span-4 row-span-3", 
  halfLow: "col-span-3 row-span-2", 
  full: "col-span-6 row-span-3",
};
const CLIPS = [
  "polygon(0 0,100% 0,96% 100%,0 100%)",
  "polygon(6% 0,100% 0,100% 100%,0 100%)",
  "polygon(0 0,100% 0,100% 95%,0 100%)",
  "polygon(0 0,100% 0,100% 100%,4% 100%)",
  "polygon(0 4%,100% 0,100% 100%,0 100%)",
  "polygon(0 0,94% 0,100% 100%,0 100%)",
];
const BLOCKS_PER_PAGE = 3;

function layoutPages(items, aspects) {
  const ratio = items.map((m) => aspects[m.photo] ?? 0.75);
  const orient = ratio.map((r) => (r > 1.15 ? "L" : "P"));
  const blocks = [];
  let i = 0;
  let lastWasTriple = false;
  while (i < items.length) {
    const [a, b, c] = [orient[i], orient[i + 1], orient[i + 2]];
    let slots;
    if (a === "L" && ratio[i] > 1.6) slots = ["full"];
    else if (a === "P" && b === "P" && c === "P" && !lastWasTriple) slots = ["tall", "tall", "tall"];
    else if (a === "L" && b === "L") slots = ["halfLow", "halfLow"];
    else if (a === "L" && b === "P") slots = ["wide", "tall"];
    else if (a === "P" && b === "L") slots = ["tall", "wide"];
    else if (a === "P" && b === "P") slots = ["halfTall", "halfTall"];
    else if (a === "L") slots = ["full"];
    else slots = ["tall", "tbc"];
    lastWasTriple = slots.length === 3;
    let k = 0;
    blocks.push(
      slots.map((s) => (s === "tbc" ? { tbc: true, span: SPANS.wide } : { span: SPANS[s], index: i + k++ }))
    );
    i += k;
  }
  const pages = [];
  for (let p = 0; p < blocks.length; p += BLOCKS_PER_PAGE) pages.push(blocks.slice(p, p + BLOCKS_PER_PAGE).flat());
  return pages;
}

/* ───────── caption labels ───────── */

// caption styles rotate panel to panel, all in plain manga black and white.
const LABELS = [
  { kind: "narration", pos: "left-2 top-2 sm:left-3 sm:top-3", sfx: "bottom-2 right-3" },
  { kind: "vertical", pos: "right-2 top-2 sm:right-3 sm:top-3", sfx: "bottom-2 left-3" },
  { kind: "inverted", pos: "bottom-2 left-2 sm:bottom-3 sm:left-3", sfx: "right-3 top-2" },
  { kind: "scene", pos: "left-1/2 top-2 -translate-x-1/2 sm:top-3", sfx: "bottom-2 right-3" },
  { kind: "aside", pos: "bottom-2 right-2 sm:bottom-3 sm:right-3", sfx: "left-3 top-2" },
];
// vertical captions only fit short text
const labelFor = (i, text) => {
  const l = LABELS[i % LABELS.length];
  return l.kind === "vertical" && text.length > 16 ? { ...l, kind: "narration", pos: "left-2 top-2 sm:left-3 sm:top-3" } : l;
};

function Label({ kind, text, big = false }) {
  const size = big ? "text-sm sm:text-lg" : "text-[9px] sm:text-[11px]";
  if (kind === "narration") {
    // the classic boxed narrator caption
    return (
      <span
        className={`block -rotate-1 bg-white font-bold uppercase leading-tight tracking-wide text-black shadow-[3px_3px_0_#000] ${size} ${
          big ? "border-[3px] border-black px-4 py-2" : "border-2 border-black px-2 py-1"
        }`}
      >
        {text}
      </span>
    );
  }
  if (kind === "vertical") {
    // tall caption read top to bottom, like Japanese lettering
    return (
      <span
        className={`block border-black bg-white font-bold uppercase leading-none tracking-[0.15em] text-black ${size} ${
          big ? "border-[3px] px-2 py-3" : "border-2 px-1 py-2"
        }`}
        style={{ writingMode: "vertical-rl" }}
      >
        {text}
      </span>
    );
  }
  if (kind === "inverted") {
    // black flashback box with a thin inner rule
    return (
      <span className={`block bg-black ${big ? "p-1" : "p-[3px]"}`}>
        <span
          className={`block border border-white/80 font-semibold uppercase italic leading-tight text-white ${size} ${big ? "tracking-wider" : "tracking-normal sm:tracking-wider"} ${
            big ? "px-4 py-2" : "px-2 py-1"
          }`}
        >
          {text}
        </span>
      </span>
    );
  }
  if (kind === "scene") {
    return (
      <span
        className={`block text-balance border-black bg-white text-center font-serif uppercase leading-tight text-black ${size} ${
          big ? "border-[5px] border-double px-5 py-1.5 tracking-[0.2em]" : "border-[4px] border-double px-2 py-0.5 tracking-[0.08em] sm:px-2.5 sm:tracking-[0.2em]"
        }`}
      >
        {`—\u00A0${text}\u00A0—`}
      </span>
    );
  }
  return (
    <span
      className={`block -rotate-3 font-bold italic lowercase leading-tight text-black ${big ? "text-base sm:text-2xl" : "text-[10px] sm:text-sm"}`}
      style={{ WebkitTextStroke: big ? "5px #fff" : "3px #fff", paintOrder: "stroke fill" }}
    >
      ↖ {text}
    </span>
  );
}

const SFX_COLORS = [
  ["#fde047", "#f97316"], // yellow → orange
  ["#67e8f9", "#2563eb"], // cyan → blue
  ["#f0abfc", "#7e22ce"], // pink → purple
  ["#f9a8d4", "#e11d48"], // pink → red
  ["#bef264", "#16a34a"], // lime → green
];
const sfxFill = ([from, to], shadow) => ({
  backgroundImage: `linear-gradient(180deg, ${from} 15%, ${to} 85%)`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  filter: `drop-shadow(${shadow} ${shadow} 0 #000)`,
});

function Sfx({ m, i, className = "", big = false }) {
  const menacing = i % 5 === 2;
  return (
    <span
      aria-hidden="true"
      className={`absolute z-10 font-black ${className} ${
        menacing ? (big ? "text-4xl sm:text-6xl" : "text-lg sm:text-3xl") : big ? "text-5xl sm:text-7xl" : "text-xl sm:text-4xl"
      }`}
      style={{
        ...jp,
        ...sfxFill(SFX_COLORS[i % SFX_COLORS.length], big ? "4px" : "2px"),
        WebkitTextStroke: big ? "2.5px #000" : "1.5px #000",
        rotate: menacing ? "0deg" : `${i % 2 ? 10 : -12}deg`,
        writingMode: menacing ? "vertical-rl" : undefined,
        letterSpacing: menacing ? "-0.1em" : undefined,
      }}
    >
      {menacing ? "ゴゴゴゴ" : sfxFor(m)}
    </span>
  );
}

/* ───────── panels ───────── */
const speedLines = {
  background: "repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.9) 0deg 1.2deg, transparent 1.2deg 7deg)",
  WebkitMaskImage: "radial-gradient(circle, transparent 35%, #000 75%)",
  maskImage: "radial-gradient(circle, transparent 35%, #000 75%)",
};
const actionLines = {
  background: "repeating-linear-gradient(180deg, rgba(255,255,255,.85) 0 1px, transparent 1px 7px)",
  WebkitMaskImage: "linear-gradient(90deg, #000, transparent 45%)",
  maskImage: "linear-gradient(90deg, #000, transparent 45%)",
};
const toneFade = {
  backgroundImage: "radial-gradient(#000 1px, transparent 1.4px)",
  backgroundSize: "5px 5px",
  WebkitMaskImage: "linear-gradient(0deg, #000, transparent 55%)",
  maskImage: "linear-gradient(0deg, #000, transparent 55%)",
};
const flash = { background: "radial-gradient(circle, transparent 45%, rgba(255,255,255,.75) 100%)" };
const EFFECTS = [null, toneFade, null, speedLines, flash, actionLines];

const screentone = {
  backgroundColor: "#fff",
  backgroundImage: "radial-gradient(#000 .9px, transparent 1.3px)",
  backgroundSize: "5px 5px",
};

function Panel({ m, i, span, onOpen }) {
  const clip = CLIPS[i % CLIPS.length];
  const text = stripEmoji(m.caption);
  const label = labelFor(i, text);
  const effect = EFFECTS[i % EFFECTS.length];
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open: ${m.caption}`}
      className={`group relative ${span} transition-transform duration-200 hover:z-10 hover:scale-[1.04] focus-visible:z-10 focus-visible:scale-[1.04]`}
    >
      <span className="absolute inset-0 bg-black" style={{ clipPath: clip }} />
      <span className="absolute inset-[3px] overflow-hidden bg-white" style={{ clipPath: clip }}>
        <Photo
          moment={m}
          className="h-full object-cover contrast-125 grayscale transition-[filter] duration-300 group-hover:contrast-100 group-hover:grayscale-0 group-focus-visible:contrast-100 group-focus-visible:grayscale-0"
        />
        <span
          className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0"
          style={{ backgroundImage: "radial-gradient(#000 .8px, transparent 1.2px)", backgroundSize: "4px 4px" }}
        />
        {effect && (
          <span
            className="pointer-events-none absolute inset-0 transition-opacity duration-300 group-hover:opacity-0 group-focus-visible:opacity-0"
            style={effect}
          />
        )}
      </span>
      <span className={`absolute z-10 max-w-[80%] ${label.pos}`}>
        <Label kind={label.kind} text={text} />
      </span>
      {(i % 3 !== 1 || i % 5 === 2) && <Sfx m={m} i={i} className={label.sfx} />}
    </button>
  );
}

function ToBeContinued({ span }) {
  return (
    <div className={`relative ${span}`} aria-hidden="true">
      <span className="absolute inset-0 bg-black" style={{ clipPath: CLIPS[1] }} />
      <span
        className="absolute inset-[3px] flex flex-col items-center justify-center gap-1"
        style={{ clipPath: CLIPS[1], ...screentone }}
      >
        <span
          className="px-3 text-3xl font-black sm:text-5xl"
          style={{ ...jp, ...sfxFill(SFX_COLORS[2], "3px"), WebkitTextStroke: "1.5px #000" }}
        >
          つづく…
        </span>
        <span className="bg-white px-2 text-[10px] font-bold uppercase tracking-[0.3em] text-black sm:text-xs">
          to be continued
        </span>
      </span>
    </div>
  );
}

/* ───────── enlarged panel ───────── */

const ZOOM_SHAPES = [
  { clip: "polygon(0 0,100% 0,96% 100%,0 100%)", pad: "0 4.5% 0 0" },
  { clip: "polygon(4% 0,100% 0,100% 100%,0 100%)", pad: "0 0 0 4.5%" },
  { clip: "polygon(0 0,96% 0,100% 100%,0 100%)", pad: "0 4.5% 0 0" },
  { clip: "polygon(0 0,100% 0,100% 100%,4% 100%)", pad: "0 0 0 4.5%" },
];
const focusLines = [
  "repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.09) 0deg .8deg, transparent .8deg 4.5deg)",
  "radial-gradient(circle, rgba(0,0,0,.95) 25%, rgba(0,0,0,.82))",
].join(",");

function MangaZoom({ m, i, onClose }) {
  const shape = ZOOM_SHAPES[i % ZOOM_SHAPES.length];
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const media = "block max-h-[70vh] max-w-full";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={m.caption}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-6 sm:p-12"
      style={{ background: focusLines }}
    >
      <button
        type="button"
        autoFocus
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-3 text-3xl text-gray-300 hover:text-white"
      >
        ×
      </button>
      <div onClick={(e) => e.stopPropagation()} className="manga-zoom relative max-w-[min(92vw,56rem)]">
        <div className="bg-black p-[5px]" style={{ clipPath: shape.clip }}>
          <div style={{ clipPath: shape.clip, padding: shape.pad, ...screentone }}>
            {m.video ? (
              <video src={m.src} aria-label={m.caption} autoPlay muted loop playsInline className={media} />
            ) : (
              <img src={m.src} alt={m.caption} className={media} />
            )}
          </div>
        </div>
        <span className="manga-label absolute -left-3 -top-6 z-10 max-w-[75%] origin-bottom-left sm:-left-8">
          <Label kind={labelFor(i, stripEmoji(m.caption)).kind} text={stripEmoji(m.caption)} big />
        </span>
        <Sfx m={m} i={i} big className="-bottom-6 right-0 sm:-right-8" />
      </div>
      <p className="absolute bottom-3 font-mono text-[10px] tracking-widest text-white/50">click outside or press esc</p>
    </div>
  );
}

/* ───────── page ───────── */

function Moments() {
  const [open, setOpen] = useState(null);
  const aspects = useAspects(moments);
  const ready = moments.every((m) => m.photo in aspects);
  const pages = ready ? layoutPages(moments, aspects) : [];

  return (
    <section className="flex justify-center text-[#F6F8FF]">
      <div className="mt-16 mb-24 flex w-full max-w-2xl flex-col px-6 sm:px-8">
        <NavBar />

        {/* visible only to screen readers, so page still has title */}
        <h1 className="sr-only">Moments</h1>

        {moments.length === 0 ? (
          <p className="mt-16 text-gray-400">nothing here yet, coming s00n.</p>
        ) : (
          <>
            <div className="mt-16 space-y-8">
              {pages.map((blocks, pg) => (
                <div
                  key={pg}
                  className="rounded-sm bg-white p-3 shadow-2xl shadow-black/60 sm:p-4"
                  style={{ containerType: "inline-size" }}
                >
                  <div className="mb-2 flex justify-between text-[10px] font-bold uppercase text-black">
                    <span style={jp}>第1話 · moments</span>
                    <span>p. {pg + 1}</span>
                  </div>
                  <div className="grid grid-cols-6 gap-2.5" style={{ gridAutoRows: "calc((100cqw - 50px) / 6)" }}>
                    {blocks.map((p) =>
                      p.tbc ? (
                        <ToBeContinued key="tbc" span={p.span} />
                      ) : (
                        <Panel
                          key={moments[p.index].photo}
                          m={moments[p.index]}
                          i={p.index}
                          span={p.span}
                          onOpen={() => setOpen(p.index)}
                        />
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-gray-500">hover a panel for color · click to open it full size</p>
          </>
        )}
      </div>

      {open !== null && <MangaZoom m={moments[open]} i={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

export default Moments;
