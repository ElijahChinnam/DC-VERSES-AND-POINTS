import { useEffect, useRef, useState } from "react";
import { Muxer, ArrayBufferTarget } from "mp4-muxer";

/* ------------------------------------------------------------------ */
/*  Video constants                                                    */
/* ------------------------------------------------------------------ */
const W = 1920;
const H = 1080;
const FPS = 60;
const SLIDE_SEC = 5;
const FRAMES_PER_SLIDE = FPS * SLIDE_SEC;

const PANEL_X = 960; // right half starts here
const PAD = 90; // padding inside the right half
const TEXT_W = W - PANEL_X - PAD * 2; // 780px of text width

const POINT_PAD = 240; // side padding for point slides (text area = 1440px wide)
const BOX_H = 120; // height of the "#1" box
const BOX_STROKE = 4;

// Timing (seconds inside each 5s slide)
const ENTER_START = 0.5;
const EXIT_START = 4.5;
const WORD_DUR = 0.3; // each word's own animation length
const WINDOW = 0.5; // enter / exit window (all words must finish inside it)
const RISE = 44; // px travelled by the ascend animation

const EN_FONT = '"Inter", "Segoe UI", Arial, sans-serif';
const TE_FONT = '"Ramabhadra", "Noto Sans Telugu", "Nirmala UI", sans-serif';

/* ------------------------------------------------------------------ */
/*  Book names (index = position in the JSON files)                    */
/* ------------------------------------------------------------------ */
const BOOKS = [
  ["Genesis", "gen", "ge", "gn"],
  ["Exodus", "exod", "ex", "exo"],
  ["Leviticus", "lev", "lv"],
  ["Numbers", "num", "nu", "nm"],
  ["Deuteronomy", "deut", "dt", "deu"],
  ["Joshua", "josh", "jos"],
  ["Judges", "judg", "jdg", "jg"],
  ["Ruth", "ru"],
  ["1 Samuel", "1sam", "1sa", "1sm"],
  ["2 Samuel", "2sam", "2sa", "2sm"],
  ["1 Kings", "1kgs", "1ki"],
  ["2 Kings", "2kgs", "2ki"],
  ["1 Chronicles", "1chron", "1chr", "1ch"],
  ["2 Chronicles", "2chron", "2chr", "2ch"],
  ["Ezra", "ezr"],
  ["Nehemiah", "neh"],
  ["Esther", "est"],
  ["Job"],
  ["Psalms", "psalm", "ps", "psa", "pslm"],
  ["Proverbs", "prov", "pro", "prv"],
  ["Ecclesiastes", "eccl", "ecc", "eccles"],
  ["Song of Solomon", "songofsongs", "song", "sos", "sng", "canticles"],
  ["Isaiah", "isa"],
  ["Jeremiah", "jer"],
  ["Lamentations", "lam"],
  ["Ezekiel", "ezek", "eze"],
  ["Daniel", "dan"],
  ["Hosea", "hos"],
  ["Joel"],
  ["Amos"],
  ["Obadiah", "obad", "oba"],
  ["Jonah", "jon"],
  ["Micah", "mic"],
  ["Nahum", "nah"],
  ["Habakkuk", "hab"],
  ["Zephaniah", "zeph", "zep"],
  ["Haggai", "hag"],
  ["Zechariah", "zech", "zec"],
  ["Malachi", "mal"],
  ["Matthew", "matt", "mt"],
  ["Mark", "mrk", "mk"],
  ["Luke", "lk"],
  ["John", "jn", "jhn"],
  ["Acts", "act"],
  ["Romans", "rom", "ro"],
  ["1 Corinthians", "1cor", "1co"],
  ["2 Corinthians", "2cor", "2co"],
  ["Galatians", "gal"],
  ["Ephesians", "eph"],
  ["Philippians", "phil", "php"],
  ["Colossians", "col"],
  ["1 Thessalonians", "1thess", "1th"],
  ["2 Thessalonians", "2thess", "2th"],
  ["1 Timothy", "1tim", "1ti"],
  ["2 Timothy", "2tim", "2ti"],
  ["Titus", "tit"],
  ["Philemon", "phlm", "phm"],
  ["Hebrews", "heb"],
  ["James", "jas", "jm"],
  ["1 Peter", "1pet", "1pe", "1pt"],
  ["2 Peter", "2pet", "2pe", "2pt"],
  ["1 John", "1jn", "1jo", "1jhn"],
  ["2 John", "2jn", "2jo", "2jhn"],
  ["3 John", "3jn", "3jo", "3jhn"],
  ["Jude"],
  ["Revelation", "rev", "revelations", "rv"],
];

const TELUGU_BOOKS = [
  "ఆదికాండము", "నిర్గమకాండము", "లేవీయకాండము", "సంఖ్యాకాండము", "ద్వితీయోపదేశకాండము",
  "యెహోషువ", "న్యాయాధిపతులు", "రూతు", "1 సమూయేలు", "2 సమూయేలు",
  "1 రాజులు", "2 రాజులు", "1 దినవృత్తాంతములు", "2 దినవృత్తాంతములు", "ఎజ్రా",
  "నెహెమ్యా", "ఎస్తేరు", "యోబు", "కీర్తనలు", "సామెతలు",
  "ప్రసంగి", "పరమగీతము", "యెషయా", "యిర్మీయా", "విలాపవాక్యములు",
  "యెహెజ్కేలు", "దానియేలు", "హోషేయ", "యోవేలు", "ఆమోసు",
  "ఓబద్యా", "యోనా", "మీకా", "నహూము", "హబక్కూకు",
  "జెఫన్యా", "హగ్గయి", "జెకర్యా", "మలాకీ", "మత్తయి",
  "మార్కు", "లూకా", "యోహాను", "అపొస్తలుల కార్యములు", "రోమీయులకు",
  "1 కొరింథీయులకు", "2 కొరింథీయులకు", "గలతీయులకు", "ఎఫెసీయులకు", "ఫిలిప్పీయులకు",
  "కొలొస్సయులకు", "1 థెస్సలొనీకయులకు", "2 థెస్సలొనీకయులకు", "1 తిమోతికి", "2 తిమోతికి",
  "తీతుకు", "ఫిలేమోనుకు", "హెబ్రీయులకు", "యాకోబు", "1 పేతురు",
  "2 పేతురు", "1 యోహాను", "2 యోహాను", "3 యోహాను", "యూదా",
  "ప్రకటన గ్రంథము",
];

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const BOOK_LOOKUP = (() => {
  const map = new Map();
  BOOKS.forEach(([name, ...aliases], idx) => {
    map.set(norm(name), idx);
    aliases.forEach((a) => map.set(norm(a), idx));
  });
  return map;
})();

/** "Romans 1:1-3" -> [ {…1:1}, {…1:2}, {…1:3} ] (null if invalid) */
function parseReference(line) {
  const m = line
    .trim()
    .match(/^(.+?)\s+(\d+)\s*:\s*(\d+)(?:\s*[-–—]\s*(\d+))?$/);
  if (!m) return null;
  const book = BOOK_LOOKUP.get(norm(m[1]));
  if (book === undefined) return null;
  const chapter = parseInt(m[2], 10);
  const from = parseInt(m[3], 10);
  const to = m[4] ? parseInt(m[4], 10) : from;
  if (to < from) return null;

  const refs = [];
  for (let verse = from; verse <= to; verse++) {
    refs.push({
      book,
      chapter,
      verse,
      // e.g. యోహాను / John 3 : 16
      label: `${TELUGU_BOOKS[book]} / ${BOOKS[book][0]}` + " " + `${chapter} : ${verse}`,
    });
  }
  return refs;
}

function parsePoints(text) {
  const blocks = text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim().replace(/\s*\n\s*/g, " "))
    .filter(Boolean);

  if (!blocks.length) throw new Error("Enter at least one point.");
  if (blocks.length % 2 !== 0) {
    throw new Error(
      "Each point needs a Telugu line and an English line, separated by an empty line. One of them is missing."
    );
  }

  const slides = [];
  for (let i = 0; i < blocks.length; i += 2) {
    slides.push({
      type: "point",
      number: i / 2 + 1,
      telugu: blocks[i],
      english: blocks[i + 1],
    });
  }
  return slides;
}

// slides -> editable text: reference, Telugu, English, each separated by an empty line
function slidesToText(slides) {
  return slides
    .map((s) => `${s.label}\n\n${s.telugu}\n\n${s.english}`)
    .join("\n\n");
}

// edited text -> slides (blocks of three: reference, Telugu, English)
function parseVerseText(text) {
  const blocks = text
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim().replace(/\s*\n\s*/g, " "))
    .filter(Boolean);

  if (!blocks.length) throw new Error("There are no verses to generate.");
  if (blocks.length % 3 !== 0) {
    throw new Error(
      "Each verse needs three parts: the reference, the Telugu verse and the English verse, with an empty line between them. One of them is missing."
    );
  }

  const slides = [];
  for (let i = 0; i < blocks.length; i += 3) {
    slides.push({
      type: "verse",
      label: blocks[i],
      telugu: blocks[i + 1],
      english: blocks[i + 2],
    });
  }
  return slides;
}

function getVerse(bible, ref) {
  const t = bible?.[ref.book]?.[ref.chapter - 1]?.[ref.verse - 1];
  return typeof t === "string" ? t.trim() : null;
}

/* ------------------------------------------------------------------ */
/*  Text layout (done once per slide, drawing is then just math)       */
/* ------------------------------------------------------------------ */
function wrapWords(ctx, text, font, maxW, originX) {
  ctx.font = font;
  const space = ctx.measureText(" ").width;
  const words = text.split(/\s+/).filter(Boolean);
  const rows = [];
  let cur = [];
  let curW = 0;
  for (const w of words) {
    const ww = ctx.measureText(w).width;
    if (cur.length && curW + space + ww > maxW) {
      rows.push({ words: cur, width: curW });
      cur = [];
      curW = 0;
    }
    const x = cur.length ? curW + space : 0;
    cur.push({ text: w, x });
    curW = x + ww;
  }
  if (cur.length) rows.push({ words: cur, width: curW });

  // absolute x, each row centered inside [originX, originX + maxW]
  return rows.map(({ words, width }) =>
    words.map((wd) => ({ ...wd, x: originX + wd.x + (maxW - width) / 2 }))
  );
}

/** Builds lines = [{ words:[{text,x}], y, font, color }] for one slide. */
function buildLayout(ctx, slide) {
  // Change this order if you want English on top: ["ref", "en", "te"]
  const ORDER = ["ref", "te", "en"];

  for (let size = 46; size >= 20; size -= 2) {
    const blocks = {
      ref: {
        text: slide.label,
        font: `400 ${Math.round(size * 0.72)}px ${TE_FONT}`, // Telugu + English on one line
        lh: size * 1.5,
        color: "#ffffff", // white
        gap: 44,
      },
      te: {
        text: slide.telugu,
        font: `400 ${size}px ${TE_FONT}`,
        lh: size * 1.75,
        color: "#fde047", // Tailwind yellow-300
        gap: 40,
      },
      en: {
        text: slide.english,
        font: `400 ${Math.round(size * 0.92)}px ${EN_FONT}`,
        lh: size * 1.45,
        color: "#ffffff", // white
        gap: 0,
      },
    };

    const built = ORDER.map((key) => {
      const b = blocks[key];
      return { ...b, lines: wrapWords(ctx, b.text, b.font, TEXT_W, PANEL_X + PAD) };
    });

    const total = built.reduce(
      (sum, b, i) =>
        sum + b.lines.length * b.lh + (i < built.length - 1 ? b.gap : 0),
      0
    );

    if (total <= H - PAD * 2 || size === 20) {
      let y = (H - total) / 2;
      const lines = [];
      built.forEach((b, i) => {
        b.lines.forEach((words) => {
          lines.push({
            words,
            y: y + b.lh / 2,
            font: b.font,
            color: b.color,
          });
          y += b.lh;
        });
        if (i < built.length - 1) y += b.gap;
      });
      return lines;
    }
  }
  return [];
}

function buildPointLayout(ctx, slide) {
  const maxW = W - POINT_PAD * 2;
  const label = `# ${slide.number}`; // space between # and the number
  const numFont = `italic 400 72px ${EN_FONT}`; // italic, not bold, bigger

  for (let size = 72; size >= 28; size -= 2) { // was 56 -> 24
    const te = {
      font: `400 ${size}px ${TE_FONT}`,
      lh: size * 1.75,
      color: "#fde047", // Tailwind yellow-300
    };
    const en = {
      font: `400 ${Math.round(size * 0.92)}px ${EN_FONT}`,
      lh: size * 1.45,
      color: "#ffffff",
    };
    const teLines = wrapWords(ctx, slide.telugu, te.font, maxW, POINT_PAD);
    const enLines = wrapWords(ctx, slide.english, en.font, maxW, POINT_PAD);

    const GAP_BOX = 60;
    const GAP_TEXT = 40;
    const total =
      BOX_H + GAP_BOX + teLines.length * te.lh + GAP_TEXT + enLines.length * en.lh;

    if (total <= H - PAD * 2 || size === 28) {
      let y = (H - total) / 2;

      // number box, centered on the whole screen
      ctx.font = numFont;
      const numW = ctx.measureText(label).width;
      const boxW = Math.max(180, numW + 90);
      const box = { x: (W - boxW) / 2, y, w: boxW, h: BOX_H };

      const lines = [
        {
          words: [{ text: label, x: (W - numW) / 2 }],
          y: y + BOX_H / 2,
          font: numFont,
          color: "#ffffff",
        },
      ];
      y += BOX_H + GAP_BOX;

      teLines.forEach((words) => {
        lines.push({ words, y: y + te.lh / 2, font: te.font, color: te.color });
        y += te.lh;
      });
      y += GAP_TEXT;
      enLines.forEach((words) => {
        lines.push({ words, y: y + en.lh / 2, font: en.font, color: en.color });
        y += en.lh;
      });

      return { type: "point", lines, box };
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Frame renderer                                                     */
/* ------------------------------------------------------------------ */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const easeIn = (p) => p * p * p;

// CSS-style 45deg gradient (bottom-left -> top-right) over any rectangle
function drawGradient(ctx, x, y, w, h) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const len = (w + h) * Math.SQRT1_2;
  const d = Math.SQRT1_2 * (len / 2);
  const grad = ctx.createLinearGradient(cx - d, cy + d, cx + d, cy - d);
  grad.addColorStop(0, "#1a1054");
  grad.addColorStop(1, "#255ff1");
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
}

// Word-by-word ascend, used by both verse and point slides
function drawLines(ctx, lines, t) {
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    const n = line.words.length;
    const stagger = n > 1 ? (WINDOW - WORD_DUR) / (n - 1) : 0;

    line.words.forEach((word, i) => {
      const delay = i * stagger;
      let alpha;
      let dy;
      if (t < EXIT_START) {
        const p = easeOut(clamp01((t - ENTER_START - delay) / WORD_DUR));
        alpha = p;
        dy = (1 - p) * RISE;
      } else {
        const q = easeIn(clamp01((t - EXIT_START - delay) / WORD_DUR));
        alpha = 1 - q;
        dy = -q * RISE;
      }
      if (alpha <= 0.001) return;
      ctx.globalAlpha = alpha;
      ctx.fillText(word.text, word.x, line.y + dy);
    });
  }
  ctx.globalAlpha = 1;
}

// Four lines grow from dots at the corners and meet to form a box.
// p = 0 -> nothing, p = 1 -> complete box
function drawBox(ctx, box, p) {
  if (p <= 0) return;
  const { x, y, w, h } = box;
  const edges = [
    [x, y, x + w, y], // top: left -> right
    [x + w, y, x + w, y + h], // right: top -> bottom
    [x + w, y + h, x, y + h], // bottom: right -> left
    [x, y + h, x, y], // left: bottom -> top
  ];
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = BOX_STROKE;
  ctx.lineCap = "square";
  ctx.beginPath();
  for (const [sx, sy, ex, ey] of edges) {
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (ex - sx) * p, sy + (ey - sy) * p);
  }
  ctx.stroke();
}

function drawVerseFrame(ctx, layout, t) {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, PANEL_X, H);
  drawGradient(ctx, PANEL_X, 0, W - PANEL_X, H);
  if (t < ENTER_START) return;
  drawLines(ctx, layout.lines, t);
}

function drawPointFrame(ctx, layout, t) {
  drawGradient(ctx, 0, 0, W, H); // full screen
  if (t < ENTER_START) return;

  // box draws in during 0.5s-1.0s and shrinks back to dots during 4.5s-5.0s
  const p =
    t < EXIT_START
      ? easeOut(clamp01((t - ENTER_START) / WINDOW))
      : 1 - easeIn(clamp01((t - EXIT_START) / WINDOW));
  drawBox(ctx, layout.box, p);
  drawLines(ctx, layout.lines, t);
}

function drawSlide(ctx, layout, t) {
  if (layout.type === "point") drawPointFrame(ctx, layout, t);
  else drawVerseFrame(ctx, layout, t);
}

/* ------------------------------------------------------------------ */
/*  App                                                                */
/* ------------------------------------------------------------------ */
export default function App() {
  const [mode, setMode] = useState("verse"); // "verse" | "point"
  const [verseInput, setVerseInput] = useState("John 3:16\nRomans 1:1-3\nJohn 10:27");
  const [pointInput, setPointInput] = useState(
    "మొదటి పాయింట్ ఇక్కడ రాయండి\n\nWrite the first point here\n\nరెండవ పాయింట్ ఇక్కడ రాయండి\n\nWrite the second point here"
  );
  const [videoUrl, setVideoUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const urlRef = useRef(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalText, setModalText] = useState("");
  const [modalError, setModalError] = useState("");
  const [loadingVerses, setLoadingVerses] = useState(false);

  // Load fonts used by the canvas
  useEffect(() => {
    if (document.getElementById("verse-fonts")) return;
    const link = document.createElement("link");
    link.id = "verse-fonts";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,700;1,400&family=Ramabhadra&display=swap";
    document.head.appendChild(link);
  }, []);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    []
  );

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => e.key === "Escape" && setModalOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  // Renders the video from a ready list of slides (verse or point)
  const renderVideo = async (slides) => {
    setError("");
    setInfo("");
    setBusy(true);
    setProgress(0);
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setVideoUrl(null);

    try {
      // Fonts + canvas
      setInfo("Preparing fonts…");
      await Promise.all([
        document.fonts.load(`400 40px ${TE_FONT}`, "తెలుగు"),
        document.fonts.load(`400 40px ${EN_FONT}`, "Verse"),
        document.fonts.load(`italic 400 72px ${EN_FONT}`, "# 1"),
      ]);

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d", { alpha: false });

      const layouts = slides.map((s) =>
        s.type === "point"
          ? buildPointLayout(ctx, s)
          : { type: "verse", lines: buildLayout(ctx, s) }
      );

      // Encode 1920x1080 @ 60fps H.264 into an MP4
      const muxer = new Muxer({
        target: new ArrayBufferTarget(),
        video: { codec: "avc", width: W, height: H },
        fastStart: "in-memory",
      });

      let encoderError = null;
      const encoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => {
          encoderError = e;
        },
      });
      encoder.configure({
        codec: "avc1.64002A",
        width: W,
        height: H,
        bitrate: 10_000_000,
        framerate: FPS,
      });

      setInfo("Rendering frames…");
      const totalFrames = slides.length * FRAMES_PER_SLIDE;

      for (let i = 0; i < totalFrames; i++) {
        if (encoderError) throw encoderError;

        const slideIdx = Math.floor(i / FRAMES_PER_SLIDE);
        const t = (i % FRAMES_PER_SLIDE) / FPS;
        drawSlide(ctx, layouts[slideIdx], t);

        const frame = new VideoFrame(canvas, {
          timestamp: Math.round((i * 1_000_000) / FPS),
          duration: Math.round(1_000_000 / FPS),
        });
        encoder.encode(frame, { keyFrame: i % FPS === 0 });
        frame.close();

        while (encoder.encodeQueueSize > 8) {
          await new Promise((r) => setTimeout(r, 0));
        }
        if (i % 20 === 0) {
          setProgress(i / totalFrames);
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      await encoder.flush();
      encoder.close();
      if (encoderError) throw encoderError;
      muxer.finalize();

      // Preview
      const blob = new Blob([muxer.target.buffer], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setVideoUrl(url);
      setProgress(1);
      setInfo(
        `${slides.length} slide${slides.length > 1 ? "s" : ""} · ${slides.length * SLIDE_SEC
        } seconds · 1920×1080 · 60 fps`
      );
    } catch (e) {
      console.error(e);
      setError(e?.message || "Something went wrong while generating the video.");
      setInfo("");
    } finally {
      setBusy(false);
    }
  };

  // The main Generate button
  const handleGenerate = async () => {
    setError("");
    setInfo("");

    if (typeof VideoEncoder === "undefined") {
      setError("This browser has no WebCodecs support. Open the app in Chrome or Edge.");
      return;
    }

    // Point mode: generate straight away
    if (mode === "point") {
      let slides;
      try {
        slides = parsePoints(pointInput);
      } catch (e) {
        setError(e.message);
        return;
      }
      renderVideo(slides);
      return;
    }

    // Verse mode: load the verses and open the verification modal
    setLoadingVerses(true);
    try {
      const rawLines = verseInput.split("\n").map((l) => l.trim()).filter(Boolean);
      if (!rawLines.length) throw new Error("Enter at least one reference, one per line.");

      const refs = [];
      for (const l of rawLines) {
        const parsed = parseReference(l);
        if (!parsed) {
          throw new Error(`Could not read "${l}". Use a format like John 3:16 or Romans 1:1-3.`);
        }
        refs.push(...parsed);
      }

      const [enMod, teMod] = await Promise.all([
        import("./data/New-Living-Translation-NLT.json"),
        import("./data/telugu_bible_new.json"),
      ]);

      const slides = refs.map((r) => {
        const english = getVerse(enMod.default, r);
        const telugu = getVerse(teMod.default, r);
        if (!english || !telugu) {
          throw new Error(`"${r.label}" was not found in the Bible files.`);
        }
        return { type: "verse", label: r.label, english, telugu };
      });

      setModalText(slidesToText(slides));
      setModalError("");
      setModalOpen(true);
    } catch (e) {
      console.error(e);
      setError(e?.message || "Could not load the verses.");
    } finally {
      setLoadingVerses(false);
    }
  };

  // Generate button inside the modal: parse the (edited) text and render
  const handleModalGenerate = () => {
    try {
      const slides = parseVerseText(modalText);
      setModalOpen(false);
      renderVideo(slides);
    } catch (e) {
      setModalError(e.message);
    }
  };

  const handleDownload = () => {
    if (!videoUrl) return;
    const a = document.createElement("a");
    a.href = videoUrl;
    a.download = "verse-video.mp4";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6 text-slate-900">
      {/* Mode toggle, top center */}
      <div className="mb-6 flex justify-center">
        <div className="inline-flex rounded-lg bg-white p-1 shadow-sm ring-1 ring-slate-200" role="group">
          {[
            ["verse", "Verse"],
            ["point", "Point"],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setMode(value)}
              disabled={busy}
              aria-pressed={mode === value}
              className={`rounded-md px-6 py-2 text-sm font-medium transition disabled:cursor-not-allowed ${mode === value
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
                }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[3fr_2fr]">
        {/* LEFT PANEL: video + buttons */}
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-900">
            {videoUrl ? (
              <video
                key={videoUrl}
                src={videoUrl}
                controls
                loop
                className="h-full w-full"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-slate-400">
                {busy
                  ? "Rendering your video…"
                  : "Add references on the right, then press Generate to see the preview."}
              </div>
            )}
          </div>

          {busy && (
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-blue-600 transition-[width] duration-150"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          )}

          <p className="mt-3 min-h-5 text-sm text-slate-500">
            {busy ? `${info} ${Math.round(progress * 100)}%` : info}
          </p>
          {error && (
            <p className="mt-1 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-4 flex gap-3">
            <button
              onClick={handleGenerate}
              disabled={busy || loadingVerses}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Generating…" : loadingVerses ? "Loading verses…" : "Generate"}
            </button>
            <button
              onClick={handleDownload}
              disabled={!videoUrl || busy}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Download
            </button>
          </div>
        </section>

        {/* RIGHT PANEL */}
        <section className="flex flex-col rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          {mode === "verse" ? (
            <>
              <label htmlFor="refs" className="mb-2 font-medium">Bible references</label>
              <textarea
                id="refs"
                value={verseInput}
                onChange={(e) => setVerseInput(e.target.value)}
                spellCheck={false}
                placeholder={"John 3:16\nRomans 1:1-3\nJohn 10:27"}
                className="min-h-80 flex-1 resize-y rounded-lg border border-slate-300 p-3 font-mono text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
              <p className="mt-3 text-sm text-slate-500">
                One reference per line. A range like Romans 1:1-3 becomes three slides.
              </p>
            </>
          ) : (
            <>
              <label htmlFor="points" className="mb-2 font-medium">Points</label>
              <textarea
                id="points"
                value={pointInput}
                onChange={(e) => setPointInput(e.target.value)}
                spellCheck={false}
                placeholder={"Point 1 Telugu\n\nPoint 1 English\n\nPoint 2 Telugu\n\nPoint 2 English"}
                className="min-h-80 flex-1 resize-y rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
              <p className="mt-3 text-sm text-slate-500">
                Write the Telugu point, then the English point, with an empty line
                between every line. Each pair becomes one 5-second slide.
              </p>
            </>
          )}
        </section>
      </div>
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="verify-title"
            className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="verify-title" className="text-xl font-semibold">
              Verification of the Verses
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Edit anything that needs fixing. Each verse is three parts (reference,
              Telugu, English) with an empty line between every part.
            </p>

            <textarea
              value={modalText}
              onChange={(e) => {
                setModalText(e.target.value);
                setModalError("");
              }}
              spellCheck={false}
              autoFocus
              className="mt-4 min-h-96 flex-1 resize-y rounded-lg border border-slate-300 p-3 text-base leading-relaxed outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
            />

            {modalError && (
              <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {modalError}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-medium text-slate-800 transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleModalGenerate}
                className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700"
              >
                Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}