import img3 from "/img3.jpg";
import img4 from "/img4.jpg";
import img5 from "/img5.jpg";
import img6 from "/img6.jpg";
import img7 from "/img7.jpg";

// Screen content only: the device itself comes from the phone photo. Designed
// at SCREEN_W x SCREEN_H and scaled up by the parent to fill the photo's
// screen. The camera pill is part of the photo and shows through the mask.
const SCREEN_W = 228;
const SCREEN_H = 487;

const ScreenShell = ({ children, dark = false }) => (
  <div
    className={`relative overflow-hidden ${
      dark ? "bg-zinc-950 text-white" : "bg-white text-zinc-900"
    }`}
    style={{ width: SCREEN_W, height: SCREEN_H }}
  >
    <StatusBar dark={dark} />
    {children}
    {/* home indicator */}
    <div
      className={`absolute bottom-[6px] left-1/2 -translate-x-1/2 w-[80px] h-[4px] rounded-full z-20 ${
        dark ? "bg-white/80" : "bg-zinc-900/80"
      }`}
    />
    {/* glass reflection */}
    <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/12 via-transparent via-40% to-transparent z-30" />
  </div>
);

const StatusBar = ({ dark }) => (
  <div
    className={`absolute top-0 inset-x-0 h-[34px] px-[20px] flex items-center justify-between text-[10px] font-semibold z-10 ${
      dark ? "text-white" : "text-zinc-900"
    }`}
  >
    <span>9:41</span>
    <span className="flex items-center gap-[3px]">
      <span className="flex items-end gap-[1.5px] h-[8px]">
        {[3, 5, 7, 8].map((h) => (
          <span
            key={h}
            className="w-[2px] rounded-[1px] bg-current"
            style={{ height: h }}
          />
        ))}
      </span>
      <span className="ml-[2px] w-[17px] h-[8px] rounded-[2.5px] border border-current p-px">
        <span className="block h-full w-3/4 rounded-[1px] bg-current" />
      </span>
    </span>
  </div>
);

// 1. WHERE IT STARTED: onboarding
const OnboardingScreen = () => (
  <div className="absolute inset-0 flex flex-col">
    <div className="relative h-[62%]">
      <img src={img3} alt="" className="w-full h-full object-cover grayscale" />
      <div className="absolute inset-0 bg-linear-to-b from-black/40 via-transparent to-zinc-950" />
    </div>
    <div className="flex-1 px-5 pb-6 -mt-6 relative flex flex-col">
      <span className="text-[8px] tracking-[0.2em] text-red-500 font-bold">
        CHAPTER 01
      </span>
      <h3 className="mt-1.5 text-[19px] leading-[1.15] font-bold">
        Every empire starts with one idea.
      </h3>
      <p className="mt-2 text-[9.5px] leading-snug text-zinc-400">
        Bootstrapped from a single bold vision into a studio built to lead.
      </p>
      <div className="mt-auto flex items-center justify-between">
        <div className="flex gap-1">
          <span className="w-4 h-1 rounded-full bg-red-500" />
          <span className="w-1 h-1 rounded-full bg-zinc-600" />
          <span className="w-1 h-1 rounded-full bg-zinc-600" />
        </div>
        <span className="px-4 py-2 rounded-full bg-white text-black text-[10px] font-semibold">
          Get started
        </span>
      </div>
    </div>
  </div>
);

// 2. OUR ATTITUDE: profile / feed
const ProfileScreen = () => (
  <div className="absolute inset-0 pt-[44px] px-4 flex flex-col">
    <div className="flex items-center justify-between">
      <span className="text-[13px] font-bold">studio.bold</span>
      <span className="text-[14px] leading-none">⋯</span>
    </div>
    <div className="mt-3 flex items-center gap-3">
      <div className="w-14 h-14 rounded-full p-[2px] bg-linear-to-tr from-red-500 to-amber-400">
        <img
          src={img4}
          alt=""
          className="w-full h-full rounded-full object-cover border-2 border-white"
        />
      </div>
      <div className="flex-1 grid grid-cols-3 text-center">
        {[
          ["248", "Projects"],
          ["12k", "Followers"],
          ["∞", "Limits"],
        ].map(([n, l]) => (
          <div key={l}>
            <div className="text-[12px] font-bold">{n}</div>
            <div className="text-[8px] text-zinc-500">{l}</div>
          </div>
        ))}
      </div>
    </div>
    <p className="mt-2.5 text-[9px] leading-snug">
      <b>Relentless by design.</b> Reaching for what others call impossible.
    </p>
    <div className="mt-2.5 flex gap-1.5">
      <span className="flex-1 py-1.5 rounded-md bg-red-500 text-white text-[9px] font-semibold text-center">
        Follow
      </span>
      <span className="flex-1 py-1.5 rounded-md bg-zinc-100 text-[9px] font-semibold text-center">
        Message
      </span>
    </div>
    <div className="mt-3 -mx-4 grid grid-cols-3 gap-[2px]">
      {[img5, img6, img7, img3, img4, img5, img6, img7, img3].map((src, i) => (
        <img
          key={i}
          src={src}
          alt=""
          className="aspect-square w-full object-cover"
        />
      ))}
    </div>
  </div>
);

// 3. THE PROCESS: task board
const TasksScreen = () => (
  <div className="absolute inset-0 pt-[44px] px-4 bg-zinc-50 flex flex-col">
    <span className="text-[8px] tracking-[0.2em] text-zinc-400 font-bold">
      SPRINT 12
    </span>
    <h3 className="text-[17px] font-bold leading-tight">Custom build</h3>
    <div className="mt-2.5 flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-zinc-200 overflow-hidden">
        <div className="h-full w-[68%] rounded-full bg-red-500" />
      </div>
      <span className="text-[9px] font-semibold text-zinc-500">68%</span>
    </div>
    <div className="mt-3 flex gap-1.5 text-[9px] font-semibold">
      <span className="px-2.5 py-1 rounded-full bg-zinc-900 text-white">
        All
      </span>
      <span className="px-2.5 py-1 rounded-full bg-white border border-zinc-200">
        Design
      </span>
      <span className="px-2.5 py-1 rounded-full bg-white border border-zinc-200">
        Code
      </span>
    </div>
    <div className="mt-3 flex flex-col gap-2">
      {[
        ["Break the framework", "Strategy", true],
        ["Architect the system", "Code", true],
        ["Prototype interactions", "Design", false],
        ["Stress-test edge cases", "QA", false],
        ["Ship something lasting", "Launch", false],
      ].map(([title, tag, done]) => (
        <div
          key={title}
          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
        >
          <span
            className={`w-3.5 h-3.5 rounded-full border-[1.5px] flex items-center justify-center text-[7px] text-white ${
              done ? "bg-red-500 border-red-500" : "border-zinc-300"
            }`}
          >
            {done && "✓"}
          </span>
          <div className="flex-1">
            <div
              className={`text-[10px] font-semibold ${done ? "line-through text-zinc-400" : ""}`}
            >
              {title}
            </div>
            <div className="text-[8px] text-zinc-400">{tag}</div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

// 4. OUR STRATEGY: analytics dashboard
const AnalyticsScreen = () => {
  const bars = [38, 52, 44, 66, 58, 80, 92];
  return (
    <div className="absolute inset-0 pt-[44px] px-4 flex flex-col">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold">Overview</span>
        <span className="text-[8px] px-2 py-1 rounded-full bg-zinc-800 text-zinc-300">
          This week
        </span>
      </div>
      <div className="mt-4 text-[9px] text-zinc-500">Velocity</div>
      <div className="flex items-end gap-2">
        <span className="text-[28px] font-bold leading-none tracking-tight">
          3.4×
        </span>
        <span className="mb-1 text-[9px] font-semibold text-emerald-400">
          ▲ 24%
        </span>
      </div>
      <div className="mt-4 h-[110px] flex items-end gap-[6px]">
        {bars.map((h, i) => (
          <div
            key={i}
            className="flex-1 h-full flex flex-col items-center justify-end gap-1"
          >
            <div
              className={`w-full rounded-t-[4px] ${
                i === bars.length - 1 ? "bg-red-500" : "bg-zinc-700"
              }`}
              style={{ height: h }}
            />
            <span className="text-[7px] text-zinc-500">{"MTWTFSS"[i]}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[
          ["Deploys", "142"],
          ["Bloat cut", "-61%"],
          ["Uptime", "99.9%"],
          ["Time to ship", "4d"],
        ].map(([l, v]) => (
          <div
            key={l}
            className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800"
          >
            <div className="text-[8px] text-zinc-500">{l}</div>
            <div className="text-[14px] font-bold">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 5. THE MISSION: launch countdown
const LaunchScreen = () => {
  const r = 62;
  const c = 2 * Math.PI * r;
  return (
    <div className="absolute inset-0">
      <img
        src={img7}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-35 grayscale"
      />
      <div className="absolute inset-0 bg-linear-to-b from-black/60 via-black/30 to-black" />
      <div className="relative h-full pt-[48px] px-5 pb-7 flex flex-col items-center text-center">
        <span className="text-[8px] tracking-[0.25em] text-red-500 font-bold">
          THE MISSION
        </span>
        <h3 className="mt-1 text-[15px] font-bold">Launch sequence</h3>
        <div className="relative mt-5 w-[150px] h-[150px]">
          <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
            <circle
              cx="75"
              cy="75"
              r={r}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="6"
            />
            <circle
              cx="75"
              cy="75"
              r={r}
              fill="none"
              stroke="#ef4444"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * 0.22}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[26px] font-bold tabular-nums leading-none">
              03:12
            </span>
            <span className="mt-1 text-[8px] tracking-widest text-zinc-400">
              HRS : MIN
            </span>
          </div>
        </div>
        <p className="mt-5 text-[9.5px] leading-snug text-zinc-300">
          Build things that cannot be ignored.
        </p>
        <span className="mt-auto w-full py-2.5 rounded-full bg-red-500 text-white text-[10px] font-semibold">
          Ignite →
        </span>
      </div>
    </div>
  );
};

const screens = {
  onboarding: { Screen: OnboardingScreen, dark: true },
  profile: { Screen: ProfileScreen, dark: false },
  tasks: { Screen: TasksScreen, dark: false },
  analytics: { Screen: AnalyticsScreen, dark: true },
  launch: { Screen: LaunchScreen, dark: true },
};

// The screen content for one of the named screens above, scaled to fill a
// box `width` px wide.
export const PhoneScreen = ({ screen, width }) => {
  const { Screen, dark } = screens[screen];
  return (
    <div className="origin-top-left" style={{ scale: width / SCREEN_W }}>
      <ScreenShell dark={dark}>
        <Screen />
      </ScreenShell>
    </div>
  );
};
