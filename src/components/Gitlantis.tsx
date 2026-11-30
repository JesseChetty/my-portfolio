// Gitlantis.tsx
import { Canvas } from "@react-three/fiber";
import { Suspense, useState, useEffect } from "react";
import { OrbitControls } from "@react-three/drei";
import { Ocean } from "./gitlantis/Ocean";
import { Boat } from "./gitlantis/Boat";
import { ProjectLighthouses } from "./gitlantis/ProjectLighthouses";
import { SkillBuoys } from "./gitlantis/SkillBuoys";
import { Compass } from "./gitlantis/Compass";
import { MiniMap } from "./gitlantis/MiniMap";
import { BreadcrumbTrail } from "./gitlantis/BreadcrumbTrail";
import { Loading } from "./gitlantis/Loading";
import { useGitlantisStore } from "../hooks/useGitlantisStore";
import { projectsData, skillsData } from "../data/portfolioData";
import { SEO } from "./SEO";

interface GitlantisProps {
  onProjectSelect: (project: any) => void;
}

type OnboardingStep = "fullscreen" | "move" | "look" | "done";

export const Gitlantis = ({ onProjectSelect }: GitlantisProps) => {
  const {
    selectedProject,
    boatPosition,
    setSelectedProject,
    setHasMoved,
    setTouchControl,
    resetTouchControls,
  } = useGitlantisStore();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExplorer, setShowExplorer] = useState(false);
  const [orbitEnabled, setOrbitEnabled] = useState(false);
  const [activeProject, setActiveProject] = useState<any>(null);

  // Sequential onboarding: Fullscreen -> Move -> Look -> Done (never overlap!)
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>("fullscreen");

  // Mobile detection & portrait orientation check
  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [rotateDismissed, setRotateDismissed] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const small = window.innerWidth < 768;
      setIsMobile(coarse || small);
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    window.addEventListener("orientationchange", checkViewport);
    return () => {
      window.removeEventListener("resize", checkViewport);
      window.removeEventListener("orientationchange", checkViewport);
    };
  }, []);

  // Handles normal fullscreen toggle
  const handleFullscreen = () => {
    const explorerElement = document.getElementById("gitlantis-explorer");
    if (!explorerElement) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (explorerElement.requestFullscreen) {
      explorerElement.requestFullscreen().catch(() => {
        // Fallback if fullscreen is unsupported (e.g. iOS Safari)
        setOnboardingStep("move");
      });
    } else {
      setOnboardingStep("move");
    }
  };

  // Toggle between All Projects grid and 3D Ocean Explorer
  const handleExplorerToggle = () => {
    if (showExplorer) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      resetTouchControls();
      setActiveProject(null);
      setSelectedProject(null);
    } else {
      setOnboardingStep("fullscreen");
      setRotateDismissed(false);
    }
    setShowExplorer((prev) => !prev);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = !!document.fullscreenElement;
      setIsFullscreen(active);
      if (active) {
        setOnboardingStep((step) => (step === "fullscreen" ? "move" : step));
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Escape key closes active project card
  useEffect(() => {
    if (!showExplorer) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeProject) {
        setActiveProject(null);
        setSelectedProject(null);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [showExplorer, activeProject, setSelectedProject]);

  // Detect first WASD input only when on the "move" step
  useEffect(() => {
    if (!showExplorer || onboardingStep !== "move") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const keys = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
      if (keys.includes(e.code)) {
        setHasMoved(true);
        setOnboardingStep("look");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showExplorer, onboardingStep, setHasMoved]);

  // Auto-dismiss "look" hint after 4 seconds
  useEffect(() => {
    if (!showExplorer || onboardingStep !== "look") return;
    const timer = setTimeout(() => setOnboardingStep("done"), 4000);
    return () => clearTimeout(timer);
  }, [showExplorer, onboardingStep]);

  const handleProjectClick = (project: any) => {
    setActiveProject(project);
    setSelectedProject(project);
    setOrbitEnabled(true);
    onProjectSelect(project);
    setOnboardingStep("done");
  };

  const handleClearProject = () => {
    setActiveProject(null);
    setSelectedProject(null);
  };

  const handleTouchPress = (dir: "forward" | "backward" | "left" | "right", active: boolean) => {
    setTouchControl(dir, active);
    if (active && onboardingStep === "move") {
      setHasMoved(true);
      setOnboardingStep("look");
    }
  };

  const overlayCard = `
    absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30
    pointer-events-auto flex flex-col items-center bg-black/90 text-white
    rounded-2xl p-6 sm:p-8 shadow-2xl border border-gray-700
    max-w-[460px] w-[88%] text-center
  `;

  if (!showExplorer) {
    return (
      <div id="gitlantis-explorer" className="w-full space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <h3 className="text-2xl font-bold text-foreground">All Projects</h3>
          <button
            onClick={handleExplorerToggle}
            className="px-4 py-2 bg-primary/15 text-primary border border-primary/40 rounded-lg hover:bg-primary/25 transition-colors font-medium text-sm"
          >
            🌊 Open 3D Ocean Explorer
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {projectsData.map((project) => (
            <div
              key={project.id}
              className="flex flex-col gap-4 p-5 bg-background/80 rounded-2xl shadow-lg border border-border hover:border-primary/40 transition-colors"
            >
              {project.image && (
                <img
                  src={project.image}
                  alt={project.title}
                  className="w-full h-44 object-cover rounded-xl"
                />
              )}
              <div className="flex-1 flex flex-col">
                <h4 className="text-xl font-bold text-primary">{project.title}</h4>
                <p className="text-sm text-muted-foreground my-2 flex-1">{project.description}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {project.technologies?.map((tech, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 bg-primary/20 text-primary rounded text-xs"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="flex gap-4 mt-4">
                  {project.github && (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                    >
                      Code →
                    </a>
                  )}
                  {project.live && (
                    <a
                      href={project.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                    >
                      Live Demo →
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const showRotatePrompt = isMobile && isPortrait && !rotateDismissed;

  return (
    <div
      id="gitlantis-explorer"
      className={`relative w-full ${
        isFullscreen ? "h-screen rounded-none" : "h-[70vh] min-h-[480px] max-h-[680px] rounded-xl"
      } border border-border bg-gradient-to-b from-sky-300 via-sky-100 to-blue-500 overflow-hidden select-none`}
    >
      <SEO
        title="Portfolio Explorer - Interactive 3D Navigation"
        description="Explore my portfolio projects in an immersive 3D ocean world. Navigate through projects as lighthouses and skills as buoys."
        keywords="3D portfolio, interactive navigation, three.js, React Three Fiber, immersive experience"
        canonicalUrl="https://jessechetty-my-portfolio.netlify.app"
      />

      {/* Top Toolbar (centered, never overlaps BreadcrumbTrail) */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex gap-2">
        <button
          onClick={handleExplorerToggle}
          className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm bg-background/85 backdrop-blur-sm border border-border rounded-lg hover:bg-background transition-colors whitespace-nowrap"
        >
          📂 Show Projects
        </button>
        <button
          onClick={handleFullscreen}
          className="px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm bg-background/85 backdrop-blur-sm border border-border rounded-lg hover:bg-background transition-colors whitespace-nowrap"
        >
          {isFullscreen ? "✕ Exit Fullscreen" : "⛶ Fullscreen"}
        </button>
      </div>

      {/* 3D Scene */}
      <Canvas
        camera={{ position: [0, 12, 20], fov: 60 }}
        shadows
        className="absolute inset-0"
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[10, 20, 10]}
            intensity={1}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <Ocean />
          <Boat />
          <ProjectLighthouses
            projects={projectsData}
            onProjectSelect={handleProjectClick}
          />
          <SkillBuoys skills={skillsData} />
        </Suspense>
        {orbitEnabled && <OrbitControls enablePan={false} enableZoom />}
      </Canvas>

      {/* STEP 0 (Mobile Portrait Only): Rotate Phone Recommendation */}
      {showRotatePrompt && (
        <div className={overlayCard}>
          <div className="text-4xl mb-3">📱↻</div>
          <h2 className="text-xl font-bold mb-2">Rotate Your Phone</h2>
          <p className="text-sm text-gray-300 mb-5">
            Landscape mode gives you a much better view of the 3D Ocean Explorer and touch controls.
          </p>
          <button
            onClick={() => setRotateDismissed(true)}
            className="px-5 py-2.5 bg-white text-black font-medium rounded-lg hover:bg-gray-200 transition-colors text-sm"
          >
            Continue Anyway
          </button>
        </div>
      )}

      {/* STEP 1: Fullscreen Recommended (shown first, never overlaps Move/Look) */}
      {!showRotatePrompt && onboardingStep === "fullscreen" && (
        <div className={overlayCard}>
          <h2 className="text-xl sm:text-2xl font-bold mb-3">Fullscreen Recommended</h2>
          <p className="text-sm sm:text-base text-gray-300 mb-5">
            {isMobile
              ? "Enter fullscreen (and rotate to landscape) for the best 3D ocean experience."
              : "Enter fullscreen mode to unlock smooth camera orbit and the best 3D view."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={handleFullscreen}
              className="px-5 py-2.5 bg-white text-black font-medium rounded-lg hover:bg-gray-200 transition-colors text-sm sm:text-base"
            >
              ⛶ Enter Fullscreen
            </button>
            <button
              onClick={() => setOnboardingStep("move")}
              className="px-4 py-2.5 bg-white/10 text-white border border-white/20 rounded-lg hover:bg-white/20 transition-colors text-sm sm:text-base"
            >
              Continue Here
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Learn to Move (shown only after Step 1) */}
      {!showRotatePrompt && onboardingStep === "move" && (
        <div className={overlayCard}>
          <h3 className="text-xl sm:text-2xl font-bold mb-2">Learn to Move</h3>
          {isMobile ? (
            <>
              <p className="text-sm text-gray-300 mb-4">
                Use the on-screen arrows at the bottom-left to sail your boat, and drag anywhere to look around.
              </p>
              <button
                onClick={() => setOnboardingStep("look")}
                className="px-5 py-2 bg-white text-black font-medium rounded-lg text-sm"
              >
                Got it!
              </button>
            </>
          ) : (
            <>
              <p className="text-sm sm:text-base text-gray-300 mb-4">
                Press <strong>W A S D</strong> to sail your boat
              </p>
              <div className="grid grid-rows-2 grid-cols-3 gap-2 items-center mb-4">
                <div />
                <div className="keycap text-xl px-4 py-2.5 text-center">W</div>
                <div />
                <div className="keycap text-xl px-4 py-2.5 text-center">A</div>
                <div className="keycap text-xl px-4 py-2.5 text-center">S</div>
                <div className="keycap text-xl px-4 py-2.5 text-center">D</div>
              </div>
              <button
                onClick={() => setOnboardingStep("look")}
                className="text-xs text-gray-400 hover:text-white underline"
              >
                Skip
              </button>
            </>
          )}
        </div>
      )}

      {/* STEP 3: Look Around & Click Lighthouses (shown only after moving) */}
      {!showRotatePrompt && onboardingStep === "look" && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 bg-black/85 text-white px-5 py-3 rounded-2xl border border-gray-700 text-center max-w-[90%] shadow-xl">
          <p className="text-sm sm:text-base font-medium">
            {isMobile
              ? "Drag to look around • Tap any lighthouse to view a project"
              : "Right-click + drag to look around • Click any lighthouse to view a project"}
          </p>
        </div>
      )}

      {/* HUD Overlays (spaced cleanly so nothing collides) */}
      <div className="absolute top-14 sm:top-3 left-3 z-20">
        <BreadcrumbTrail selectedProject={selectedProject} onClearProject={handleClearProject} />
      </div>
      <div className="hidden sm:block absolute top-3 right-3 z-20">
        <Compass boatPosition={boatPosition} />
      </div>
      <div className="hidden md:block absolute bottom-3 right-3 z-20">
        <MiniMap />
      </div>

      {/* Mobile Touch D-Pad Controls */}
      {isMobile && !activeProject && (
        <div className="absolute bottom-4 left-4 z-30 grid grid-cols-3 gap-1.5 touch-none">
          <div />
          <button
            type="button"
            aria-label="Sail forward"
            onPointerDown={() => handleTouchPress("forward", true)}
            onPointerUp={() => handleTouchPress("forward", false)}
            onPointerLeave={() => handleTouchPress("forward", false)}
            onPointerCancel={() => handleTouchPress("forward", false)}
            className="w-12 h-12 rounded-xl bg-black/65 active:bg-primary/80 text-white border border-white/25 flex items-center justify-center text-lg font-bold touch-none"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            aria-label="Turn left"
            onPointerDown={() => handleTouchPress("left", true)}
            onPointerUp={() => handleTouchPress("left", false)}
            onPointerLeave={() => handleTouchPress("left", false)}
            onPointerCancel={() => handleTouchPress("left", false)}
            className="w-12 h-12 rounded-xl bg-black/65 active:bg-primary/80 text-white border border-white/25 flex items-center justify-center text-lg font-bold touch-none"
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="Sail backward"
            onPointerDown={() => handleTouchPress("backward", true)}
            onPointerUp={() => handleTouchPress("backward", false)}
            onPointerLeave={() => handleTouchPress("backward", false)}
            onPointerCancel={() => handleTouchPress("backward", false)}
            className="w-12 h-12 rounded-xl bg-black/65 active:bg-primary/80 text-white border border-white/25 flex items-center justify-center text-lg font-bold touch-none"
          >
            ▼
          </button>
          <button
            type="button"
            aria-label="Turn right"
            onPointerDown={() => handleTouchPress("right", true)}
            onPointerUp={() => handleTouchPress("right", false)}
            onPointerLeave={() => handleTouchPress("right", false)}
            onPointerCancel={() => handleTouchPress("right", false)}
            className="w-12 h-12 rounded-xl bg-black/65 active:bg-primary/80 text-white border border-white/25 flex items-center justify-center text-lg font-bold touch-none"
          >
            ▶
          </button>
        </div>
      )}

      {/* Single Active Project Panel (with Close button) */}
      {activeProject && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 max-h-[55%] bg-background/95 backdrop-blur-md p-4 flex flex-col overflow-y-auto z-30 rounded-2xl border border-border shadow-xl">
          <button
            onClick={handleClearProject}
            aria-label="Close project details"
            className="absolute top-3 right-3 w-7 h-7 rounded-full bg-muted/80 hover:bg-muted flex items-center justify-center text-sm text-foreground"
          >
            ✕
          </button>
          <div className="flex gap-4 pr-6">
            {activeProject.image && (
              <img
                src={activeProject.image}
                alt={activeProject.title}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover flex-shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <h3 className="text-lg sm:text-xl font-bold text-primary mb-1.5">
                {activeProject.title}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground mb-2">
                {activeProject.description}
              </p>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {activeProject.technologies?.map((tech: string, idx: number) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 bg-primary/20 text-primary rounded text-xs"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <div className="flex gap-4 mt-2">
                {activeProject.github && (
                  <a
                    href={activeProject.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    Code →
                  </a>
                )}
                {activeProject.live && (
                  <a
                    href={activeProject.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    Live Demo →
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <Loading />
    </div>
  );
};
