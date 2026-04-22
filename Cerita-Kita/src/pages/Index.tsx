import { useEffect, useMemo, useRef, useState } from "react";

type GalleryItem = {
  id: string;
  src: string;
  note: string;
  createdAt: string;
};

type StoryItem = {
  id: string;
  content: string;
  createdAt: string;
};

type Particle = {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  emoji: string;
};

const START_DATE = new Date("2026-04-19T00:00:00+07:00");
const MS_PER_DAY = 1000 * 60 * 60 * 24;
const GALLERY_STORAGE_KEY = "website-bucin-gallery";
const STORY_STORAGE_KEY = "website-bucin-story";

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.readAsDataURL(file);
  });

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const Index = () => {
  const [loading, setLoading] = useState(true);
  const [daysTogether, setDaysTogether] = useState(0);
  const [timeTogether, setTimeTogether] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [musicOn, setMusicOn] = useState(true);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [storyDraft, setStoryDraft] = useState("");
  const [particles, setParticles] = useState<Particle[]>([]);
  const [heroTilt, setHeroTilt] = useState({ rotateX: 0, rotateY: 0 });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const melodyIntervalRef = useRef<number | null>(null);
  const shouldKeepMusicRef = useRef(true);

  const fallingHearts = useMemo(
    () =>
      Array.from({ length: 16 }, (_, index) => ({
        id: `heart-${index}`,
        left: `${Math.random() * 100}%`,
        delay: `${Math.random() * 6}s`,
        duration: `${8 + Math.random() * 8}s`,
        size: `${18 + Math.round(Math.random() * 14)}px`,
        opacity: 0.18 + Math.random() * 0.45,
      })),
    []
  );

  useEffect(() => {
    const storedGallery = localStorage.getItem(GALLERY_STORAGE_KEY);
    const storedStories = localStorage.getItem(STORY_STORAGE_KEY);

    if (storedGallery) {
      setGalleryItems(JSON.parse(storedGallery));
    }

    if (storedStories) {
      setStories(JSON.parse(storedStories));
    }

    const loadingTimer = window.setTimeout(() => setLoading(false), 1800);
    return () => window.clearTimeout(loadingTimer);
  }, []);

  useEffect(() => {
    localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(galleryItems));
  }, [galleryItems]);

  useEffect(() => {
    localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(stories));
  }, [stories]);

  useEffect(() => {
    const updateCounter = () => {
      const now = new Date();
      const diff = Math.max(0, now.getTime() - START_DATE.getTime());
      setDaysTogether(Math.floor(diff / MS_PER_DAY));

      const remainder = diff % MS_PER_DAY;
      setTimeTogether({
        hours: Math.floor(remainder / (1000 * 60 * 60)),
        minutes: Math.floor((remainder % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((remainder % (1000 * 60)) / 1000),
      });
    };

    updateCounter();
    const interval = window.setInterval(updateCounter, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const triggerSparkle = (event: MouseEvent) => {
      const emojis = ["💖", "✨", "💞", "💗"];
      const burst = Array.from({ length: 6 }, (_, index) => ({
        id: `${Date.now()}-${index}`,
        x: event.clientX,
        y: event.clientY,
        dx: (Math.random() - 0.5) * 80,
        dy: -40 - Math.random() * 60,
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
      }));

      setParticles((current) => [...current, ...burst]);
      window.setTimeout(() => {
        setParticles((current) => current.filter((item) => !burst.some((sparkle) => sparkle.id === item.id)));
      }, 900);
    };

    window.addEventListener("click", triggerSparkle);
    return () => window.removeEventListener("click", triggerSparkle);
  }, []);

  useEffect(() => {
    return () => {
      if (melodyIntervalRef.current) {
        window.clearInterval(melodyIntervalRef.current);
      }
      audioContextRef.current?.close();
    };
  }, []);

  const playChord = (frequencies: number[], startAt = 0) => {
    const context = audioContextRef.current;
    const masterGain = gainNodeRef.current;

    if (!context || !masterGain) return;

    const startTime = context.currentTime + startAt;

    frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const noteGain = context.createGain();
      oscillator.type = index === 0 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;

      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.exponentialRampToValueAtTime(0.045, startTime + 0.18);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.6);

      oscillator.connect(noteGain);
      noteGain.connect(masterGain);
      oscillator.start(startTime);
      oscillator.stop(startTime + 1.7);
    });
  };

  const startMusic = async () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new window.AudioContext();
        gainNodeRef.current = audioContextRef.current.createGain();
        gainNodeRef.current.gain.value = 0.07;
        gainNodeRef.current.connect(audioContextRef.current.destination);
      }

      await audioContextRef.current.resume();

      if (melodyIntervalRef.current) {
        window.clearInterval(melodyIntervalRef.current);
      }

      const sequence = () => {
        playChord([261.63, 329.63, 392], 0);
        playChord([293.66, 349.23, 440], 0.7);
        playChord([329.63, 392, 493.88], 1.4);
        playChord([293.66, 349.23, 440], 2.1);
      };

      sequence();
      melodyIntervalRef.current = window.setInterval(sequence, 3200);
      setMusicOn(true);
    } catch {
      setMusicOn(false);
    }
  };

  const stopMusic = async () => {
    if (melodyIntervalRef.current) {
      window.clearInterval(melodyIntervalRef.current);
      melodyIntervalRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      await audioContextRef.current.suspend();
    }

    setMusicOn(false);
  };

  useEffect(() => {
    shouldKeepMusicRef.current = musicOn;

    if (musicOn) {
      startMusic();
    } else {
      stopMusic();
    }

    const unlockMusic = () => {
      if (shouldKeepMusicRef.current) {
        startMusic();
      }
    };

    window.addEventListener("pointerdown", unlockMusic, { once: true });
    window.addEventListener("keydown", unlockMusic, { once: true });

    return () => {
      window.removeEventListener("pointerdown", unlockMusic);
      window.removeEventListener("keydown", unlockMusic);
    };
  }, [musicOn]);

  const handleFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    const images = await Promise.all(
      imageFiles.map(async (file) => ({
        id: crypto.randomUUID(),
        src: await readFileAsDataUrl(file),
        note: "",
        createdAt: new Date().toISOString(),
      }))
    );

    setGalleryItems((current) => [...images, ...current]);
  };

  const updateGalleryNote = (id: string, note: string) => {
    setGalleryItems((current) => current.map((item) => (item.id === id ? { ...item, note } : item)));
  };

  const removeGalleryItem = (id: string) => {
    setGalleryItems((current) => current.filter((item) => item.id !== id));
  };

  const saveStory = () => {
    if (!storyDraft.trim()) return;

    setStories((current) => [
      {
        id: crypto.randomUUID(),
        content: storyDraft.trim(),
        createdAt: new Date().toISOString(),
      },
      ...current,
    ]);
    setStoryDraft("");
    setIsStoryModalOpen(false);
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="mesh-orb left-[-5rem] top-10 h-52 w-52 md:h-72 md:w-72" />
      <div className="mesh-orb right-[-4rem] top-72 h-56 w-56 md:h-80 md:w-80" />

      {fallingHearts.map((heart) => (
        <span
          key={heart.id}
          aria-hidden="true"
          className="falling-heart"
          style={{
            left: heart.left,
            animationDelay: heart.delay,
            animationDuration: heart.duration,
            fontSize: heart.size,
            opacity: heart.opacity,
          }}
        >
          💗
        </span>
      ))}

      {particles.map((particle) => (
        <span
          key={particle.id}
          aria-hidden="true"
          className="sparkle-burst"
          style={{
            left: particle.x,
            top: particle.y,
            ["--dx" as string]: `${particle.dx}px`,
            ["--dy" as string]: `${particle.dy}px`,
          }}
        >
          {particle.emoji}
        </span>
      ))}

      <div
        className={`pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/85 backdrop-blur-xl transition duration-500 ${
          loading ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden={!loading}
      >
        <div className="glass-panel-strong flex min-w-[16rem] flex-col items-center gap-4 px-8 py-8">
          <div className="animate-heartbeat text-5xl">💞</div>
          <p className="font-romantic text-2xl">Loading cinta...</p>
          <div className="h-2 w-40 overflow-hidden rounded-full bg-white/45">
            <div className="h-full w-full animate-shimmer bg-blush bg-[length:200%_100%]" />
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-white/30 bg-background/65 backdrop-blur-xl">
        <nav className="container flex items-center justify-between py-4">
          <a href="#home" className="font-romantic text-2xl text-foreground">
            Website Bucin
          </a>
          <div className="hidden items-center gap-6 text-sm font-medium md:flex">
            <a href="#home" className="story-link text-foreground/90">
              Home
            </a>
            <a href="#gallery" className="story-link text-foreground/90">
              Gallery
            </a>
            <a href="#story" className="story-link text-foreground/90">
              Story
            </a>
          </div>
          <button
            type="button"
            className="romantic-button"
            onClick={() => setMusicOn((current) => !current)}
            aria-label={musicOn ? "Matikan musik" : "Nyalakan musik"}
          >
            <span className="text-lg">{musicOn ? "🎵" : "🔇"}</span>
            <span>{musicOn ? "Music On" : "Music Off"}</span>
          </button>
        </nav>
      </header>

      <main className="container relative z-10 flex flex-col gap-10 py-8 pb-16 md:gap-16 md:py-10">
        <section id="home" className="grid items-center gap-6 md:grid-cols-[1.2fr_0.8fr] md:gap-10">
          <div
            className="glass-panel-strong relative overflow-hidden px-6 py-8 md:px-10 md:py-12"
            style={{ transform: `perspective(1200px) rotateX(${heroTilt.rotateX}deg) rotateY(${heroTilt.rotateY}deg)` }}
            onMouseMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const x = ((event.clientX - rect.left) / rect.width - 0.5) * 8;
              const y = ((event.clientY - rect.top) / rect.height - 0.5) * -8;
              setHeroTilt({ rotateX: y, rotateY: x });
            }}
            onMouseLeave={() => setHeroTilt({ rotateX: 0, rotateY: 0 })}
          >
            <div className="absolute inset-0 bg-aurora opacity-80" aria-hidden="true" />
            <div className="relative flex flex-col gap-5">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/45 bg-white/45 px-4 py-2 text-sm font-medium text-foreground shadow-romantic">
                <span className="animate-heartbeat text-lg">💖</span>
                19 April 2026 — kisah dimulai
              </span>
              <h1 className="text-balance font-romantic text-4xl leading-tight text-foreground md:text-6xl">
                Website Bucin
              </h1>
              <p className="text-balance text-base text-foreground/80 md:max-w-xl md:text-lg">
                Mutiara Fitri Berdan 💞 Deni Alvian, ruang kecil penuh kenangan manis, foto lucu, dan cerita cinta yang terus bertambah setiap hari.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="#gallery" className="romantic-button">
                  Lihat Gallery
                </a>
                <a href="#story" className="romantic-button-secondary">
                  Baca Our Story
                </a>
              </div>
            </div>
          </div>

          <div className="grid gap-4">
            <article className="glass-panel p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Nama Pasangan</p>
              <p className="mt-3 text-balance text-2xl font-semibold text-foreground md:text-3xl">
                Mutiara Fitri Berdan <span className="animate-heartbeat inline-block">💞</span> Deni Alvian
              </p>
            </article>
            <article className="glass-panel p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Hari ke-</p>
              <div className="mt-3 flex items-end gap-3">
                <span className="font-romantic text-5xl text-love-strong md:text-6xl">{daysTogether}</span>
                <span className="pb-2 text-sm text-foreground/75">hari bersama</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                {[
                  { label: "Jam", value: timeTogether.hours },
                  { label: "Menit", value: timeTogether.minutes },
                  { label: "Detik", value: timeTogether.seconds },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-white/40 bg-white/45 px-3 py-4 shadow-romantic">
                    <div className="text-2xl font-semibold text-foreground">{String(item.value).padStart(2, "0")}</div>
                    <div className="mt-1 text-xs uppercase tracking-[0.18em] text-muted-foreground">{item.label}</div>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            { title: "Falling Hearts", text: "Hujan love lembut yang bikin halaman terasa hidup dan manis.", icon: "💘" },
            { title: "Click Sparkle", text: "Setiap klik memunculkan efek love dan sparkle yang gemas.", icon: "✨" },
            { title: "Love Beat", text: "Ikon hati berdenyut sebagai signature moment yang romantis.", icon: "💓" },
          ].map((item) => (
            <article key={item.title} className="glass-panel p-5 transition duration-300 hover:-translate-y-1 hover:scale-[1.01]">
              <div className="mb-4 text-3xl">{item.icon}</div>
              <h2 className="text-xl font-semibold text-foreground">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-foreground/75">{item.text}</p>
            </article>
          ))}
        </section>

        <section id="gallery" className="grid gap-6 md:grid-cols-[0.85fr_1.15fr]">
          <div className="glass-panel-strong p-6 md:p-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="section-heading">Gallery Kenangan</p>
                <p className="mt-2 text-sm leading-6 text-foreground/75">Upload banyak foto, drag-drop, lalu tulis notes kecil di setiap momen.</p>
              </div>
              <span className="text-3xl">🫶</span>
            </div>

            <button type="button" className="romantic-button mt-6 w-full" onClick={() => fileInputRef.current?.click()}>
              Upload Foto
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => {
                if (event.target.files) {
                  void handleFiles(event.target.files);
                }
              }}
            />

            <div
              className={`mt-4 rounded-[1.75rem] border border-dashed px-5 py-8 text-center transition duration-300 ${
                dragActive ? "border-love-strong bg-white/65" : "border-white/50 bg-white/40"
              }`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragActive(false);
                void handleFiles(event.dataTransfer.files);
              }}
            >
              <p className="text-base font-semibold text-foreground">Drop foto di sini</p>
              <p className="mt-2 text-sm text-foreground/70">Bisa upload multiple image sekaligus, semua tersimpan di browser kamu.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {galleryItems.length > 0 ? (
              galleryItems.map((item) => (
                <article key={item.id} className="glass-panel overflow-hidden p-4">
                  <img src={item.src} alt="Kenangan pasangan" className="aspect-[4/5] w-full rounded-2xl object-cover" loading="lazy" />
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{formatDate(item.createdAt)}</p>
                      <button type="button" className="text-sm font-medium text-love-strong transition hover:scale-105" onClick={() => removeGalleryItem(item.id)}>
                        Hapus
                      </button>
                    </div>
                    <textarea
                      value={item.note}
                      onChange={(event) => updateGalleryNote(item.id, event.target.value)}
                      rows={4}
                      className="romantic-input min-h-24 resize-none"
                      placeholder="Tulis notes / cerita kecil buat foto ini..."
                    />
                  </div>
                </article>
              ))
            ) : (
              <div className="glass-panel-strong col-span-full flex min-h-[18rem] flex-col items-center justify-center p-8 text-center">
                <div className="animate-floaty text-5xl">📸</div>
                <p className="mt-4 text-xl font-semibold text-foreground">Belum ada foto tersimpan</p>
                <p className="mt-2 max-w-sm text-sm leading-6 text-foreground/70">Mulai upload foto favorit kalian biar gallery ini jadi album digital paling manis.</p>
              </div>
            )}
          </div>
        </section>

        <section id="story" className="grid gap-6 md:grid-cols-[0.8fr_1.2fr]">
          <div className="glass-panel-strong p-6 md:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="section-heading">Our Story</p>
                <p className="mt-2 text-sm leading-6 text-foreground/75">Kumpulan cerita panjang, momen spesial, dan hal-hal kecil yang ingin selalu diingat.</p>
              </div>
              <span className="text-3xl">📖</span>
            </div>
            <button type="button" className="romantic-button mt-6" onClick={() => setIsStoryModalOpen(true)}>
              Tambah Cerita
            </button>
          </div>

          <div className="space-y-4">
            {stories.length > 0 ? (
              stories.map((story, index) => (
                <article key={story.id} className="glass-panel p-5 md:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-romantic text-2xl text-foreground">Chapter {String(index + 1).padStart(2, "0")}</p>
                    <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{formatDate(story.createdAt)}</span>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-foreground/80 md:text-base">{story.content}</p>
                </article>
              ))
            ) : (
              <div className="glass-panel-strong flex min-h-[16rem] flex-col items-center justify-center p-8 text-center">
                <div className="text-5xl">💌</div>
                <p className="mt-4 text-xl font-semibold text-foreground">Cerita kalian belum ditulis</p>
                <p className="mt-2 max-w-md text-sm leading-6 text-foreground/70">Tap tombol Tambah Cerita lalu simpan kisah paling lucu, paling random, atau paling bikin kangen.</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {isStoryModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/15 px-4 backdrop-blur-md">
          <div className="glass-panel-strong w-full max-w-2xl p-6 md:p-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-romantic text-3xl text-foreground">Tambah Cerita</p>
                <p className="mt-2 text-sm text-foreground/70">Tulis cerita panjang versi kalian dan simpan otomatis ke browser.</p>
              </div>
              <button type="button" className="romantic-button-secondary px-4 py-2" onClick={() => setIsStoryModalOpen(false)}>
                Tutup
              </button>
            </div>
            <textarea
              value={storyDraft}
              onChange={(event) => setStoryDraft(event.target.value)}
              rows={10}
              className="romantic-input mt-6 min-h-[16rem] resize-none"
              placeholder="Hari itu kita ketawa bareng, terus semua terasa lebih manis dari biasanya..."
            />
            <div className="mt-5 flex justify-end">
              <button type="button" className="romantic-button" onClick={saveStory}>
                Simpan Cerita
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default Index;
