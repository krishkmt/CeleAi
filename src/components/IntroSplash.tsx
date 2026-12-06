import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

interface IntroSplashProps {
  appName: string;
  onContinue: () => void;
}

const FIRST_QUOTE = "Every moment of the Universe is a Masterpiece";

const CURATED_QUOTES = [
  "Tu akela nahi hai, poora brahmand tere saath hai.",
  "Har pal ek kahani hai, bas dil se padhna seekh le.",
  "You are the universe experiencing itself.",
  "Jo aaj hai, wahi sabse khoobsurat pal hai.",
  "Even the darkest night is full of stars.",
  "Dheere chal, brahmand ko bhi koi jaldi nahi hai.",
  "Small steps still orbit toward something beautiful.",
  "Teri kahani abhi shuru hui hai.",
  "Stay soft. The cosmos is gentle with those who are.",
  "Chhoti si khushi bhi ek poori galaxy hoti hai.",
  "Not every light needs to be loud to be seen.",
  "Aaj ka din bhi ek masterpiece hai.",
];

const PARTS = {
  moment: ["moment", "breath", "heartbeat", "sunrise", "silence", "second", "memory"],
  cosmic: ["Universe", "galaxy", "night sky", "cosmos", "endless dark", "ocean of stars"],
  art: ["masterpiece", "miracle", "poem", "work of art", "quiet wonder", "small forever"],
  stuff: ["stardust", "starlight", "ancient fire", "old galaxies", "cosmic dust"],
  small: ["tiny", "quiet", "simple", "ordinary", "fleeting"],
  thing: ["moment", "spark", "light", "star", "day", "dream"],
  hold: [
    "a whole galaxy",
    "infinite light",
    "a universe of its own",
    "a story older than time",
    "a reason to glow",
  ],
  soft: ["gentle", "calm", "soft", "patient", "kind"],
  nat: ["the moon", "the sea", "the morning", "the night sky", "a river"],
  strong: ["fearless", "steady", "brave", "unshaken", "bright"],
  nat2: ["the mountains", "a star", "the sun", "the tide", "a flame"],
  dark: ["Darkness", "Silence", "Distance", "Night"],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const GENERATORS: Array<() => string> = [
  () => `Every ${pick(PARTS.moment)} of the ${pick(PARTS.cosmic)} is a ${pick(PARTS.art)}.`,
  () => `You are made of ${pick(PARTS.stuff)}, so walk like you belong to the ${pick(PARTS.cosmic)}.`,
  () => `Even a ${pick(PARTS.small)} ${pick(PARTS.thing)} can carry ${pick(PARTS.hold)}.`,
  () => `Be ${pick(PARTS.soft)} like ${pick(PARTS.nat)}, and ${pick(PARTS.strong)} like ${pick(PARTS.nat2)}.`,
  () => `${pick(PARTS.dark)} is not the end of the light, it is where the stars begin.`,
  () => `Somewhere in the ${pick(PARTS.cosmic)}, a ${pick(PARTS.thing)} is waiting just for you.`,
  () => `Slow down. The ${pick(PARTS.cosmic)} is in no hurry, and neither are you.`,
  () => `One ${pick(PARTS.moment)} at a time, the ${pick(PARTS.cosmic)} becomes a ${pick(PARTS.art)}.`,
];

export function IntroSplash({ appName, onContinue }: IntroSplashProps) {
  const [quote, setQuote] = useState(FIRST_QUOTE);
  const [quoteKey, setQuoteKey] = useState(0);
  const [quotePhase, setQuotePhase] = useState<"hidden" | "show" | "fade">("hidden");
  const [exitPhase, setExitPhase] = useState<"idle" | "warp" | "out">("idle");

  const seenRef = useRef<Set<string>>(new Set([FIRST_QUOTE]));
  const bagRef = useRef<string[]>([]);
  const exitingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timers.push(id);
      });

    const getNextQuote = (): string => {
      for (let i = 0; i < 40; i++) {
        let candidate: string;
        if (Math.random() < 0.35) {
          if (bagRef.current.length === 0) {
            bagRef.current = CURATED_QUOTES.filter((c) => !seenRef.current.has(c)).sort(
              () => Math.random() - 0.5
            );
          }
          candidate = bagRef.current.pop() || pick(GENERATORS)();
        } else {
          candidate = pick(GENERATORS)();
        }
        if (!seenRef.current.has(candidate)) {
          seenRef.current.add(candidate);
          return candidate;
        }
      }
      seenRef.current.clear();
      return pick(GENERATORS)();
    };

    const runLoop = async () => {
      await wait(2200);
      let current = FIRST_QUOTE;
      let count = 1;

      while (!cancelled && !exitingRef.current) {
        setQuote(current);
        setQuoteKey(count++);
        setQuotePhase("show");
        await wait(5900);
        if (cancelled || exitingRef.current) break;

        setQuotePhase("fade");
        await wait(900);
        if (cancelled || exitingRef.current) break;

        current = getNextQuote();
      }
    };

    void runLoop();

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleContinue = () => {
    if (exitingRef.current) return;
    exitingRef.current = true;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      onContinue();
      return;
    }

    setExitPhase("warp");
    window.setTimeout(() => {
      setExitPhase("out");
    }, 1000);
    window.setTimeout(() => {
      onContinue();
    }, 1900);
  };

  return (
    <div
      className={`splash-root ${exitPhase === "warp" ? "warp" : ""} ${
        exitPhase === "out" ? "warp out" : ""
      }`}
    >
      <div className="splash-lw">
        <div className="splash-logo">
          <div className="splash-orbit" />
          <i />
          <i />
        </div>
      </div>

      <div className="splash-txt">
        <div className="splash-name">{appName}</div>
        <div className="splash-sub">Tera apna AI dost</div>

        <div
          className={`splash-quote ${quotePhase === "show" ? "show" : ""} ${
            quotePhase === "fade" ? "show fade" : ""
          }`}
        >
          <span key={`b-${quoteKey}`} className="base">
            {quotePhase === "hidden" ? "" : quote}
          </span>
          <span key={`g-${quoteKey}`} className="glow" aria-hidden="true">
            {quotePhase === "hidden" ? "" : quote}
          </span>
        </div>

        <button type="button" onClick={handleContinue} className="splash-go">
          <span>
            Continue <ArrowRight className="h-[18px] w-[18px]" />
          </span>
        </button>
      </div>
    </div>
  );
}
