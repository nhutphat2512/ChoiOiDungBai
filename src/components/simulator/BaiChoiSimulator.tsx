import { idlePose } from '../../multiplayer/protocol.ts';
import {GameOrientationHint} from "../../multiplayer/GameOrientationHint.tsx";
import {createNameplate,disposeNameplate,updateNameplate} from "../../multiplayer/nameplate.ts";
import { safeSeatExit } from "./seatExit.ts";
import { fullscreenRoot } from "./fullscreenRoot.ts";
import { useGamePanel, PanelSurface, useActiveGamePanel } from "../../multiplayer/GamePanels.tsx";
import { Menu, X, LogOut, BookOpen, Captions, Camera, Gamepad2, Maximize, Settings, Armchair } from "lucide-react";
import { Tutorial } from "../../experience/Tutorial.tsx";
import { CaptionOverlay } from "../../experience/CaptionOverlay.tsx";
import { trackExperience } from "../../experience/analytics.ts";
import { ExperienceGateway } from "../../multiplayer/ExperienceGateway.tsx";
import { OnlineWorld, avatarStyle } from "../../multiplayer/OnlineWorld.ts";
import type { OnlineSession } from "../../multiplayer/client.ts";
import type { Avatar } from "../../multiplayer/protocol.ts";
import "../../multiplayer/multiplayer.css";
import { Camera as PhotoboothIcon } from "lucide-react";
import {
  boothPhoto,
  PHOTOBOOTH,
  getPhotobooth,
  isAtPhotobooth,
} from "./photobooth.ts";
import { AvatarGenderSelector } from "./AvatarGenderSelector.tsx";
import { TouchLook, canStartTouchLook } from "./TouchLook.ts";
import { useApp } from "../../context/AppContext.tsx";
import { lightingHour, PresentationLighting } from "./PresentationLighting.ts";
import { VehicleController } from "./VehicleController.ts";
import { CARD_DRAW_SECONDS } from "./StageCardRoutine.ts";
import { capturePhoto } from "./capturePhoto.ts";
import { FestivalHUD } from "./FestivalHUD.tsx";
/**
 * BaiChoiSimulator.tsx
 * Redesigned Open World 3D Simulator for Hoi An & Bài Chòi Heritage.
 * Faithful to Driver World reference in layout, gameplay mechanics, and HUD:
 * - Top-Left: Hoi An brand badge, Area name, Weather & Clock, Currency, Driver World Quest Box
 * - Top-Right: Minimap with Compass, Player Yaw & Quest Beacon, 60 FPS counter, Backpack [B], Settings
 * - Bottom-Left: Driver World-style Keycaps HUD (WASD directional buttons, Shift Sprint, Space Jump)
 * - Bottom-Right: Speedometer (00-12 KM/H), Energy & Battery, Mouse hint, Circular Action Buttons (Camera [C], Reset [R], Sit [F], Interact [E], Photo [P])
 * - Full Settings Modal (15 real working options matching Driver World screenshot)
 * - Photo Mode with canvas snapshot and heritage download
 * - Introductory game loop with published recordings or explicit DEMO identifiers
 */

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { HoiAnWorld, InteractiveSpot } from "./HoiAnWorld.ts";
import {
  HeritageMode,
  HERITAGE_MODES,
  CULTURAL_DISCLAIMER,
} from "./HeritageModes.ts";
import { PlayerController, PlayerInput } from "./PlayerController.ts";
import { SimulatorAudioManager } from "./AudioManager.ts";
import {
  BaiChoiGameEngine,
  GameState,
  BAI_CHOI_DECK,
  deckFromResources,
  plaquesFromResources,
  FestivalPlaque,
} from "./BaiChoiGameEngine.ts";
import { SettingsManager, GameSettings } from "./SettingsManager.ts";
import { QuestManager, Quest } from "./QuestManager.ts";
import { SettingsModal } from "./SettingsModal.tsx";
import { InventoryModal } from "./InventoryModal.tsx";
import { PhotoModeModal } from "./PhotoModeModal.tsx";

interface BaiChoiSimulatorProps {
  online?: OnlineSession;
  avatar?: Avatar;
  onClose?: () => void;
  onExit?: () => void;
  displayName?:string;
  isFullscreenDefault?: boolean;
}

const _camTargetPos = new THREE.Vector3();
const _camLookDir = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camDesiredPos = new THREE.Vector3();

const SimulatorCore: React.FC<BaiChoiSimulatorProps> = ({
  online,
  avatar,
  onExit,
  isFullscreenDefault = false,
  displayName="",
}) => {
  const { lang } = useApp();
  const activeGamePanel = useActiveGamePanel();
  const label = (vi: string, en: string) => (lang === "en" ? en : vi);
  const containerRef = useRef<HTMLDivElement>(null);
  const [avatarGender, setAvatarGender] = useState<"male" | "female">(
    avatar?.gender || "male",
  );
  const onlineRef = useRef(online);
  onlineRef.current = online;
  const [captionAvailable, setCaptionAvailable] = useState(false);
  const [captionEnabled, setCaptionEnabled] = useState(true);
  const [captionSize, setCaptionSize] = useState<"small" | "medium" | "large">(
    "medium",
  );
  const [rulesOpen, setRulesOpen] = useGamePanel("rules");
  const [showHelp, setShowHelp] = useGamePanel("help");
  const [showTutorial, setShowTutorial] = useState(false);
  const callEpochRef = useRef(0);
  const soloRoundRef = useRef("");
  const revealTimerRef = useRef<number | null>(null);
  const joinSeatRef = useRef<(seat: InteractiveSpot) => void>(() => {});
  const touchLook = useRef(new TouchLook());
  const lastTouchAt = useRef(0);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const preparedFirstDraw = useRef<{ id: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const miniMapDotRef = useRef<HTMLDivElement>(null);
  const miniMapBeaconRef = useRef<HTMLDivElement>(null);

  // Settings & Quest Managers
  const settingsMgr = SettingsManager.getInstance();
  const questMgr = QuestManager.getInstance();

  const [settings, setSettings] = useState<GameSettings>(
    settingsMgr.getSettings(),
  );
  const settingsRef = useRef<GameSettings>(settings);
  const isSoftwareGlRef = useRef<boolean>(false);
  const [currentQuest, setCurrentQuest] = useState<Quest>(
    questMgr.getCurrentQuest(),
  );

  // UI Modals
  const [isFullscreen, setIsFullscreen] = useState(isFullscreenDefault);
  const [showSettingsModal, setShowSettingsModal] = useGamePanel("settings");
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [showPhotoModeModal, setShowPhotoModeModal] = useState(false);
  const photoCaptureBusyRef = useRef(false);
  const boothVisitRef = useRef(false);
  const takePhotoRef = useRef<() => void>(() => {});
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [showIntroOverlay, setShowIntroOverlay] = useState(false);
  const [isPhotoShutterFlashed, setIsPhotoShutterFlashed] = useState(false);

  // In-Game Time & Environment (25 real minutes = 24 game hours)
  const [toolsOpen, setToolsOpen] = useGamePanel("menu");
  const [gameTimeStr, setGameTimeStr] = useState("07:15");
  const [gameWeatherStr, setGameWeatherStr] = useState(
    "Giờ cao điểm · Sáng nắng dịu",
  );
  const [moneyStr] = useState("150.000 QĐđ");
  const [speedKmh, setSpeedKmh] = useState(0);
  const [fpsDisplay, setFpsDisplay] = useState(60);
  const fpsDisplayRef = useRef<number>(60);
  const [activeKeys, setActiveKeys] = useState({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
  });

  // Quest Box UI state
  const [hideQuestDialogue, setHideQuestDialogue] = useState(false);

  // Active Spot & Dialogue
  const [activeSpot, setActiveSpot] = useState<InteractiveSpot | null>(null);
  const activeSpotRef = useRef<InteractiveSpot | null>(null);
  const [dialogueData, setDialogueData] = useState<{
    name: string;
    text: string;
  } | null>(null);

  const [heritageMode, setHeritageMode] = useState<HeritageMode>(
    online?.view.mode || "hoi_an",
  );
  const [showModeChooser, setShowModeChooser] = useState(!online);
  const [showComparison, setShowComparison] = useState(false);
  const openingRef = useRef(false);
  const [opening, setOpening] = useState(false);
  const openingAudioRef = useRef<string | undefined>(undefined);
  const [enrolling, setEnrolling] = useState(false);
  const [resourceNotice, setResourceNotice] = useState(
    "Đang tải thư viện đã xuất bản…",
  );
  const [resourcesReady, setResourcesReady] = useState(false);
  const [completedModes, setCompletedModes] = useState<HeritageMode[]>([]);
  const [festivalImages, setFestivalImages] = useState<
    { id: string; title: string; isDemo: boolean }[]
  >([]);
  const blockedInput = useRef(false);
  blockedInput.current =
    activeGamePanel !== null ||
    toolsOpen ||
    showHelp ||
    showTutorial ||
    showModeChooser ||
    enrolling ||
    showComparison ||
    showSettingsModal ||
    showInventoryModal ||
    !!dialogueData;

  // Bai Choi card game state
  const [isGameActive, setIsGameActive] = useState(false);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [gameMessage, setGameMessage] = useState<string>("");

  blockedInput.current = blockedInput.current || isGameActive;

  // Hardware check
  const [webGLError, setWebGLError] = useState<string | null>(null);

  // Core references
  const audioManagerRef = useRef<SimulatorAudioManager | null>(null);
  const gameEngineRef = useRef<BaiChoiGameEngine | null>(null);
  const playerRef = useRef<PlayerController | null>(null);
  const worldRef = useRef<HoiAnWorld | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const vehicleRef = useRef<VehicleController | null>(null);
  const [riding, setRiding] = useState(false);
  const [deliveringMarks, setDeliveringMarks] = useState(false);
  const deliveryBusyRef = useRef(false);
  const drawAfterDeliveryRef=useRef(false);
  const drawCallRef=useRef<()=>void>(()=>{});
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  // Camera Orbit parameters (yaw = Math.PI looks North -Z over player shoulder toward Bài Chòi stage)
  const cameraOrbit = useRef({
    distance: 4.2,
    minDistance: 2.2,
    maxDistance: 13.0,
    yaw: Math.PI,
    pitch: 0.24,
    isDragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
  });

  // Input state
  const inputRef = useRef<PlayerInput>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    interact: false,
    sit: false,
    wave: false,
  });

  // Touch joystick tracking
  const touchState = useRef({
    active: false,
    pointerId: null as number | null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
  });
  const [touchPos, setTouchPos] = useState({ x: 0, y: 0 });

  // Timers & throttle
  const lastFootstepTime = useRef(0);
  const lastMiniMapUpdateTime = useRef(0);
  const frameCount = useRef(0);
  const lastFpsTime = useRef(performance.now());
  const gameMinutesRef = useRef(7 * 60 + 15); // Start at 7:15 AM

  // Subscribe to Settings & Quest Changes
  useEffect(() => {
    const unsubSettings = settingsMgr.subscribe((newSettings) => {
      settingsRef.current = newSettings;
      setSettings(newSettings);
      if (audioManagerRef.current) {
        audioManagerRef.current.setMuteState(newSettings.isMuted);
        audioManagerRef.current.setMasterVolume(newSettings.masterVolume);
        audioManagerRef.current.setMusicVolume(newSettings.musicVolume);
        audioManagerRef.current.setSfxVolume(newSettings.sfxVolume);
      }
      if (rendererRef.current) {
        if (isSoftwareGlRef.current) {
          rendererRef.current.setPixelRatio(1);
          rendererRef.current.shadowMap.enabled = false;
          return;
        }

        const isTouch =
          typeof window !== "undefined" &&
          ("ontouchstart" in window || navigator.maxTouchPoints > 0);
        const winW = typeof window !== "undefined" ? window.innerWidth : 1024;
        const isMobile = winW < 768 || (isTouch && winW < 768);
        const isTablet = winW >= 768 && winW <= 1024;
        const dpr = window.devicePixelRatio || 1;

        let targetPixelRatio = 1.0;
        if (isMobile) {
          targetPixelRatio =
            newSettings.graphicsQuality === "low" ? 0.9 : Math.min(dpr, 1.15);
        } else if (isTablet) {
          targetPixelRatio =
            newSettings.graphicsQuality === "low" ? 1.0 : Math.min(dpr, 1.35);
        } else {
          if (newSettings.graphicsQuality === "ultra")
            targetPixelRatio = Math.min(dpr, 2.0);
          else if (newSettings.graphicsQuality === "high")
            targetPixelRatio = Math.min(dpr, 1.5);
          else targetPixelRatio = 1.0;
        }

        rendererRef.current.setPixelRatio(targetPixelRatio);
        rendererRef.current.shadowMap.enabled =
          !isMobile && newSettings.graphicsQuality !== "low";
      }
    });

    const unsubQuest = questMgr.subscribe((quest) => {
      setCurrentQuest(quest);
      setHideQuestDialogue(false);
    });

    return () => {
      unsubSettings();
      unsubQuest();
    };
  }, []);

  // Reload the published catalog independently for each context; never mix modes or DEMO with official cards.
  useEffect(() => {
    let cancelled = false;
    const abort = new AbortController();
    const timeout = window.setTimeout(() => abort.abort(), 10000);
    const audioMgr = new SimulatorAudioManager();
    audioManagerRef.current = audioMgr;
    audioMgr.setMuteState(settingsRef.current.isMuted);
    audioMgr.setMasterVolume(settingsRef.current.masterVolume);
    audioMgr.setMusicVolume(settingsRef.current.musicVolume);
    audioMgr.setSfxVolume(settingsRef.current.sfxVolume);
    gameEngineRef.current = null;
    setResourcesReady(false);
    setResourceNotice("Đang tải thư viện đã xuất bản…");
    setFestivalImages([]);
    const setup = (deck = BAI_CHOI_DECK, plaques: FestivalPlaque[] = []) => {
      if (cancelled) return;
      worldRef.current?.setBannerCards(
        deck.flatMap((card) => (card.imageUrl ? [card.imageUrl] : [])),
      );
      gameEngineRef.current = new BaiChoiGameEngine(
        (newState) => {
          setGameState(newState);
          if (playerRef.current)
            worldRef.current?.syncFestival(
              newState,
              playerRef.current.position,
            );
          deliveryBusyRef.current = !!worldRef.current?.deliveringMarks;
          setDeliveringMarks(deliveryBusyRef.current);
          if (
            newState.status === "in_progress" &&
            !newState.drawnCardsHistory.length
          ) {
            if (newState.playerPlaque.imageUrl)
              playerRef.current?.rig.setHeldPlaque(
                newState.playerPlaque.imageUrl,
              );
            else
              playerRef.current?.rig.setHeldCards(
                newState.playerPlaque.cards
                  .map((c) => c.card.handImageUrl)
                  .filter((url): url is string => !!url),
              );
          }
          worldRef.current?.setFestivalState(newState.status);
          if (
            ["player_won", "npc_won", "exhausted"].includes(newState.status)
          ) {
            callEpochRef.current++;
            audioMgr.pauseLiveChant();
            if (revealTimerRef.current !== null)
              window.clearTimeout(revealTimerRef.current);
          }
          if (newState.status === "player_won") {
            if (!newState.rewardCollected) audioMgr.playVictoryFanfare();
            setGameMessage(
              "Bạn đã đủ thẻ. Xác nhận nhận thưởng minh họa để kết thúc lượt.",
            );
          } else if (newState.status === "npc_won") {
            setGameMessage(
              `${newState.winnerName} đã đủ thẻ. Tham dự phần trao thưởng minh họa.`,
            );
          } else if (newState.status === "exhausted")
            setGameMessage("Đã hết lượt gọi. Hoàn tất lượt trải nghiệm.");
          if (newState.rewardCollected) {
            void trackExperience("game_complete", {
              map: heritageMode,
              mode: "single",
              once: "round:" + soloRoundRef.current,
            });
            setGameMessage(newState.feedback);
            setCompletedModes((previous) =>
              previous.includes(heritageMode)
                ? previous
                : [...previous, heritageMode],
            );
            questMgr.completeCurrentQuest();
          }
        },
        deck,
        heritageMode,
        plaques,
      );
      setResourcesReady(true);
    };
    fetch(`/api/game-resources/public/${heritageMode}`, {
      signal: abort.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Không tải được thư viện.");
        const resources = await response.json();
        const openingResource = resources.find(
          (r: any) =>
            r.kind === "audio" &&
            r.status === "published" &&
            r.file &&
            /mở hội|dạo hát|opening/i.test(r.title),
        );
        const binhDinhOpening=heritageMode==='binh_dinh'?resources.find((r:any)=>r.kind==='audio'&&r.status==='published'&&r.file&&/^Tứ Cẳng/.test(r.title)):undefined;
        openingAudioRef.current = binhDinhOpening?'/api/game-resources/files/'+binhDinhOpening.id:openingResource
          ? "/api/game-resources/files/" + openingResource.id
          : heritageMode === "binh_dinh"
            ? "/assets/festival-openings/binh-dinh.mp3"
            : "/assets/festival-openings/hoi-an.mp3";
        if (cancelled) return;
        void audioMgr.preloadPublishedCall(openingAudioRef.current);
        void audioMgr.preloadPublishedCall(
          "/assets/festival-openings/drum-cue.wav",
        );
        const all = deckFromResources(resources, heritageMode);
        const official = all.filter((card) => !card.isDemo);
        const demo = all.filter((card) => card.isDemo);
        const deck =
          official.length >= 3
            ? official
            : demo.length >= 3
              ? demo
              : BAI_CHOI_DECK;
        setResourceNotice(
          official.length >= 3
            ? "Tư liệu đã xuất bản · Quy trình nhập môn đang chờ đối chiếu khảo sát"
            : "DEMO · Chưa đủ 3 quân có câu thai và âm thanh đã xuất bản. Không phải bộ bài/luật địa phương.",
        );
        setFestivalImages(
          resources.filter(
            (r: any) =>
              r.kind === "festival" && r.status === "published" && r.file,
          ),
        );
        const plaques = plaquesFromResources(resources, heritageMode, deck);
        if (
          heritageMode === "binh_dinh" &&
          official.length >= 3 &&
          !plaques.length
        ) {
          setResourceNotice(
            "Chưa có thẻ lớn đủ 3 quân kèm audio đã xuất bản. Hãy kiểm tra Admin.",
          );
          setResourcesReady(false);
          return;
        }
        if (plaques.length)
          setResourceNotice(
            `Có ${plaques.length} thẻ đủ 3 quân và lượt hô. Chỉ phát thẻ đủ tư liệu; cùng một thẻ có thể được dùng trong lượt nhập môn.`,
          );
        if (
          heritageMode === "hoi_an" &&
          official.length >= 3 &&
          !plaques.length
        )
          setResourceNotice(
            "Hội An · Phát ngẫu nhiên 3 quân con đủ ảnh/audio. Bộ ghép nhập môn, không phải thẻ lớn gốc.",
          );
        setup(deck, plaques);
      })
      .catch(() => {
        if (!cancelled) {
          setResourceNotice(
            "DEMO ngoại tuyến · Không tải được thư viện máy chủ. Dùng mã kiểm thử, không có hô hát giả.",
          );
          setup();
        }
      })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      cancelled = true;
      callEpochRef.current++;
      if (revealTimerRef.current !== null)
        window.clearTimeout(revealTimerRef.current);
      abort.abort();
      window.clearTimeout(timeout);
      audioMgr.dispose();
    };
  }, [heritageMode]);

  // WebGL Scene Initialization
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    try {
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) {
        setWebGLError("Trình duyệt hiện không hỗ trợ WebGL để hiển thị 3D.");
        return;
      }
    } catch {
      setWebGLError("Không thể khởi tạo môi trường 3D WebGL.");
      return;
    }

    // 1. Scene & Atmosphere (Warm Hoi An Daylight)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd2e4f0);
    scene.fog = new THREE.FogExp2(0xd2e4f0, 0.012);
    sceneRef.current = scene;

    // 2. Camera
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 160);
    camera.position.set(0, 3, 10);
    cameraRef.current = camera;

    // Device profile detection for optimized performance & antialias
    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0);
    const winW = typeof window !== "undefined" ? window.innerWidth : 1024;
    const isMobile = winW < 768 || (isTouch && winW < 768);
    const isTablet =
      (winW >= 768 && winW <= 1024) || (isTouch && winW >= 768 && winW <= 1024);

    // 3. Renderer with PBR Tonemapping & Software GL Detection
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isMobile,
        powerPreference: "high-performance",
        alpha: false,
        preserveDrawingBuffer: false, // Capture explicitly renders immediately before export.
      });
    } catch {
      setWebGLError(
        "Không thể tạo bộ dựng 3D. Hãy thử tải lại hoặc dùng trình duyệt hỗ trợ WebGL 2.",
      );
      return;
    }
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebGLError(
        "Thiết bị đã mất kết nối đồ họa 3D. Hãy tải lại trang hoặc đóng bớt ứng dụng để thử lại.",
      );
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    renderer.setSize(width, height, false);

    const glCtx = renderer.getContext();
    const debugExt = glCtx.getExtension("WEBGL_DEBUG_RENDERER_INFO");
    const rendererInfo = debugExt
      ? String(glCtx.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || "")
      : String(glCtx.getParameter(glCtx.RENDERER) || "");
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(
      rendererInfo,
    );
    isSoftwareGlRef.current = isSoftwareGl;

    // Dynamic PixelRatio tuned for mobile, tablet, desktop, and software WebGL
    const dpr = window.devicePixelRatio || 1;
    let initialDpr = 1.0;
    if (isSoftwareGl) {
      initialDpr = 0.75;
    } else if (isMobile) {
      initialDpr = settingsRef.current.graphicsQuality==='low'?.9:Math.min(dpr, 1.15);
    } else if (isTablet) {
      initialDpr = Math.min(dpr, 1.35);
    } else {
      initialDpr =
        settingsRef.current.graphicsQuality === "ultra"
          ? Math.min(dpr, 2.0)
          : Math.min(dpr, 1.5);
    }
    renderer.setPixelRatio(initialDpr);
    renderer.shadowMap.enabled =
      !isSoftwareGl &&
      !isMobile &&
      settingsRef.current.graphicsQuality !== "low";
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    rendererRef.current = renderer;

    // 4. Lighting
    const hemiLight = new THREE.HemisphereLight(0xfff6e8, 0x6e5643, 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe5b4, 1.45);
    sunLight.position.set(28, 45, 20);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 130;
    sunLight.shadow.camera.left = -38;
    sunLight.shadow.camera.right = 38;
    sunLight.shadow.camera.top = 38;
    sunLight.shadow.camera.bottom = -38;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);

    // 5. Build Hoi An World
    const world = new HoiAnWorld(scene, heritageMode);
    if (isSoftwareGl) {
      world.keyLights.forEach((light) => {
        light.visible = false;
      });
    }
    worldRef.current = world;
    const lighting = new PresentationLighting(
      renderer,
      scene,
      sunLight,
      hemiLight,
      world,
      isMobile || isSoftwareGl,
    );

    // 6. Spawn Articulated Human Player Avatar in open festival plaza facing Bài Chòi stage
    const player = new PlayerController(
      avatarGender,
      avatar ? avatarStyle(avatar) : {},
    );
    const restoredPose = onlineRef.current?.view.members.find(m => m.id === onlineRef.current?.view.selfId)?.pose;
    if (restoredPose && onlineRef.current?.view.game.status === "lobby") {
      // Older rooms may have stored a lobby position inside the seated audience.
      const member=onlineRef.current!.view.members.find(m=>m.id===onlineRef.current!.view.selfId)!;
      const pose=world.isColliding(new THREE.Vector3(restoredPose.x,restoredPose.y,restoredPose.z))?idlePose(member.seat):restoredPose;
      player.resetPosition(new THREE.Vector3(pose.x, pose.y, pose.z), pose.yaw);
      cameraOrbit.current.yaw = pose.yaw;
    } else player.position.set(0, 0, 3.8);
    scene.add(player.group);
    const localNameplate=!onlineRef.current&&displayName?createNameplate(displayName):null;
    if(localNameplate)scene.add(localNameplate);
    const rainCape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.34, 0.58, 20, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x627754,
        roughness: 0.48,
        side: THREE.DoubleSide,
      }),
    );
    rainCape.scale.z = 0.68;
    rainCape.visible = false;
    player.rig.spine.add(rainCape);
    playerRef.current = player;
    const onlineWorld = onlineRef.current
      ? new OnlineWorld(scene, world, player, () => audioManagerRef.current)
      : null;
    vehicleRef.current = new VehicleController(world, player);
    setRiding(false);

    camera.position.set(0, 2.2, 8.0);
    camera.lookAt(0, 1.15, 3.8);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    (
      window as unknown as { __HOIAN_DEBUG__?: () => Record<string, unknown> }
    ).__HOIAN_DEBUG__ = () => ({
      x: Number(player.position.x.toFixed(3)),
      y: Number(player.position.y.toFixed(3)),
      z: Number(player.position.z.toFixed(3)),
      groundY: Number(player.currentGroundY.toFixed(3)),
      footBottomY: Number(player.getFootWorldBottomY().toFixed(3)),
      isGrounded: player.isGrounded,
      isSitting: player.isSitting,
      action: player.currentAction,
      yaw: Number(player.group.rotation.y.toFixed(3)),
      crowdCount: world.realisticCrowd.length,
      cameraMode: settingsRef.current.cameraMode,
      fps: fpsDisplayRef.current,
      softwareGl: isSoftwareGlRef.current,
    });

    // Viewport visibility observer so WebGL pauses when scrolled offscreen
    let isViewportVisible = true;
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          isViewportVisible = entry.isIntersecting;
        }
      },
      { threshold: 0.02 },
    );
    visibilityObserver.observe(container);

    // Animation Loop
    let animationFrameId = 0;
    let softwareTimerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let slowSamples = 0;
    let lastUiUpdate = 0;
    let lastSpeedUpdate = 0;
    let lastShadowUpdate = 0;
    renderer.shadowMap.autoUpdate = false;

    const scheduleNextFrame = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!isViewportVisible) {
        softwareTimerId = window.setTimeout(() => {
          if (!disposed) {
            animationFrameId = requestAnimationFrame(animate);
          }
        }, 250);
      } else if (isSoftwareGl) {
        softwareTimerId = window.setTimeout(() => {
          if (!disposed) {
            animationFrameId = requestAnimationFrame(animate);
          }
        }, 55);
      } else {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const animate = (currentTime: number) => {
      if (disposed) return;
      if (!isViewportVisible) {
        lastTime = currentTime;
        scheduleNextFrame();
        return;
      }

      const fpsLimit = settingsRef.current.fpsLimit;
      const targetFps = fpsLimit;
      if (currentTime - lastTime < 950 / targetFps) {
        scheduleNextFrame();
        return;
      }
      // FPS Calculation (updated twice per second)
      frameCount.current += 1;
      if (currentTime - lastFpsTime.current >= 500) {
        const measuredFps = Math.round(
          (frameCount.current * 1000) / (currentTime - lastFpsTime.current),
        );
        if (measuredFps < targetFps * 0.65) slowSamples++;
        else slowSamples = 0;
        if (slowSamples >= 4 && renderer.getPixelRatio() > 0.8) {
          renderer.setPixelRatio(
            Math.max(0.8, renderer.getPixelRatio() * 0.85),
          );
          renderer.shadowMap.enabled = false;
          slowSamples = 0;
        }
        fpsDisplayRef.current = measuredFps;
        setFpsDisplay(measuredFps);
        frameCount.current = 0;
        lastFpsTime.current = currentTime;
      }

      // Delta time with FPS cap throttle if needed
      const delta = Math.min((currentTime - lastTime) / 1000, 0.08);
      lastTime = currentTime;

      // Update in-game city clock (1 real second = ~57.6 game seconds, so 25 min = 24h)
      gameMinutesRef.current = (gameMinutesRef.current + delta * 0.96) % 1440;
      const shownMinutes =
        lightingHour(
          settingsRef.current.lightingPreset,
          gameMinutesRef.current,
        ) * 60;
      const hours = Math.floor(shownMinutes / 60);
      const mins = Math.floor(shownMinutes % 60);
      const timeStr = `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`;
      if (currentTime - lastUiUpdate >= 500) {
        lastUiUpdate = currentTime;
        setGameTimeStr(timeStr);
        if (settingsRef.current.weather === "rain")
          setGameWeatherStr("Trời mưa");
        else if (settingsRef.current.weather === "overcast")
          setGameWeatherStr("Nhiều mây");
        else if (hours >= 6 && hours < 11) {
          setGameWeatherStr("Giờ cao điểm · Sáng nắng dịu");
        } else if (hours >= 11 && hours < 16) {
          setGameWeatherStr(
            heritageMode === "hoi_an"
              ? "Trưa nắng vàng phố cổ"
              : "Trưa sân hội Bình Định",
          );
        } else if (hours >= 16 && hours < 19) {
          setGameWeatherStr(
            heritageMode === "hoi_an"
              ? "Hoàng hôn sông Hoài · Lên đèn"
              : "Hoàng hôn sân hội",
          );
        } else {
          setGameWeatherStr(
            heritageMode === "hoi_an"
              ? "Đêm hội hoa đăng lung linh"
              : "Đêm sân hội Bình Định",
          );
        }
      }

      // Update Player Kinematics
      if (vehicleRef.current?.active)
        vehicleRef.current.update(
          delta,
          blockedInput.current
            ? {
                ...inputRef.current,
                forward: false,
                backward: false,
                left: false,
                right: false,
                jump: true,
              }
            : inputRef.current,
        );
      else
        player.update(
          delta,
          blockedInput.current
            ? {
                ...inputRef.current,
                forward: false,
                backward: false,
                left: false,
                right: false,
                jump: false,
                sprint: false,
              }
            : inputRef.current,
          camera,
          (pos) => world.isColliding(pos),
          (x, z) => world.getGroundHeight(x, z),
          settingsRef.current.walkCameraMode === "view",
        );

      // Update Speedometer UI
      if (currentTime - lastSpeedUpdate > 200) {
        lastSpeedUpdate = currentTime;
        setSpeedKmh(Math.round(player.currentSpeedKmh));
      }

      // Check Quest Objectives Proximity
      questMgr.checkPlayerPosition(player.position);

      // Update Living World & Crowd
      const inBooth = isAtPhotobooth(
        heritageMode,
        player.position,
        player.isSitting,
      );
      if (inBooth && !boothVisitRef.current)
        void trackExperience("photobooth_enter", {
          map: heritageMode,
          mode: onlineRef.current ? "multiplayer" : "single",
          once: crypto.randomUUID(),
        });
      boothVisitRef.current = inBooth;
      world.updateWorld(delta, player.position);
      const wasSeated = player.isSitting;
      if(localNameplate){localNameplate.visible=!player.isFirstPerson;player.rig.headGroup.getWorldPosition(localNameplate.position);localNameplate.position.y+=.34;}
      if (onlineWorld && onlineRef.current)
        onlineWorld.update(delta, onlineRef.current);
      if (!wasSeated && player.isSitting) {
        cameraOrbit.current.yaw = player.group.rotation.y;
        cameraOrbit.current.pitch = -0.12;
      }
      if (deliveryBusyRef.current !== world.deliveringMarks) {
        deliveryBusyRef.current = world.deliveringMarks;
        setDeliveringMarks(world.deliveringMarks);
        if(!world.deliveringMarks&&drawAfterDeliveryRef.current){drawAfterDeliveryRef.current=false;drawCallRef.current();}
      }

      // Update 3D Spatial Audio distance to stage
      if (audioManagerRef.current) {
        audioManagerRef.current.updateSpatialDistance(player.position, camera);
      }

      // Footstep audio
      if (
        player.currentAction === "walk" ||
        player.currentAction === "run" ||
        player.currentAction === "sprint"
      ) {
        const stepInterval = player.currentAction === "sprint" ? 240 : 350;
        if (currentTime - lastFootstepTime.current > stepInterval) {
          audioManagerRef.current?.playFootstep("stone");
          lastFootstepTime.current = currentTime;
        }
      }

      // Proximity Detection for Interactive Spots
      const pPos = player.position;
      let closestSpot: InteractiveSpot | null = null;
      let minDistance = Infinity;

      for (const spot of world.interactiveSpots) {
        const dist = pPos.distanceTo(spot.position);
        if (dist <= spot.radius && dist < minDistance) {
          closestSpot = spot;
          minDistance = dist;
        }
      }

      if (closestSpot?.id !== activeSpotRef.current?.id) {
        activeSpotRef.current = closestSpot;
        setActiveSpot(closestSpot);
      }

      // Direct DOM update for MiniMap Dot & Quest Beacon
      if (
        miniMapDotRef.current &&
        currentTime - lastMiniMapUpdateTime.current > 40
      ) {
        lastMiniMapUpdateTime.current = currentTime;
        const normX = Math.max(0, Math.min(100, ((pPos.x + 55) / 110) * 100));
        const normZ = Math.max(0, Math.min(100, ((pPos.z + 18) / 48) * 100));
        miniMapDotRef.current.style.left = `${normX}%`;
        miniMapDotRef.current.style.top = `${normZ}%`;
        miniMapDotRef.current.style.transform = `translate(-50%, -50%) rotate(${cameraOrbit.current.yaw}rad)`;

        if (miniMapBeaconRef.current) {
          const qPos = questMgr.getCurrentQuest().targetPos;
          const qNormX = Math.max(
            0,
            Math.min(100, ((qPos.x + 55) / 110) * 100),
          );
          const qNormZ = Math.max(0, Math.min(100, ((qPos.z + 18) / 48) * 100));
          miniMapBeaconRef.current.style.left = `${qNormX}%`;
          miniMapBeaconRef.current.style.top = `${qNormZ}%`;
        }
      }

      // Camera Follow System (Third-person / First-person, zero per-frame allocations)
      const orbit = cameraOrbit.current;
      const curSettings = settingsRef.current;
      _camTargetPos.copy(player.position);

      world.updateSeatedView(player.position, player.isSitting);
      player.setFirstPersonMode(
        curSettings.cameraMode === "1st",
        player.isSitting || vehicleRef.current?.active ? undefined : orbit.yaw,
      );
      if (vehicleRef.current?.active?.userData.kind === "car")
        vehicleRef.current.active.visible = curSettings.cameraMode !== "1st";
      if (player.isSitting && curSettings.cameraMode !== "1st") {
        _camTargetPos.y += 0.65;
        const distance = Math.min(orbit.distance, 2.5);
        _camDesiredPos.set(
          _camTargetPos.x -
            Math.sin(orbit.yaw) *
              distance *
              Math.cos(Math.max(0.08, orbit.pitch)),
          _camTargetPos.y + distance * Math.sin(Math.max(0.08, orbit.pitch)),
          _camTargetPos.z -
            Math.cos(orbit.yaw) *
              distance *
              Math.cos(Math.max(0.08, orbit.pitch)),
        );
        camera.position.lerp(_camDesiredPos, 1 - Math.exp(-delta * 7));
        camera.lookAt(_camTargetPos);
      } else if (curSettings.cameraMode === "1st") {
        if (player.isSitting) {
          // Use the actual seated portrait transform, not the standing/root height.
          player.group.updateWorldMatrix(true, true);
          _camTargetPos.set(0, 0.019, 0.105);
          player.rig.headGroup.localToWorld(_camTargetPos);
        } else _camTargetPos.y += 1.62;
        if (
          curSettings.headBob &&
          (player.currentAction === "walk" || player.currentAction === "sprint")
        ) {
          _camTargetPos.y += Math.sin(currentTime * 0.01) * 0.04;
        }
        camera.position.copy(_camTargetPos);
        _camLookDir.set(
          Math.sin(orbit.yaw) * Math.cos(orbit.pitch),
          Math.sin(orbit.pitch),
          Math.cos(orbit.yaw) * Math.cos(orbit.pitch),
        );
        _camLookTarget.addVectors(_camTargetPos, _camLookDir);
        camera.lookAt(_camLookTarget);
      } else {
        _camTargetPos.y += 1.15;
        const hDist = orbit.distance * Math.cos(Math.max(0.08, orbit.pitch));
        const vDist = orbit.distance * Math.sin(Math.max(0.08, orbit.pitch));

        const camX = _camTargetPos.x - Math.sin(orbit.yaw) * hDist;
        const camZ = _camTargetPos.z - Math.cos(orbit.yaw) * hDist;
        const camY = _camTargetPos.y + vDist;

        _camDesiredPos.set(camX, Math.max(camY, 0.4), camZ);
        camera.position.lerp(_camDesiredPos, 0.16);
        camera.lookAt(_camTargetPos);
      }

      rainCape.visible =
        curSettings.weather === "rain" &&
        curSettings.autoRaincoat &&
        curSettings.cameraMode === "3rd";
      lighting.update(
        curSettings,
        gameMinutesRef.current,
        player.position,
        camera,
        delta,
      );
      if (currentTime - lastShadowUpdate >= 160) {
        renderer.shadowMap.needsUpdate = true;
        lastShadowUpdate = currentTime;
      }
      player.rig.setFirstPersonVisibility(curSettings.cameraMode === "1st");
      if(localNameplate)updateNameplate(localNameplate,camera,renderer.domElement.clientHeight);
      onlineWorld?.updateNameplates(camera,renderer.domElement.clientHeight);
      renderer.render(scene, camera);
      scheduleNextFrame();
    };

    animationFrameId = requestAnimationFrame(animate);

    // Resize Observer for Perfect Centering & Fullscreen
    const updateSize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    };

    const resizeObserver = new ResizeObserver(() => updateSize());
    resizeObserver.observe(container);
    window.addEventListener("resize", updateSize);

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrameId);
      if (softwareTimerId) clearTimeout(softwareTimerId);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateSize);
      delete (window as unknown as { __HOIAN_DEBUG__?: unknown })
        .__HOIAN_DEBUG__;
      onlineWorld?.dispose();
      if(localNameplate)disposeNameplate(localNameplate);
      lighting.dispose();
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (mesh.material)
          for (const material of Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material]) {
            materials.add(material);
            for (const value of Object.values(material))
              if (value instanceof THREE.Texture) textures.add(value);
          }
      });
      geometries.forEach((geometry) => geometry.dispose());
      textures.forEach((texture) => texture.dispose());
      materials.forEach((material) => material.dispose());
      scene.clear();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      renderer.dispose();
      if (rendererRef.current === renderer) rendererRef.current = null;
    };
  }, [heritageMode, avatarGender]);

  // Fullscreen Aspect Resizing & Event Listeners
  const toggleFullscreen = useCallback(() => {
    const nextState = !isFullscreen;
    setIsFullscreen(nextState);
    if (nextState) {
      if (containerRef.current) {
        const root=fullscreenRoot(containerRef.current);
        root.dataset.expanded="true";
        root.requestFullscreen?.().catch(() => {});
      }
    } else {
      if(containerRef.current)fullscreenRoot(containerRef.current).dataset.expanded="false";
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }, [isFullscreen, activeGamePanel]);

  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    const handleFullscreenChange = () => {
      const root=containerRef.current?fullscreenRoot(containerRef.current):null;
      const isNative = document.fullscreenElement === root;
      if(!isNative&&root)root.dataset.expanded="false";
      if (!isNative && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen && !activeGamePanel) {
        if(containerRef.current)fullscreenRoot(containerRef.current).dataset.expanded="false";
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("keydown", handleKeyDown);

    const updateSize = () => {
      const container = containerRef.current;
      const renderer = rendererRef.current;
      const camera = cameraRef.current;
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    };

    updateSize();
    const t1 = setTimeout(updateSize, 40);
    const t2 = setTimeout(updateSize, 120);
    const t3 = setTimeout(updateSize, 250);
    const t4 = setTimeout(updateSize, 500);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [isFullscreen, activeGamePanel]);

  // Trigger Interaction Handler
  const triggerInteraction = useCallback(() => {
    if (blockedInput.current) return;
    if (vehicleRef.current?.active) {
      if (vehicleRef.current.dismount()) setRiding(false);
      else
        setDialogueData({
          name: "Xuống xe",
          text: "Hai bên đang bị chắn. Hãy đưa xe ra chỗ thoáng.",
        });
      return;
    }
    const spot = activeSpotRef.current;
    if (!spot || spot.id === "photobooth") return;

    audioManagerRef.current?.playInteraction();

    if (spot.type === "info_board") {
      setDialogueData({
        name: "Nghệ thuật Bài Chòi Trung Bộ Việt Nam",
        text: "Bài Chòi kết hợp âm nhạc, thơ ca, diễn xuất và trò chơi dân gian. Trong hội chơi, người Hiệu hô câu thai để người dự hội lắng nghe và đối chiếu quân bài. Năm 2017, UNESCO ghi danh nghệ thuật Bài Chòi Trung Bộ Việt Nam vào Danh sách Di sản văn hóa phi vật thể đại diện của nhân loại.",
      });
    } else if (spot.type === "vehicle") {
      if (onlineRef.current) {
        setDialogueData({
          name: "Phòng online",
          text: "Trong phòng hiện tại, dùng đi bộ/chạy để giữ vị trí đồng bộ. Xe vẫn dùng được trong chế độ chơi một mình.",
        });
        return;
      }
      const vehicle = worldRef.current?.scene.getObjectByProperty(
        "uuid",
        String(spot.data?.vehicleId),
      );
      if (vehicle && vehicleRef.current?.mount(vehicle)) {
        canvasRef.current?.focus({ preventScroll: true });
        setRiding(true);
        settingsMgr.updateSetting("cameraMode", "3rd");
        cameraOrbit.current.yaw = vehicle.rotation.y;
      }
    } else if (spot.type === "boat") {
      const result = worldRef.current?.releaseFestivalLantern(
        playerRef.current!.position,
      );
      if (result) audioManagerRef.current?.playLanternRelease();
      setDialogueData({
        name: "Thả đèn trên sông Hoài",
        text: result
          ? "Đèn đã được thả xuống nước. Bạn có thể nhìn theo dòng trôi."
          : "Đến bến thuyền gần sông rồi thả đèn.",
      });
    } else if (spot.type === "bai_choi_entrance" || spot.type === "seat") {
      if (onlineRef.current) {
        setDialogueData({
          name: "Chỗ chơi trong phòng",
          text: "Mở danh sách người chơi và chọn Sẵn sàng. Chủ phòng có thể thêm bot rồi bắt đầu với các vị trí đã tham gia.",
        });
        return;
      }
      if (!gameEngineRef.current) return;
      if (spot.type === "seat" && spot.data?.availableForPlayer)
        joinSeatRef.current(spot);
      else setEnrolling(true);
    } else if (spot.type === "npc") {
      if (worldRef.current?.mode === "binh_dinh") {
        setDialogueData({
          name: spot.name,
          text: "Lời thoại hướng dẫn DEMO: Bạn có thể đến sân hội, nhận thẻ thử và chọn chòi. Cách tổ chức tại điểm khảo sát sẽ bổ sung sau kiểm chứng.",
        });
        return;
      }
      const dialogues: Record<string, string> = {
        "Du khách tham quan":
          "“Hội An đẹp và thanh bình quá! Tường vàng, hoa giấy với những góc phố cổ thật sự rất có hồn.”",
        "Cặp đôi tản bộ":
          "“Tụi mình vừa ghé qua hội Bài Chòi nghe anh Hiệu hô vui ghê, tí nữa phải ghé lại xem tiếp mới được.”",
        "Nhiếp ảnh gia phố cổ":
          "“Ánh sáng buổi sớm bên bến thuyền sông Hoài là góc chụp tuyệt nhất. Bạn thử dùng phím [P] chụp một tấm xem sao!”",
        "Người dân địa phương":
          "“Chào bạn đến Hội An! Đừng quên ghé chòi tre ven sông chơi Bài Chòi lấy may mắn đầu năm nhé!”",
      };
      setDialogueData({
        name: spot.name,
        text:
          "Lời thoại hướng dẫn DEMO: " +
          (dialogues[spot.name] ||
            "Chúc bạn có một chuyến dạo chơi phố cổ Hội An nhiều trải nghiệm đẹp!"),
      });
    }
  }, []);

  const handleToggleSit = useCallback(() => {
    const player = playerRef.current;
    if (!player || blockedInput.current) return;
    if(onlineRef.current && onlineRef.current.view.game.status!=="lobby")return;

    if (player.isSitting) {
      const anchor=player.position.clone(),yaw=player.group.rotation.y;
      player.toggleSitting();
      const world=worldRef.current;
      if(world?.isColliding(player.position,undefined,player.group)){
        const exit=safeSeatExit(anchor,yaw,p=>world.isColliding(p,undefined,player.group),(x,z)=>world.getGroundHeight(x,z));
        if(exit)player.resetPosition(exit,yaw);
      }
      audioManagerRef.current?.playBambooBlock();
      return;
    }

    let nearestSeat: InteractiveSpot | null = null;
    if (
      activeSpotRef.current?.type === "seat" &&
      activeSpotRef.current.data?.availableForPlayer === true
    ) {
      nearestSeat = activeSpotRef.current;
    } else if (worldRef.current) {
      let minDist = 2.8;
      for (const spot of worldRef.current.interactiveSpots) {
        if (spot.type === "seat" && spot.data?.availableForPlayer === true) {
          const d = player.position.distanceTo(spot.position);
          if (d < minDist) {
            minDist = d;
            nearestSeat = spot;
          }
        }
      }
    }

    if (nearestSeat) {
      joinSeatRef.current(nearestSeat);
    } else {
      setDialogueData({
        name: "Chọn chỗ ngồi",
        text: "Đến gần chòi hoặc dùng nút Chọn chỗ · vào hội.",
      });
    }
    audioManagerRef.current?.playBambooBlock();
  }, []);

  // Keyboard Handlers & Window Focus Safety
  useEffect(() => {
    const syncKeyState = () => {
      setActiveKeys({
        forward: inputRef.current.forward,
        backward: inputRef.current.backward,
        left: inputRef.current.left,
        right: inputRef.current.right,
        sprint: inputRef.current.sprint,
        jump: inputRef.current.jump,
      });
    };

    const clearHeldInputs = () => {
      inputRef.current.forward = false;
      inputRef.current.backward = false;
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.sprint = false;
      inputRef.current.jump = false;
      cameraOrbit.current.isDragging = false;
      syncKeyState();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(
          (e.target as HTMLElement)?.tagName,
        ) ||
        (e.target as HTMLElement)?.isContentEditable
      )
        return;
      if (blockedInput.current && e.code !== "Escape") return;

      const code = e.code;
      let movementChanged = false;
      if (
        (code === "KeyW" || code === "ArrowUp") &&
        !inputRef.current.forward
      ) {
        inputRef.current.forward = true;
        movementChanged = true;
      }
      if (
        (code === "KeyS" || code === "ArrowDown") &&
        !inputRef.current.backward
      ) {
        inputRef.current.backward = true;
        movementChanged = true;
      }
      if ((code === "KeyA" || code === "ArrowLeft") && !inputRef.current.left) {
        inputRef.current.left = true;
        movementChanged = true;
      }
      if (
        (code === "KeyD" || code === "ArrowRight") &&
        !inputRef.current.right
      ) {
        inputRef.current.right = true;
        movementChanged = true;
      }
      if (
        (code === "ShiftLeft" || code === "ShiftRight") &&
        !inputRef.current.sprint
      ) {
        inputRef.current.sprint = true;
        movementChanged = true;
      }
      if (code === "Space") {
        if (!inputRef.current.jump) {
          inputRef.current.jump = true;
          movementChanged = true;
        }
        e.preventDefault();
      }
      if (movementChanged) syncKeyState();

      if (code === "KeyE" && !e.repeat) triggerInteraction();
      if (code === "KeyF") handleToggleSit();
      if (code === "KeyQ") playerRef.current?.triggerWave();
      if (code === "KeyC") {
        settingsMgr.updateSetting(
          "cameraMode",
          settingsRef.current.cameraMode === "3rd" ? "1st" : "3rd",
        );
      }
      if (code === "KeyR") resetCameraBehindPlayer();
      if (code === "KeyB") setShowInventoryModal((prev) => !prev);
      if (code === "KeyP" && !e.repeat) takePhotoRef.current();
      if (code === "Escape") {
        setDialogueData(null);
        setEnrolling(false);
        setShowComparison(false);
        setShowInventoryModal(false);
        setShowSettingsModal(false);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      let movementChanged = false;
      if ((code === "KeyW" || code === "ArrowUp") && inputRef.current.forward) {
        inputRef.current.forward = false;
        movementChanged = true;
      }
      if (
        (code === "KeyS" || code === "ArrowDown") &&
        inputRef.current.backward
      ) {
        inputRef.current.backward = false;
        movementChanged = true;
      }
      if ((code === "KeyA" || code === "ArrowLeft") && inputRef.current.left) {
        inputRef.current.left = false;
        movementChanged = true;
      }
      if (
        (code === "KeyD" || code === "ArrowRight") &&
        inputRef.current.right
      ) {
        inputRef.current.right = false;
        movementChanged = true;
      }
      if (
        (code === "ShiftLeft" || code === "ShiftRight") &&
        inputRef.current.sprint
      ) {
        inputRef.current.sprint = false;
        movementChanged = true;
      }
      if (code === "Space" && inputRef.current.jump) {
        inputRef.current.jump = false;
        movementChanged = true;
      }
      if (movementChanged) syncKeyState();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) clearHeldInputs();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearHeldInputs);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", clearHeldInputs);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [triggerInteraction, handleToggleSit]);

  // Mouse Orbit Camera Drag Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (Date.now() - lastTouchAt.current < 800) return;
    if (
      (blockedInput.current && !playerRef.current?.isSitting) ||
      e.target !== canvasRef.current
    )
      return;
    // Both Left or Right click can drag camera
    cameraOrbit.current.isDragging = true;
    cameraOrbit.current.lastMouseX = e.clientX;
    cameraOrbit.current.lastMouseY = e.clientY;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (Date.now() - lastTouchAt.current < 800) return;
    if (
      !cameraOrbit.current.isDragging &&
      !(
        settingsRef.current.cameraMode === "1st" &&
        e.target === canvasRef.current &&
        !blockedInput.current
      )
    )
      return;
    const dx = e.clientX - cameraOrbit.current.lastMouseX;
    const dy = e.clientY - cameraOrbit.current.lastMouseY;
    cameraOrbit.current.lastMouseX = e.clientX;
    cameraOrbit.current.lastMouseY = e.clientY;

    const multX = settingsMgr.getSensitivityMultiplier(
      settingsRef.current.cameraSensitivityX,
    );
    const multY = settingsMgr.getSensitivityMultiplier(
      settingsRef.current.cameraSensitivityY,
    );
    const invert = settingsRef.current.invertY ? -1 : 1;

    cameraOrbit.current.yaw -= dx * 0.0055 * multX;
    cameraOrbit.current.pitch = Math.max(
      settingsRef.current.cameraMode === "1st" ? -1.35 : 0.08,
      Math.min(
        1.2,
        cameraOrbit.current.pitch +
          dy *
            0.0045 *
            multY *
            invert *
            (settingsRef.current.cameraMode === "1st" ? -1 : 1),
      ),
    );
  };

  const handleMouseUp = () => {
    cameraOrbit.current.isDragging = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (
      (blockedInput.current && !playerRef.current?.isSitting) ||
      e.target !== canvasRef.current
    )
      return;
    cameraOrbit.current.distance = Math.max(
      cameraOrbit.current.minDistance,
      Math.min(
        cameraOrbit.current.maxDistance,
        cameraOrbit.current.distance + e.deltaY * 0.004,
      ),
    );
  };

  const resetCameraBehindPlayer = () => {
    if (playerRef.current) {
      cameraOrbit.current.yaw = Math.PI;
      cameraOrbit.current.pitch = 0.24;
    }
  };

  // Photo Mode Snapshot Capture
  const triggerTakePhotoCapture = async () => {
    if (photoCaptureBusyRef.current) return;
    audioManagerRef.current?.playCameraShutter();
    playerRef.current?.triggerTakePhoto();

    // Trigger flash animation
    setIsPhotoShutterFlashed(true);
    setTimeout(() => setIsPhotoShutterFlashed(false), 300);

    const canvas = canvasRef.current;
    if (!canvas) return;

    photoCaptureBusyRef.current = true;
    try {
      const renderer = rendererRef.current,
        scene = sceneRef.current,
        camera = cameraRef.current;
      if (
        !renderer ||
        !scene ||
        !camera ||
        renderer.getContext().isContextLost()
      )
        throw new Error("WebGL chưa sẵn sàng");
      const booth =
        playerRef.current &&
        !riding &&
        isAtPhotobooth(
          heritageMode,
          playerRef.current.position,
          playerRef.current.isSitting,
        );
      let dataUrl: string;
      if (booth) {
        const config = await fetch("/api/site-operations", {
          cache: "no-store",
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        const result = await boothPhoto(
          renderer,
          scene,
          playerRef.current!.group,
          config?.photoboothFrameUrl || PHOTOBOOTH.frame,
          [playerRef.current!.rig.headGroup, playerRef.current!.rig.neckMesh],
          heritageMode,
          playerRef.current!.rig,
        );
        dataUrl = result.url;
        if (result.warning) window.alert(result.warning);
      } else dataUrl = capturePhoto(renderer, scene, camera);
      setCapturedPhotoUrl(dataUrl);
      void trackExperience("photo_success", {
        map: heritageMode,
        mode: online ? "multiplayer" : "single",
      });
      setShowPhotoModeModal(true);
      questMgr.completeCurrentQuest(); // Quest 5 complete
    } catch (err) {
      console.warn("Could not export canvas to image", err);
      window.alert("Không chụp được. Hãy tải lại game và thử lại.");
    } finally {
      photoCaptureBusyRef.current = false;
    }
  };

  takePhotoRef.current = () => void triggerTakePhotoCapture();

  // Reset Game From Start
  const handleResetGame = () => {
    openingRef.current = false;
    drawAfterDeliveryRef.current=false;
    setOpening(false);
    callEpochRef.current++;
    if (revealTimerRef.current !== null)
      window.clearTimeout(revealTimerRef.current);
    audioManagerRef.current?.pauseLiveChant();
    vehicleRef.current?.forceExit();
    setRiding(false);
    playerRef.current?.resetPosition(new THREE.Vector3(0, 0, 3.8));
    cameraOrbit.current.yaw = Math.PI;
    cameraOrbit.current.pitch = 0.24;
    vehicleRef.current?.dismount();
    setRiding(!!vehicleRef.current?.active);
    questMgr.resetQuests();
    worldRef.current?.setFestivalState("idle");
    setIsGameActive(false);
    setDialogueData(null);
    audioManagerRef.current?.playGong();
  };

  // Touch Virtual Joystick Handlers
  const handleTouchStart = (e: React.PointerEvent) => {
    if (
      e.pointerType === "mouse" ||
      touchState.current.pointerId !== null ||
      playerRef.current?.isSitting
    )
      return;
    e.preventDefault();
    e.stopPropagation();
    lastTouchAt.current = Date.now();
    e.currentTarget.setPointerCapture(e.pointerId);
    touchState.current.pointerId = e.pointerId;
    const touch = e;
    touchState.current.active = true;
    touchState.current.startX = touch.clientX;
    touchState.current.startY = touch.clientY;
    touchState.current.currX = touch.clientX;
    touchState.current.currY = touch.clientY;
  };

  const handleTouchMove = (e: React.PointerEvent) => {
    if (
      !touchState.current.active ||
      e.pointerId !== touchState.current.pointerId
    )
      return;
    e.preventDefault();
    e.stopPropagation();
    lastTouchAt.current = Date.now();
    const touch = e;
    const dx = touch.clientX - touchState.current.startX;
    const dy = touch.clientY - touchState.current.startY;
    const dist = Math.hypot(dx, dy);
    const maxR = 36;
    const angle = Math.atan2(dy, dx);
    const clampedR = Math.min(dist, maxR);

    const posX = Math.cos(angle) * clampedR;
    const posY = Math.sin(angle) * clampedR;
    setTouchPos({ x: posX, y: posY });

    inputRef.current.forward = posY < -12;
    inputRef.current.backward = posY > 12;
    inputRef.current.left = posX < -12;
    inputRef.current.right = posX > 12;
    inputRef.current.sprint = dist > 28;
  };

  const handleTouchEnd = (e?: React.PointerEvent) => {
    if (e && e.pointerId !== touchState.current.pointerId) return;
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      lastTouchAt.current = Date.now();
    }
    touchState.current.pointerId = null;
    touchState.current.active = false;
    setTouchPos({ x: 0, y: 0 });
    inputRef.current.forward = false;
    inputRef.current.backward = false;
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.sprint = false;
  };

  const handleLookStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse") return;
    lastTouchAt.current = Date.now();
    if (
      settingsRef.current.controlDevice !== "touch" ||
      blockedInput.current ||
      playerRef.current?.isSitting
    )
      return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!canStartTouchLook(e.clientX - rect.left, rect.width)) return;
    e.preventDefault();
    if (touchLook.current.start(e.pointerId, e.clientX, e.clientY))
      e.currentTarget.setPointerCapture(e.pointerId);
  };
  const handleLookMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse") return;
    lastTouchAt.current = Date.now();
    if (blockedInput.current || playerRef.current?.isSitting) {
      touchLook.current.end();
      return;
    }
    const delta = touchLook.current.move(e.pointerId, e.clientX, e.clientY);
    if (!delta) return;
    e.preventDefault();
    const clamp = (v: number) => Math.max(0.5, Math.min(1.25, v));
    cameraOrbit.current.yaw -=
      delta.dx *
      0.0025 *
      clamp(
        settingsMgr.getSensitivityMultiplier(
          settingsRef.current.cameraSensitivityX,
        ),
      );
    const first = settingsRef.current.cameraMode === "1st";
    const invert = settingsRef.current.invertY ? -1 : 1;
    cameraOrbit.current.pitch = Math.max(
      first ? -0.85 : 0.08,
      Math.min(
        0.85,
        cameraOrbit.current.pitch +
          delta.dy *
            0.002 *
            clamp(
              settingsMgr.getSensitivityMultiplier(
                settingsRef.current.cameraSensitivityY,
              ),
            ) *
            invert *
            (first ? -1 : 1),
      ),
    );
  };
  const handleLookEnd = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") {
      lastTouchAt.current = Date.now();
      touchLook.current.end(e.pointerId);
    }
  };

  // Game interaction: a call must be heard before the player raises a signal.
  const handleDrawCard = () => {
    if (openingRef.current || worldRef.current?.deliveringMarks) return;
    setAudioBlocked(false);
    const result = gameEngineRef.current?.drawNextCard();
    if (!result) return;
    const prepared = preparedFirstDraw.current?.id === result.card.id;
    preparedFirstDraw.current = null;
    if (!prepared) audioManagerRef.current?.playFestivalDrum();
    if (result.card.imageUrl) {
      const image = new Image();
      image.src = result.card.imageUrl;
    }
    void audioManagerRef.current?.preloadPublishedCall(
      gameEngineRef.current?.peekNextCard()?.audioUrl,
    );
    setGameMessage(
      result.card.isDemo
        ? "DEMO — đối chiếu mã trên thẻ và chủ động báo hiệu."
        : "Lắng nghe câu thai đã xuất bản và đối chiếu thẻ.",
    );
    const epoch = ++callEpochRef.current;
    const reveal = (failed = false) => {
      if (epoch === callEpochRef.current) {
        if (failed) {
          setAudioBlocked(true);
          setGameMessage(
            "Audio chưa phát xong. Chạm thử lại để nghe đúng câu hiện tại.",
          );
          return;
        }
        gameEngineRef.current?.finishChant();
      }
    };
    if (!prepared) worldRef.current?.beginStageCall(result.card.imageUrl);
    setGameMessage("Người Hiệu đang rút thẻ mới từ ống…");
    revealTimerRef.current = window.setTimeout(
      () => {
        if (epoch !== callEpochRef.current) return;
        setGameMessage(
          result.card.isDemo
            ? "DEMO · Đối chiếu mã kiểm thử."
            : "Người Hiệu cầm thẻ vừa rút và hô câu thai.",
        );
        if (!result.card.audioUrl)
          revealTimerRef.current = window.setTimeout(reveal, 1800);
        else
          void audioManagerRef.current
            ?.playPublishedCall(result.card.audioUrl, reveal)
            .then((played) => {
              if (!played && epoch === callEpochRef.current) {
                setAudioBlocked(true);
                setGameMessage("Chạm thử lại để phát câu thai hiện tại.");
              }
            });
      },
      prepared ? 0 : CARD_DRAW_SECONDS * 1000,
    );
  };

  drawCallRef.current=handleDrawCard;
  const respondToCall = (raiseSignal: boolean) => {
    const result = gameEngineRef.current?.respondToCall(raiseSignal);
    if (!result) return;
    audioManagerRef.current?.pauseLiveChant();
    setGameMessage(result.feedback);
    if(!result.finished&&worldRef.current?.deliveringMarks)drawAfterDeliveryRef.current=true;
    if (raiseSignal) {
      audioManagerRef.current?.playBambooBlock();
      if (result.correct) playerRef.current?.triggerWave();
    }
  };

  const changeHeritageMode = (nextMode: HeritageMode) => {
    openingRef.current = false;
    drawAfterDeliveryRef.current=false;
    setOpening(false);
    callEpochRef.current++;
    if (revealTimerRef.current !== null)
      window.clearTimeout(revealTimerRef.current);
    setIsGameActive(false);
    worldRef.current?.setFestivalState("idle");
    if (playerRef.current?.isSitting) playerRef.current.toggleSitting();
    setGameState(null);
    setGameMessage("");
    setShowComparison(false);
    setActiveSpot(null);
    activeSpotRef.current = null;
    setEnrolling(false);
    setDialogueData(null);
    audioManagerRef.current?.pauseLiveChant();
    questMgr.setMode(nextMode);
    setHeritageMode(nextMode);
    void trackExperience("map_selected", {
      map: nextMode,
      mode: online ? "multiplayer" : "single",
    });
    setShowModeChooser(false);
  };

  const joinSeat = (seat: InteractiveSpot) => {
    if (onlineRef.current) return;
    const player = playerRef.current;
    if (!player || !gameEngineRef.current) return;
    if (vehicleRef.current?.active) {
      setDialogueData({
        name: "Vào hội",
        text: "Hãy dừng và xuống xe trước khi vào hội.",
      });
      return;
    }
    if (player.isSitting) player.toggleSitting();
    player.toggleSitting(seat.position, Number(seat.data?.rotY || 0));
    worldRef.current?.occupySeat(seat.position);
    if (settingsRef.current.controlDevice === "touch") {
      touchLook.current.end();
      handleTouchEnd();
    }
    setAudioBlocked(false);
    setEnrolling(false);
    setIsGameActive(true);
    setGameMessage(
      "Đã nhận thẻ và ngồi vào vị trí. Nhấn nghe lượt tiếp theo để bắt đầu.",
    );
    cameraOrbit.current.yaw = Number(seat.data?.rotY || 0);
    cameraOrbit.current.pitch = 0.15;
    settingsMgr.updateSetting("cameraMode", "1st");
    soloRoundRef.current = crypto.randomUUID();
    gameEngineRef.current.startNewGame(seat.name);
    void trackExperience("game_start", {
      map: heritageMode,
      mode: "single",
      once: soloRoundRef.current,
    });
    preparedFirstDraw.current = null;
    const firstCall = gameEngineRef.current.peekNextCard();
    const continuousOpening =
      ((heritageMode === "hoi_an" && firstCall?.name.normalize("NFC") === "Hương") ||
       (heritageMode === "binh_dinh" && firstCall?.name.normalize("NFC") === "Tứ Cẳng")) &&
      !!firstCall.audioUrl;
    void audioManagerRef.current?.preloadPublishedCall(firstCall?.audioUrl);
    openingRef.current = true;
    setOpening(true);
    worldRef.current?.setFestivalState("opening");
    const epoch = ++callEpochRef.current;

    let finished = false;
    const complete = (failed = false) => {
      if (failed) {
        if (epoch === callEpochRef.current) setAudioBlocked(true);
        return;
      }
      if (finished || epoch !== callEpochRef.current) return;
      finished = true;
      openingRef.current = false;
      setOpening(false);
      if (continuousOpening) gameEngineRef.current?.finishChant();
      else handleDrawCard();
    };
    let openingStarted = false;
    const playOpening = (failed = false) => {
      if (failed) {
        if (epoch === callEpochRef.current) setAudioBlocked(true);
        return;
      }
      if (openingStarted || epoch !== callEpochRef.current) return;
      openingStarted = true;
      if (continuousOpening) {
        const drawn = gameEngineRef.current?.drawNextCard();
        if (!drawn || drawn.card.id !== firstCall!.id) {
          setAudioBlocked(true);
          return;
        }
        worldRef.current?.beginStageCall(drawn.card.imageUrl);
        void audioManagerRef.current
          ?.playPublishedCall(drawn.card.audioUrl, complete)
          .then((played) => {
            if (!played && epoch === callEpochRef.current)
              setAudioBlocked(true);
          });
        void audioManagerRef.current?.preloadPublishedCall(
          gameEngineRef.current?.peekNextCard()?.audioUrl,
        );
        return;
      }
      const url = openingAudioRef.current;
      if (!url) {
        complete();
        return;
      }
      void audioManagerRef.current
        ?.playPublishedCall(url, complete, (remaining) => {
          if (
            epoch !== callEpochRef.current ||
            preparedFirstDraw.current ||
            !firstCall ||
            remaining <= 0 ||
            remaining > CARD_DRAW_SECONDS
          )
            return;
          preparedFirstDraw.current = { id: firstCall.id };
          worldRef.current?.beginStageCall(firstCall.imageUrl);
        })
        .then((played) => {
          if (!played && epoch === callEpochRef.current) setAudioBlocked(true);
        });
    };
    void audioManagerRef.current
      ?.playPublishedCall("/assets/festival-openings/drum-cue.wav", playOpening)
      .then((played) => {
        if (!played && epoch === callEpochRef.current) setAudioBlocked(true);
      });
    questMgr.completeCurrentQuest();
  };
  joinSeatRef.current = joinSeat;
  const startRandomGame = () => {
    if (!resourcesReady) return;
    const seats =
      worldRef.current?.interactiveSpots.filter(
        (s) => s.type === "seat" && s.data?.availableForPlayer === true,
      ) || [];
    if (heritageMode === "hoi_an")
      seats.push({
        id: "mat-player",
        type: "seat",
        name: "Chiếu sân hội",
        position: new THREE.Vector3(-2.4, 0.05, -1.2),
        radius: 2,
        prompt: "Ngồi chiếu",
        data: { rotY: Math.PI, availableForPlayer: true },
      });
    if (seats.length) joinSeat(seats[Math.floor(Math.random() * seats.length)]);
  };
  const leaveGame = () => {
    openingRef.current = false;
    drawAfterDeliveryRef.current=false;
    setOpening(false);
    callEpochRef.current++;
    if (revealTimerRef.current !== null)
      window.clearTimeout(revealTimerRef.current);
    setIsGameActive(false);
    audioManagerRef.current?.pauseLiveChant();
    worldRef.current?.setFestivalState("idle");
    if (playerRef.current?.isSitting) playerRef.current.toggleSitting();
  };

  const captionPlayback = React.useCallback(() => {
    const status = audioManagerRef.current?.getStatus();
    return {
      url: status?.liveChantUrl || "",
      time: status?.liveChantTime || 0,
      playing: status?.isLiveChantPlaying || false,
    };
  }, []);
  return (
    <div
      ref={containerRef}
      data-playing={isGameActive}
      className={`baichoi-viewport relative select-none overflow-hidden font-sans transition-all duration-300 ${
        isFullscreen
          ? "relative w-full h-[100dvh] bg-black"
          : "relative w-full h-[min(760px,88dvh)] rounded-3xl bg-neutral-950 border border-[#1b3829] shadow-2xl"
      }`}
      onContextMenu={(e) => e.preventDefault()}
      onMouseEnter={(e) => {
        cameraOrbit.current.lastMouseX = e.clientX;
        cameraOrbit.current.lastMouseY = e.clientY;
      }}
      onTouchStartCapture={() => {
        lastTouchAt.current = Date.now();
      }}
      onTouchMoveCapture={() => {
        lastTouchAt.current = Date.now();
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      {enrolling && (
        <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-4">
          <div className="festival-enroll">
            <h2 className="text-xl font-bold">
              Vào hội · {HERITAGE_MODES[heritageMode].title}
            </h2>
            <p>Nhận 3 quân bài và bắt đầu trải nghiệm.</p>
            {!resourcesReady && <p role="status" className="text-sm">Đang chuẩn bị quân bài…</p>}
            <button
              onClick={startRandomGame}
              disabled={!resourcesReady}
              className="p-3 rounded-lg bg-emerald-800"
            >
              Bắt đầu
            </button>
            <button
              onClick={() => setEnrolling(false)}
              className="block text-sm underline"
            >
              Tiếp tục khám phá
            </button>
          </div>
        </div>
      )}
      <div className="game-toolbar" data-open={toolsOpen}>
        <button
          disabled={!!online}
          onClick={() => {
            leaveGame();
            setShowModeChooser(true);
          }}
        >
          Hội Bài Chòi {HERITAGE_MODES[heritageMode].title} ▾
        </button>
        <button
          data-panel-trigger
          className="game-tools-toggle"
          aria-expanded={toolsOpen}
          aria-label="Công cụ trò chơi"
          onClick={() => setToolsOpen((v) => !v)}
        >
          {toolsOpen ? <X size={20}/> : <Menu size={20}/>}
        </button>
        <GameOrientationHint/>
        {toolsOpen && <PanelSurface className="game-tools" label="Menu trò chơi">
          {online?.leaveRoom && <button onClick={online.leaveRoom}><LogOut size={18}/>Rời phòng</button>}
          {onExit && <button onClick={onExit}><LogOut size={18}/>Rời trải nghiệm</button>}
          <button
            onClick={() => {
              setRulesOpen(true);
              setToolsOpen(false);
            }}
          >
            <BookOpen size={18}/>Luật chơi
          </button>
          {captionAvailable ? <button role="switch" aria-checked={captionEnabled} onClick={()=>setCaptionEnabled(v=>!v)}><Captions size={18}/>Phụ đề <small>{captionEnabled?'Bật':'Tắt'}</small></button> : <button disabled className="game-subtitles-pending"><Captions size={18}/>Phụ đề <small>Đang triển khai</small></button>}
          {captionAvailable && <label>
            Cỡ chữ
            <select
              value={captionSize}
              onChange={(e) =>
                setCaptionSize(e.target.value as typeof captionSize)
              }
            >
              <option value="small">Nhỏ</option>
              <option value="medium">Vừa</option>
              <option value="large">Lớn</option>
            </select>
          </label>}
          <button
            onClick={() =>
              settingsMgr.updateSetting(
                "cameraMode",
                settings.cameraMode === "1st" ? "3rd" : "1st",
              )
            }
          >
            <Camera size={18}/>Góc nhìn <small>{settings.cameraMode === "1st" ? "Thứ nhất" : "Thứ ba"}</small>
          </button>
          <button onClick={() => setShowHelp((v) => !v)}>
            <Gamepad2 size={18}/>{label("Điều khiển", "Controls")}
          </button>
          <button
            onClick={toggleFullscreen}
            aria-label="Toàn màn hình"
            title="Toàn màn hình"
          >
            <Maximize size={18}/>Toàn màn hình
          </button>
          <button onClick={() => setShowSettingsModal(true)}>
            <Settings size={18}/>{label("Cài đặt", "Settings")}
          </button>
        </PanelSurface>}
      </div>
      {!showModeChooser && !isGameActive && !dialogueData && (
        <output className="game-status absolute left-2 top-14 pointer-events-none rounded bg-black/60 px-2 text-xs text-white">
          {gameTimeStr} · {gameWeatherStr}
          {settings.showFPS && ` · ${fpsDisplay} FPS`}
        </output>
      )}
      {showHelp && (
        <div className="game-help">
          <p>
            WASD hoặc cần chạm để di chuyển. Kéo trên cảnh để nhìn. Chòi Du
            Khách luôn chừa sẵn cho bạn; chọn chòi khác thì NPC nhường chỗ. Bắt
            đầu → tự xếp chỗ và nhận thẻ → nghe hết hô → xem quân con → báo
            trúng nếu có trong thẻ.
          </p>
          <p className="text-xs my-2">{resourceNotice}</p>
          <p className="text-xs">
            Phông phố phía sau dùng hình dạng đường và nhà từ OSM, thu gọn để
            dựng cảnh. Sân hội, cửa tiệm và quầy hàng là bố trí hư cấu; không
            phải bản sao thành phố. Chiều cao nhà không có dữ liệu được minh
            họa.
          </p>
          <a
            className="text-xs underline"
            href={`/maps/${heritageMode}.json`}
            download
          >
            Tải dữ liệu phông phố · ODbL 1.0
          </a>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => {
                setShowInventoryModal(true);
                setShowHelp(false);
              }}
            >
              Túi đồ
            </button>
            <button
              onClick={() => {
                setShowComparison(true);
                setShowHelp(false);
              }}
            >
              Đối chiếu hai map
            </button>
            {!online && heritageMode === "hoi_an" && (
              <button
                onClick={() => {
                  leaveGame();
                  playerRef.current?.resetPosition(
                    new THREE.Vector3(0, 0.14, 18),
                  );
                  setShowHelp(false);
                }}
              >
                Ra bến thả đèn
              </button>
            )}
          </div>
        </div>
      )}
      {!online &&
        !showModeChooser &&
        !isGameActive &&
        !enrolling &&
        !activeGamePanel &&
        !showHelp &&
        !riding &&
        !dialogueData && (
          <button
            className="game-start"
            disabled={!resourcesReady}
            onClick={startRandomGame}
          >
            {label("Bắt đầu chơi", "Start playing")}
          </button>
        )}
      {!online && !isGameActive && !showModeChooser && !activeGamePanel && (
        <button
          className="game-photobooth-link"
          onClick={() => {
            playerRef.current?.resetPosition(
              getPhotobooth(heritageMode).position.clone(),
            );
          }}
        >
          <PhotoboothIcon aria-hidden="true" />
          Photobooth
        </button>
      )}
      {!showModeChooser && (
        <div className="absolute left-1 bottom-0 z-40 text-[9px] bg-black/65 text-white rounded px-1">
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap contributors
          </a>{" "}
          ·{" "}
          <a
            href="https://opendatacommons.org/licenses/odbl/1-0/"
            target="_blank"
            rel="noreferrer"
          >
            ODbL 1.0
          </a>
        </div>
      )}
      {showModeChooser && (
        <div className="absolute inset-0 z-50 bg-[#0b1712]/95 flex items-center justify-center p-4 overflow-auto">
          <div className="max-w-2xl w-full max-h-full overflow-y-auto overscroll-contain text-white space-y-4">
            <p className="text-amber-300 uppercase tracking-[.25em] text-xs font-semibold">
              Trải nghiệm nhập môn Bài Chòi
            </p>
            <h2 className="text-2xl sm:text-4xl font-black">
              Chọn bối cảnh trải nghiệm
            </h2>
            <AvatarGenderSelector
              value={avatarGender}
              onChange={setAvatarGender}
            />
            <p className="text-stone-300 text-sm">
              Hai không gian được thiết kế theo các bối cảnh nhóm nghiên cứu.
              Đây chưa phải bản tái hiện đầy đủ mọi phong cách thực hành ở địa
              phương.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["hoi_an", "binh_dinh"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => changeHeritageMode(mode)}
                  className="text-left bg-[#19382c] hover:bg-[#24513b] border border-amber-200/25 rounded-2xl p-5 space-y-2 transition-colors"
                >
                  <span className="text-xl font-black">
                    {HERITAGE_MODES[mode].title}
                  </span>
                  <p className="text-amber-200 text-sm">
                    {HERITAGE_MODES[mode].subtitle}
                  </p>
                  <p className="text-stone-200 text-xs leading-relaxed">
                    {HERITAGE_MODES[mode].formatNote}
                  </p>
                  <p className="text-stone-400 text-xs">
                    {HERITAGE_MODES[mode].researchStatus}
                  </p>
                  <span className="inline-block text-xs text-amber-200 pt-2">
                    Vào không gian →
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs text-stone-400 leading-relaxed">
              {CULTURAL_DISCLAIMER}
            </p>
          </div>
        </div>
      )}
      {rulesOpen && (
        <Tutorial
          autoStart
          onComplete={() => setRulesOpen(false)}
          onOpenChange={setShowTutorial}
        />
      )}
      <CaptionOverlay
        playback={captionPlayback}
        onAvailability={setCaptionAvailable}
        enabled={captionEnabled}
        size={captionSize}
      />
      {showComparison && (
        <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-lg w-full max-h-full overflow-y-auto rounded-2xl p-6 bg-[#14271e] text-white border border-amber-400/40 space-y-4">
            <h2 className="text-2xl font-bold">Nhật ký hai bối cảnh</h2>
            <p className="text-xs text-amber-200">
              Đã hoàn tất:{" "}
              {completedModes
                .map((mode) => HERITAGE_MODES[mode].title)
                .join(", ") || "Chưa có lượt"}{" "}
              · {completedModes.length}/2 bối cảnh
            </p>
            <p>
              <b>Điểm chung:</b> Người Hiệu, câu thai, quân bài và sự tương tác
              của người dự hội.
            </p>
            <p>
              <b>Điểm khác trong bản trải nghiệm:</b> Hội An có khu vực chòi và
              chiếu; Bình Định tập trung vào chòi và sân hội. Lời hô, luật và
              cách tổ chức chi tiết cần đối chiếu khảo sát.
            </p>
            <p>
              <b>Vì sao cần hai mode?</b> Hai bối cảnh được khảo sát không thể
              đại diện cho mọi cách thực hành Bài Chòi Trung Bộ.
            </p>
            <p className="text-xs text-stone-300">{CULTURAL_DISCLAIMER}</p>
            {festivalImages.map((photo) => (
              <figure key={photo.id}>
                <img
                  className="max-h-40 object-contain"
                  src={`/api/game-resources/files/${photo.id}`}
                  alt={photo.title}
                />
                <figcaption className="text-xs">
                  {photo.isDemo ? "DEMO · " : ""}
                  {photo.title}
                </figcaption>
              </figure>
            ))}
            <button
              onClick={() => setShowComparison(false)}
              className="bg-amber-400 text-black rounded-xl px-4 py-2 font-bold"
            >
              Trở lại
            </button>
          </div>
        </div>
      )}
      {/* 3D WebGL Canvas (Centered absolute inset-0) */}
      <canvas
        ref={canvasRef}
        tabIndex={-1}
        onPointerEnter={(e) => {
          if (
            e.pointerType === "mouse" &&
            Date.now() - lastTouchAt.current >= 800
          ) {
            cameraOrbit.current.lastMouseX = e.clientX;
            cameraOrbit.current.lastMouseY = e.clientY;
          }
        }}
        style={{ touchAction: "none" }}
        onPointerDown={handleLookStart}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookEnd}
        onPointerCancel={handleLookEnd}
        onLostPointerCapture={handleLookEnd}
        className="absolute inset-0 w-full h-full block cursor-grab active:cursor-grabbing outline-none"
      />

      {/* Camera Shutter Flash Animation */}
      {isPhotoShutterFlashed && (
        <div className="absolute inset-0 z-50 bg-white pointer-events-none animate-out fade-out duration-300" />
      )}

      {audioBlocked && isGameActive && (
        <button
          className="audio-resume"
          onClick={() => {
            const epoch = callEpochRef.current;
            void audioManagerRef.current?.retryPublishedCall().then((ok) => {
              if (epoch === callEpochRef.current) setAudioBlocked(!ok);
            });
          }}
        >
          {label("Tiếp tục / thử lại âm thanh", "Resume / retry audio")}
        </button>
      )}
      {/* WebGL Error fallback */}
      {webGLError && (
        <div className="absolute inset-0 z-40 bg-black/90 flex items-center justify-center p-6 text-center text-white">
          <div className="max-w-md p-6 bg-red-950/80 border border-red-500 rounded-2xl">
            <h3 className="font-bold text-lg mb-2 text-red-200">
              {label("Không tải được 3D", "3D unavailable")}
            </h3>
            <p className="text-sm text-red-300 mb-4">
              {lang === "en"
                ? "The device could not initialize or lost its graphics context. Close other applications and reload to try again."
                : webGLError}
            </p>
            <button
              className="px-4 py-3 rounded-xl bg-emerald-700 text-white"
              onClick={() => window.location.reload()}
            >
              {label("Tải lại trang", "Reload page")}
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DRIVER WORLD HUD: BOTTOM-LEFT CORNER                                      */}
      {/* Driver World Keycaps Display (Desktop) & Virtual Joystick (Mobile)        */}
      {/* ========================================================================= */}
      <div className="explore-controls absolute bottom-2.5 left-2.5 sm:bottom-4 sm:left-4 z-20 pointer-events-none flex flex-col gap-2">
        {/* On-screen Directional & Sprint Keycaps (Desktop Mode) */}
        <div
          className={
            settings.controlDevice === "touch"
              ? "hidden"
              : "desktop-keycaps flex items-end gap-3 pointer-events-auto"
          }
        >
          {/* WASD cluster */}
          <div className="flex flex-col items-center gap-1">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition shadow-md ${
                activeKeys.forward
                  ? "bg-[#22c55e] text-[#071d11] border-[#22c55e] scale-95"
                  : "bg-[#0c1813]/92 text-white border-[#1d3d2a]"
              }`}
            >
              <span>W</span>
            </div>
            <div className="flex gap-1">
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition shadow-md ${
                  activeKeys.left
                    ? "bg-[#22c55e] text-[#071d11] border-[#22c55e] scale-95"
                    : "bg-[#0c1813]/92 text-white border-[#1d3d2a]"
                }`}
              >
                <span>A</span>
              </div>
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition shadow-md ${
                  activeKeys.backward
                    ? "bg-[#22c55e] text-[#071d11] border-[#22c55e] scale-95"
                    : "bg-[#0c1813]/92 text-white border-[#1d3d2a]"
                }`}
              >
                <span>S</span>
              </div>
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition shadow-md ${
                  activeKeys.right
                    ? "bg-[#22c55e] text-[#071d11] border-[#22c55e] scale-95"
                    : "bg-[#0c1813]/92 text-white border-[#1d3d2a]"
                }`}
              >
                <span>D</span>
              </div>
            </div>
          </div>

          {/* Action Keys: Shift & Space */}
          <div className="flex flex-col gap-1">
            <div
              className={`px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-xs font-bold transition shadow-md ${
                activeKeys.sprint
                  ? "bg-[#22c55e] text-[#071d11] border-[#22c55e]"
                  : "bg-[#0c1813]/92 text-white border-[#1d3d2a]"
              }`}
            >
              <span className="text-[10px] text-[#8ca395]">Chạy</span>
              <span>Shift</span>
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-xs font-bold transition shadow-md ${
                activeKeys.jump
                  ? "bg-[#22c55e] text-[#071d11] border-[#22c55e]"
                  : "bg-[#0c1813]/92 text-white border-[#1d3d2a]"
              }`}
            >
              <span className="text-[10px] text-[#8ca395]">Nhảy</span>
              <span>Space</span>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Virtual Touch Joystick */}
        <div
          className={
            settings.controlDevice === "touch"
              ? "pointer-events-auto"
              : "hidden"
          }
        >
          <div
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#0c1813]/92 border border-[#1d3d2a] relative flex items-center justify-center touch-none shadow-xl"
            onPointerDown={handleTouchStart}
            onPointerMove={handleTouchMove}
            onPointerUp={handleTouchEnd}
            onPointerCancel={handleTouchEnd}
            onLostPointerCapture={handleTouchEnd}
          >
            <div
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#22c55e] shadow-lg pointer-events-none transition-transform duration-75"
              style={{
                transform: `translate(${touchPos.x}px, ${touchPos.y}px)`,
              }}
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DRIVER WORLD HUD: BOTTOM-RIGHT CORNER                                     */}
      {/* Speedometer (KM/H), Battery, Mouse hint, ALL Responsive Action Buttons     */}
      {/* ========================================================================= */}
      <div className="explore-controls absolute bottom-2.5 right-2.5 sm:bottom-4 sm:right-4 z-20 pointer-events-none flex flex-col items-end gap-1.5 sm:gap-2 max-w-[calc(100%-6.25rem)] sm:max-w-none">
        {/* Text-labeled Action Buttons: Zero icons, 100% visible across laptop, tablet & mobile */}
        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 pointer-events-auto flex-wrap justify-end">
          {/* Mobile Dedicated Jump Button */}
          <button
            onClick={() => {
              inputRef.current.jump = true;
              setTimeout(() => {
                inputRef.current.jump = false;
              }, 200);
            }}
            className="px-2.5 h-9 sm:h-10 rounded-xl bg-[#0c1813]/95 hover:bg-[#152e21] border border-[#1d3d2a] text-emerald-400 flex flex-col items-center justify-center transition shadow-lg active:scale-95 cursor-pointer md:hidden"
            title="Nhảy (Space)"
          >
            <span className="font-bold text-[10px] leading-tight">Nhảy</span>
            <span className="text-[7px] text-[#8ca395] font-mono leading-none">
              Space
            </span>
          </button>

          {/* Photo Button [P] */}
          <button
            onClick={triggerTakePhotoCapture}
            className="px-2.5 h-9 sm:h-10 md:h-11 rounded-xl sm:rounded-2xl bg-[#0c1813]/95 hover:bg-[#152e21] border border-[#1d3d2a] text-white flex flex-col items-center justify-center transition shadow-lg active:scale-95 cursor-pointer"
            title="Chụp ảnh kỷ niệm (P)"
          >
            <span className="font-bold text-[10px] sm:text-xs leading-tight">
              Ảnh
            </span>
            <span className="text-[7px] sm:text-[8px] text-[#8ca395] font-mono leading-none">
              P
            </span>
          </button>

          {/* Change Camera View [C] */}
          <button
            onClick={() =>
              settingsMgr.updateSetting(
                "cameraMode",
                settings.cameraMode === "3rd" ? "1st" : "3rd",
              )
            }
            className="px-2.5 h-9 sm:h-10 md:h-11 rounded-xl sm:rounded-2xl bg-[#0c1813]/95 hover:bg-[#152e21] border border-[#1d3d2a] text-white flex flex-col items-center justify-center transition shadow-lg active:scale-95 cursor-pointer"
            title="Đổi góc nhìn (C)"
          >
            <span className="font-bold text-[10px] sm:text-xs leading-tight">
              {settings.cameraMode === "3rd" ? "3rd" : "1st"}
            </span>
            <span className="text-[7px] sm:text-[8px] text-[#8ca395] font-mono leading-none">
              C
            </span>
          </button>

          {/* Reset Camera Behind Player [R] */}
          <button
            onClick={resetCameraBehindPlayer}
            className="px-2.5 h-9 sm:h-10 md:h-11 rounded-xl sm:rounded-2xl bg-[#0c1813]/95 hover:bg-[#152e21] border border-[#1d3d2a] text-white flex flex-col items-center justify-center transition shadow-lg active:scale-95 cursor-pointer"
            title="Về chính giữa (R)"
          >
            <span className="font-bold text-[10px] sm:text-xs leading-tight">
              Giữa
            </span>
            <span className="text-[7px] sm:text-[8px] text-[#8ca395] font-mono leading-none">
              R
            </span>
          </button>

          {/* Sit / Stand [F] */}
          <button
            onClick={handleToggleSit}
            className="px-2.5 h-9 sm:h-10 md:h-11 rounded-xl sm:rounded-2xl bg-[#0c1813]/95 hover:bg-[#152e21] border border-[#1d3d2a] text-amber-300 flex flex-col items-center justify-center transition shadow-lg active:scale-95 cursor-pointer"
            title="Ngồi / Đứng (F)"
          >
            <span className="font-bold text-[10px] sm:text-xs leading-tight">
              Ngồi
            </span>
            <span className="text-[7px] sm:text-[8px] text-[#8ca395] font-mono leading-none">
              F
            </span>
          </button>

          {/* Interact Button [E] */}
          {activeSpot?.id !== "photobooth" && (
            <button
              onClick={triggerInteraction}
              className={`px-3 h-9 sm:h-10 md:h-11 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center transition shadow-xl active:scale-95 cursor-pointer border ${
                activeSpot
                  ? "bg-[#22c55e] text-[#071d11] border-[#22c55e]"
                  : "bg-[#152e21] text-gray-300 border-[#1d3d2a]"
              }`}
              title="Tương tác (E)"
            >
              <span className="font-black text-[11px] sm:text-xs leading-tight">
                Dùng
              </span>
              <span className="text-[7px] sm:text-[8px] uppercase font-mono leading-none">
                E
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Proximity Interaction Prompt Banner */}
      {activeSpot && !riding && !isGameActive && (!online || online.view.game.status === "lobby") && !dialogueData && (
        <div className="game-prompt absolute bottom-16 sm:bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-auto max-w-[90vw]">
          <button
            onClick={
              activeSpot.id === "photobooth"
                ? () => void triggerTakePhotoCapture()
                : triggerInteraction
            }
            className="flex items-center gap-2 sm:gap-3 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#22c55e] hover:bg-[#1ea850] text-[#071d11] font-bold text-xs sm:text-sm shadow-[0_8px_24px_rgba(34,197,94,0.4)] border border-emerald-200 transition-transform active:scale-95 cursor-pointer"
          >
            <span className="px-1.5 py-0.5 rounded-md bg-black/20 text-[#071d11] text-[10px] sm:text-xs font-mono font-bold shrink-0">
              {activeSpot.id === "photobooth" ? "[P]" : "[E]"}
            </span>
            <span className="min-w-0">
              {activeSpot.prompt.replace(/^(Nhấn )?\[EP\]\s*/i, "")}
            </span>
          </button>
        </div>
      )}

      {riding && (
        <button
          className="ride-exit absolute right-3 top-20 z-30 bg-amber-200 text-black rounded-xl p-3"
          onClick={() => {
            if (vehicleRef.current?.dismount()) setRiding(false);
          }}
        >
          Xuống xe · E
        </button>
      )}
      {/* NPC Dialogue Modal */}
      {dialogueData && (
        <div className="game-dialogue absolute inset-x-4 bottom-24 sm:bottom-28 max-w-xl mx-auto z-30 pointer-events-auto">
          <div className="bg-[#0c1813]/96 border border-[#1d3d2a] rounded-2xl p-4 sm:p-5 shadow-2xl text-white space-y-3">
            <div className="flex items-center justify-between border-b border-[#183624] pb-2">
              <h4 className="font-bold text-base text-[#22c55e]">
                {dialogueData.name}
              </h4>
              <button
                onClick={() => setDialogueData(null)}
                className="text-stone-400 hover:text-white text-xs px-2 py-1 rounded-md bg-white/10 cursor-pointer"
              >
                [Esc] Đóng
              </button>
            </div>
            <p className="text-stone-200 text-sm sm:text-base italic leading-relaxed">
              {dialogueData.text}
            </p>
          </div>
        </div>
      )}

      {isGameActive && gameState && (
        <FestivalHUD
          hideSeatAction={!!activeGamePanel}
          opening={opening}
          delivering={deliveringMarks}
          state={gameState}
          message={gameMessage}
          notice={resourceNotice}
          onDraw={handleDrawCard}
          onSignal={() => respondToCall(true)}
          onNext={() => {
            const result = gameEngineRef.current?.respondToCall(false);
            if(result&&!result.finished){if(worldRef.current?.deliveringMarks)drawAfterDeliveryRef.current=true;else handleDrawCard();}
          }}
          onLeave={leaveGame}
          onAward={() => {
            if (worldRef.current?.deliveringMarks) return;
            if (gameEngineRef.current?.collectReward() && playerRef.current)
              worldRef.current?.presentFestivalReward(
                gameState,
                playerRef.current.position,
                playerRef.current.group.rotation.y,
              );
          }}
          onReplay={() => {
            leaveGame();
            setEnrolling(true);
          }}
        />
      )}
      {/* Settings Modal (15 real settings matching Driver World screenshot) */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        onResetGame={handleResetGame}
        onToggleFullscreen={toggleFullscreen}
        isFullscreen={isFullscreen}
        onPlayIntro={() => setShowIntroOverlay(true)}
      />

      {/* Inventory Modal (Backpack / Túi đồ · B) */}
      <InventoryModal
        mode={heritageMode}
        isOpen={showInventoryModal}
        onClose={() => setShowInventoryModal(false)}
        onUseItem={(itemId) => {
          if (itemId === "bai_choi_cards") {
            setShowInventoryModal(false);
            setEnrolling(true);
          } else if (itemId === "vintage_camera") {
            triggerTakePhotoCapture();
          } else if (itemId === "flower_lantern") {
            setShowInventoryModal(false);
            const released = worldRef.current?.releaseFestivalLantern(
              playerRef.current!.position,
            );
            if (released) audioManagerRef.current?.playLanternRelease();
            setDialogueData({
              name: "Thả đèn",
              text: released
                ? "Đèn đã được thả và đang trôi trên sông."
                : "Hãy đến bến sông Hội An. Trong Hướng dẫn có nút Ra bến thả đèn.",
            });
          }
        }}
      />

      {/* Photo Mode Modal */}
      <PhotoModeModal
        mode={heritageMode}
        isOpen={showPhotoModeModal}
        photoUrl={capturedPhotoUrl}
        onClose={() => setShowPhotoModeModal(false)}
        onRetake={() => {
          setShowPhotoModeModal(false);
          triggerTakePhotoCapture();
        }}
      />

      {/* Intro Movie Overlay */}
      {showIntroOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/92">
          <div className="relative w-full max-w-xl bg-[#0c1813] border border-[#1d3d2a] rounded-3xl p-6 text-white space-y-4 text-center">
            <h3 className="font-bold text-2xl text-white">
              Chào Mừng Đến Hội An 3D
            </h3>
            <p className="text-sm text-[#8ca395] leading-relaxed">
              Dạo bước trên các nếp nhà cổ tường vàng, lắng nghe tiếng mái chèo
              khua trên sông Hoài và ghé thăm hội Bài Chòi dân gian rộn ràng câu
              thai điệu lý cùng Anh Hiệu & Chị Hiệu.
            </p>
            <button
              onClick={() => setShowIntroOverlay(false)}
              className="px-6 py-2.5 bg-[#22c55e] text-[#071d11] font-bold rounded-xl text-sm cursor-pointer"
            >
              Bắt đầu khám phá ngay
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const BaiChoiSimulator: React.FC<BaiChoiSimulatorProps> = (props) => (
  <ExperienceGateway
    render={(online, avatar, onExit, displayName) => (
      <SimulatorCore
        {...props}
        online={online}
        avatar={avatar}
        onExit={onExit}
        displayName={displayName}
      />
    )}
  />
);
