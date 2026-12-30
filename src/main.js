import './styles.css';
import { formatCommentTime, siteDay } from './site-dates.js';
import { createVideos } from './videos.js';
import { createForumView } from './forum-view.js';
import { enableParentJump } from './discussion-links.js';
import { forumReplyKey, normalizeForumThreads } from './forum.js';
import { newsDateline, newsPosts } from './news.js';
import { commentThreads, deleteComment, recentComments } from './comments.js';
import { createSwordGrip } from './sword-grip.js';
import { createMuseumMemory } from './museum-memory.js';
import { fitEdgeSuspension, supportVanAtEdge } from './van-edge.js';
import { floatVan, stepFloat } from './van-float.js';
import { riverAt } from './river-physics.js';
import { cornerRollLimit, sideSupport, stepCornerRoll } from './van-corner.js';
import { createTurbo, restTurbo, stepTurbo, TURBO_LIMIT } from './van-turbo.js';
import { createTurboView } from './turbo-view.js';
import { beginVanPush, overturnedBox, stepVanPush } from './van-push.js';
import { nearbyPush, overturnedExit } from './van-assist.js';
import { animatePushPose, resetPushPose } from './push-pose.js';
import { stepVanRollover } from './van-rollover.js';
import { createLandingSprings, stepLandingSprings } from './van-suspension.js';
import { createTreeBonk, createTreeField, resolveTreeWalker } from './loose-trees.js';
import './vehicle-radio.css';
import { createVehicleRadio, createWorldMusicPlayer } from './vehicle-radio.js';
import { createShortCircuit } from './short-circuit.js';
import { createGameAudio } from './game-audio.js';
import { atRecoveryPanel } from './van-recovery.js';
import { createVanInteriors } from './van-interior.js';
import { boardingSpot, createRideTracker, drivingState, passengerExit, SHARED_CABIN, sharedRollPose, vanPose } from './supervan-ride.js';
import { atRearHatch, atWheel, cabinEntrance, SUPERVAN_EYE_HEIGHT } from './van-doors.js';
import { createDriverRig } from './driver-pose.js';
import * as THREE from 'three';
import { ColladaLoader } from 'three/examples/jsm/loaders/ColladaLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { createVanPaint } from './freesmart-paint.js';
import { nearbyParking, startVanSink, VAN_EXIT_TIME, vanDriverExit, vanPassengerExit, vanSinkPose } from './van-sink.js';
import { createTireMarks } from './tire-marks.js';
import { FORWARD_LIMIT, REVERSE_LIMIT, stepVanSpeed, stepSteering, stepVanTurn, vanContact,
  vanDoorZ, vanHalfLength, vanRearAxle, vanWheelBase } from './supervan.js';
import { createObjexxProps } from './objexx-props.js';
import { createTrainMenu } from './train-menu.js';
import { createObjexxRail } from './objexx-rail.js';
import { CITY_BOUNDS, createObjexxDistricts } from './objexx-districts.js';

import { atRim, blockRim, inFountain, stepOverRim } from './fountain-basin.js';
import { enterPool, ladderPoint, poolAt, poolEdge, stepSwimmer, withinLadderReach } from './pool-physics.js';
import { animateRemoteSwimmer, animateSwimmer, resetSwimPose, restArmSpread } from './swim-pose.js';
import { benchAction, isSeated, remainSeated, seatedPeer, standUp, yieldContestedSeat } from './plaza-seats.js';
import { createYoyleGuide } from './yoyle-guide.js';
import { teleportLanding } from './yoyle-teleport.js';
import { createYoyleCity } from './yoyle-city.js';
import { BOUNDS, PARKING, SPAWN } from './yoyle-plan.js';
import { loadYoyleImages } from './yoyle-surfaces.js';
import { createHotelLobby } from './yoyle-hotel-lobby.js';
import { museumId } from './yoyle-museum-layout.js';
import yoyleLicense from '../licenses/yoyleCityWords-LICENSE.txt?raw';

document.querySelector('#yoyle-license').textContent = yoyleLicense;

const privatePreview = import.meta.env.MODE === 'private-preview';

const canvas = document.querySelector('#game');
const chatForm = document.querySelector('#chatbox');
const chatInput = document.querySelector('#chat-input');
const speechStack = document.querySelector('#speech-stack');
const npcSpeechStack = document.querySelector('#npc-speech-stack');
const chatLog = document.querySelector('#chat-log');
const playBetaButton = document.querySelector('#play-beta');
const featurePreviewImage = document.querySelector('#feature-preview-image');
const characterButtons = Array.from(document.querySelectorAll('[data-character-id]'));
const characterStatus = document.querySelector('#character-status');
const doorPrompt = document.querySelector('#door-prompt');
const loginUsernameInput = document.querySelector('#login-username');
const loginPasswordInput = document.querySelector('#login-password');
const loginButton = document.querySelector('#login-button');
const registerButton = document.querySelector('#register-button');
const authStatus = document.querySelector('#auth-status');
const onlinePlayerName = document.querySelector('#online-player-name');
const onlineSection = document.querySelector('.online-section');
const onlineList = document.querySelector('#online-list');
const myObjexxLink = document.querySelector('#my-objexx-link');
const messagesLink = document.querySelector('#messages-link');
const friendsLink = document.querySelector('#friends-link');
const helpLink = document.querySelector('#help-link');
const homeTabLink = document.querySelector('#home-tab-link');
const videosTabLink = document.querySelector('#videos-tab-link');
const videosPage = document.querySelector('#videos-page');
let videos;
const gamesTabLink = document.querySelector('#games-tab-link');
const catalogTabLink = document.querySelector('#catalog-tab-link');
const shopTabLink = document.querySelector('#shop-tab-link');
const browseTabLink = document.querySelector('#browse-tab-link');
const peopleTabLink = document.querySelector('#people-tab-link');
const forumTabLink = document.querySelector('#forum-tab-link');
const commentsTabLink = document.querySelector('#comments-tab-link');
const newsTabLink = document.querySelector('#news-tab-link');
const homeMain = document.querySelector('#home-main');
const gamesPage = document.querySelector('#games-page');
const catalogPage = document.querySelector('#catalog-page');
const shopPage = document.querySelector('#shop-page');
const browsePage = document.querySelector('#browse-page');
const forumPage = document.querySelector('#forum-page');
const newsPage = document.querySelector('#news-page');
const myObjexxPage = document.querySelector('#my-objexx-page');
const commentsPage = document.querySelector('#comments-page');
const peoplePage = document.querySelector('#people-page');
const messagesPage = document.querySelector('#messages-page');
const friendsPage = document.querySelector('#friends-page');
const helpPage = document.querySelector('#help-page');
const publicProfilePage = document.querySelector('#public-profile-page');
const profileDisplayNameInput = document.querySelector('#profile-display-name');
const profileTaglineInput = document.querySelector('#profile-tagline');
const profileAboutInput = document.querySelector('#profile-about');
const profileObjectSelect = document.querySelector('#profile-object');
const profileColorSelect = document.querySelector('#profile-color');
const profileSaveButton = document.querySelector('#profile-save');
const profileResetButton = document.querySelector('#profile-reset');
const profileViewPublicButton = document.querySelector('#profile-view-public');
const profileBackHomeButton = document.querySelector('#profile-back-home');
const profileStatus = document.querySelector('#profile-status');
const profilePreviewName = document.querySelector('#profile-preview-name');
const profilePreviewTagline = document.querySelector('#profile-preview-tagline');
const profilePreviewObject = document.querySelector('#profile-preview-object');
const profilePreviewColor = document.querySelector('#profile-preview-color');
const profilePreviewFollowers = document.querySelector('#profile-preview-followers');
const profilePreviewFollowing = document.querySelector('#profile-preview-following');
const profilePreviewAbout = document.querySelector('#profile-preview-about');
const profileAvatarImage = document.querySelector('#profile-avatar-image');
const commentTextInput = document.querySelector('#comment-text');
const commentScopeSelect = document.querySelector('#comments-scope');
const commentTargetBox = document.querySelector('#comment-target');
const commentCancel = document.querySelector('#comment-cancel');
const commentPostButton = document.querySelector('#comment-post');
const commentsBackHomeButton = document.querySelector('#comments-back-home');
const commentsStatus = document.querySelector('#comments-status');
const attachmentPlayer = document.querySelector('#attachment-player');
const commentsList = document.querySelector('#comments-list');
const peopleSearchInput = document.querySelector('#people-search');
const peopleRefreshButton = document.querySelector('#people-refresh');
const peopleBackHomeButton = document.querySelector('#people-back-home');
const peopleStatus = document.querySelector('#people-status');
const peopleList = document.querySelector('#people-list');
const messageRecipientSelect = document.querySelector('#message-recipient');
const messageSubjectInput = document.querySelector('#message-subject');
const messageBodyInput = document.querySelector('#message-body');
const messageSendButton = document.querySelector('#message-send');
const messageRefreshButton = document.querySelector('#message-refresh');
const messagesBackHomeButton = document.querySelector('#messages-back-home');
const messagesStatus = document.querySelector('#messages-status');
const messagesInboxList = document.querySelector('#messages-inbox');
const messagesSentList = document.querySelector('#messages-sent');
const friendsFollowersCount = document.querySelector('#friends-followers-count');
const friendsFollowingCount = document.querySelector('#friends-following-count');
const friendsFindPeopleButton = document.querySelector('#friends-find-people');
const friendsBackHomeButton = document.querySelector('#friends-back-home');
const friendsStatus = document.querySelector('#friends-status');
const friendsFollowingList = document.querySelector('#friends-following-list');
const friendsFollowersList = document.querySelector('#friends-followers-list');
const helpPlayButton = document.querySelector('#help-play');
const helpMyPageButton = document.querySelector('#help-my-page');
const helpPeopleButton = document.querySelector('#help-people');
const helpMessagesButton = document.querySelector('#help-messages');
const helpForumButton = document.querySelector('#help-forum');
const helpCommentsButton = document.querySelector('#help-comments');
const helpBackHomeButton = document.querySelector('#help-back-home');
const statsAccountCount = document.querySelector('#stats-account-count');
const publicProfileName = document.querySelector('#public-profile-name');
const publicProfileUsername = document.querySelector('#public-profile-username');
const publicProfileTagline = document.querySelector('#public-profile-tagline');
const publicProfileObject = document.querySelector('#public-profile-object');
const publicProfileColor = document.querySelector('#public-profile-color');
const publicProfileFollowers = document.querySelector('#public-profile-followers');
const publicProfileFollowing = document.querySelector('#public-profile-following');
const publicProfileCreated = document.querySelector('#public-profile-created');
const publicProfileAboutText = document.querySelector('#public-profile-about-text');
const publicProfileAvatarImage = document.querySelector('#public-profile-avatar-image');
const publicFollowButton = document.querySelector('#public-follow-button');
const publicProfileBackButton = document.querySelector('#public-profile-back');
const publicProfileStatus = document.querySelector('#public-profile-status');
const gamesPlayButton = document.querySelector('#games-play-button');
const gamesPlayButtons = Array.from(document.querySelectorAll('[data-play-place]'));
const catalogStatus = document.querySelector('#catalog-status');
const catalogMyPageButton = document.querySelector('#catalog-my-page');
const catalogObjectButtons = Array.from(document.querySelectorAll('[data-catalog-object]'));
const shopBalance = document.querySelector('#shop-balance');
const shopStatus = document.querySelector('#shop-status');
const shopInventory = document.querySelector('#shop-inventory');
const shopBuyButtons = Array.from(document.querySelectorAll('[data-shop-buy]'));
const shopSwordPreviewCanvas = document.querySelector('#shop-sword-preview');
const browseSearchInput = document.querySelector('#browse-search');
const browseStatus = document.querySelector('#browse-status');
const browseResults = document.querySelector('#browse-results');
const forumTitleInput = document.querySelector('#forum-title');
const forumBodyInput = document.querySelector('#forum-body');
const forumPostButton = document.querySelector('#forum-post');
const forumClearButton = document.querySelector('#forum-clear');
const forumStatus = document.querySelector('#forum-status');
const updateCommentComposer = setupDiscussionComposer(commentPostButton, commentTextInput);
const updateForumComposer = setupDiscussionComposer(forumPostButton, forumTitleInput, forumBodyInput);
const forumView = createForumView({
  canPost: canPostDiscussion,
  authorNode: discussionAuthorNode,
  formatTime: formatCommentTime,
  replyItem: commentItem,
  authorLabel: discussionAuthor,
  save: saveForumReply,
  status: setForumStatus,
});
const newsList = document.querySelector('#news-list');
const newsArticleTitle = document.querySelector('#news-article-title');
const newsArticleDate = document.querySelector('#news-article-date');
const newsArticleBody = document.querySelector('#news-article-body');
const personalMenuButton = document.querySelector('#personal-menu-button');
const personalMenu = document.querySelector('#personal-menu');
const personalMenuCloseButton = document.querySelector('#personal-menu-close');
const personalBalance = document.querySelector('#personal-balance');
const personalGearList = document.querySelector('#personal-gear-list');
const personalStatus = document.querySelector('#personal-status');
const cityShopMenu = document.querySelector('#city-shop-menu');
const cityShopCloseButton = document.querySelector('#city-shop-close');
const cityShopBalance = document.querySelector('#city-shop-balance');
const cityShopInventory = document.querySelector('#city-shop-inventory');
const cityShopStatus = document.querySelector('#city-shop-status');
const cityShopBuyButtons = Array.from(document.querySelectorAll('[data-city-shop-buy]'));
const homeMusicToggleButton = document.querySelector('#home-music-toggle');
const menuButton = document.querySelector('#menu-button');
const gameMenu = document.querySelector('#game-menu');
const menuCloseButton = document.querySelector('#menu-close');
const gameMusicToggleButton = document.querySelector('#game-music-toggle');
const controlHints = document.querySelector('#control-hints');
const controllerStatus = document.querySelector('#controller-status');
const controlModeButtons = Array.from(document.querySelectorAll('[data-control-mode]'));
const musicToggleButtons = [homeMusicToggleButton, gameMusicToggleButton].filter(Boolean);
const effectsToggle = document.querySelector('#effects-toggle');
const effects = createGameAudio(import.meta.env.OBJEXX_EFFECTS, effectsToggle);
const treeBonk = createTreeBonk(speed => effects.play('bonk', Math.min(.95, .2 + speed * .021)));
const memory = createMuseumMemory(import.meta.env.OBJEXX_VASE_FILMS, () => {
  keys.clear();
  stopPlayerMotion();
  stopWorldMusic(false);
  effects.stop();
}, () => {
  keys.clear();
  world.cameraSnap = true;
  playWorldMusic(false);
});
const menuItems = [
  ...document.querySelectorAll('[data-menu-action], [data-control-mode]'),
  gameMusicToggleButton,
  effectsToggle.hidden ? null : effectsToggle,
  menuCloseButton,
].filter(Boolean);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc7e8);
scene.fog = new THREE.Fog(0x8fc7e8, 36, 86);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 120);

const turboView = createTurboView(camera);
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const clock = new THREE.Clock();
const keys = new Set();
const speechMessages = [];
const chatMessages = [];
let accountMessages = [];
const worldColliders = [];
const cityTrees = createTreeField(worldColliders, 'city');
let cityDistricts, cityProps, rail;
let trainDestination = null;
let cityDownload = null;
const trainDoor = { action: 'train', exitLabel: 'Board Train' };
const trainMenu = createTrainMenu(preparePlace, destination => {
  if (!rail.depart(destination, player.root.position)) return false;
  rememberReturnPoint();
  trainDestination = destination;
  player.root.visible = false;
  document.body.classList.add('on-train');
  return true;
});
const doorZones = [];
const shopZones = [];
const interiorRooms = new Map();
let vanInteriors;
const shopInteriorIds = new Set();
const worldGroups = {
  neighborhood: null,
  city: null,
  yoyle: null,
  interiors: null,
};
const remotePlayers = new Map();
let localPlayerName = 'You';
let activePlaceId = 'neighborhood';
// Session-only return points belong to the map, independent of the avatar.
const returnPoints = new Map();
let yoyle = null;
const originalSky = scene.background;
const originalFog = scene.fog;
const goldenSky = new THREE.Color(0xffdc5a);
const goldenFog = new THREE.Fog(0xffcb83, 170, 690);
const cityFog = new THREE.Fog(0x8fc7e8, 74, 206);
const initialVans = [
  { placeId: 'city', x: -18, z: -116, heading: Math.PI / 2 },
  { placeId: 'yoyle', ...PARKING, heading: 0 },
];
const parkedVans = Object.fromEntries(initialVans.map(({ placeId, x, z, heading }) =>
  [placeId, { position: new THREE.Vector3(x, .08, z), heading }]));
let activeHomeView = 'home';
let selectedPublicUsername = '';
let apiAvailable = false;
let publicData = createEmptyPublicData();
let publicDataReady = Promise.resolve(publicData);
const apiBase = '/api/objexx';
const accountStorageKey = 'objexx.accounts.v1';
const sessionStorageKey = 'objexx.session.v1';
const profileStoragePrefix = 'objexx.profile.v1.';
const commentsStorageKey = 'objexx.comments.v1';
const followsStorageKey = 'objexx.follows.v1';
const characterStorageKey = 'objexx.character.v1';
const forumStorageKey = 'objexx.forum.v1';
const messagesStorageKey = 'objexx.messages.v1';
const shopStoragePrefix = 'objexx.shop.v1.';
const musicStorageKey = 'objexx.music.v1';
const supervanAssetPath = '/assets/vehicles/freesmart-supervan/';
const speechLifetime = 5200;
const chatHistoryLimit = 40;
const waveDuration = 0.68;
const gearSwingDuration = 0.56;
let commentsScope = 'general';
let commentTarget = null;
const commentDrafts = new Map();
const messagesLimit = 80;
const favoriteObjects = ['Pen', 'Marker', 'Liy'];
const currencyName = 'Obcoinz';
const shopTestStartingBalance = 100;
const dailyObcoinzBonus = 5;
const swordPriceAdjustmentId = 'sword-price-50-to-10';
const shopItems = {
  sword: {
    id: 'sword',
    name: 'Sword',
    price: 10,
    type: 'Gear',
    assetPath: '/assets/shop/sword/',
    mtl: 'Sword.mtl',
    model: 'Sword.obj',
  },
};
const shopState = {
  balance: shopTestStartingBalance,
  inventory: new Set(),
  priceAdjustments: new Set(),
  lastDailyBonusDate: '',
  dailyBonusGranted: false,
  dailyBonusUsername: '',
};
const places = {
  neighborhood: {
    id: 'neighborhood',
    name: 'Objexx Test Place',
    spawn: new THREE.Vector3(0, 0, 8),
    yaw: 0,
    pitch: 0.28,
    bounds: {
      minX: -70,
      maxX: 70,
      minZ: -70,
      maxZ: 70,
    },
  },
  yoyle: {
    id: 'yoyle',
    name: 'Yoyle City',
    spawn: new THREE.Vector3(SPAWN.x, 0, SPAWN.z),
    yaw: Math.PI + 0.21,
    pitch: -0.29,
    bounds: BOUNDS,
  },
  city: {
    id: 'city',
    name: 'Objexx City',
    spawn: new THREE.Vector3(-31, 0, -94.4),
    yaw: 0,
    pitch: 0.24,
    bounds: CITY_BOUNDS,
  },
};
const browseEntries = [
  {
    title: 'Objexx Test Place',
    kind: 'Game',
    text: 'Play the current beta world with houses, chat, Pen, Marker, and Liy.',
    action: 'games',
  },
  {
    title: 'Yoyle City',
    kind: 'Game',
    text: 'Explore the abandoned museum, stadium and observation tower across the Yoyle River.',
    action: 'games',
  },
  {
    title: 'Objexx City',
    kind: 'Game',
    text: 'Drive through 36 blocks, from the old shops to the clock tower, station and fairground.',
    action: 'games',
  },
  {
    title: 'Pen',
    kind: 'Catalog',
    text: 'Set Pen as your favorite object or play as Pen.',
    action: 'catalog',
  },
  {
    title: 'Marker',
    kind: 'Catalog',
    text: 'Set Marker as your favorite object or play as Marker.',
    action: 'catalog',
  },
  {
    title: 'Liy',
    kind: 'Catalog',
    text: 'Set Liy as your favorite object or play as Liy.',
    action: 'catalog',
  },
  {
    title: 'Shop',
    kind: 'Shop',
    text: 'Spend Obcoinz on beta items.',
    action: 'shop',
  },
  {
    title: 'Sword',
    kind: 'Shop',
    text: 'Buy the test sword for 10 Obcoinz.',
    action: 'shop',
  },
  {
    title: 'People',
    kind: 'Members',
    text: 'Find public Objexx accounts and follow other players.',
    action: 'people',
  },
  {
    title: 'Forum',
    kind: 'Community',
    text: 'Post local beta threads and feedback.',
    action: 'forum',
  },
  {
    title: 'Latest News',
    kind: 'News',
    text: 'Read Objexx beta updates.',
    action: 'news',
  },
];
const pageMusicTracks = {
  default: '/assets/audio/the-oil-rig.mp3',
  games: '/assets/audio/salzburg.mp3',
  news: '/assets/audio/squarecat.mp3',
  shop: '/assets/audio/whiskey-lounge.mp3',
};
const worldMusicTracks = {
  neighborhood: '/assets/audio/donor.mp3',
  city: '/assets/audio/tycoon.mp3',
  yoyle: import.meta.env.OBJEXX_YOYLE_MUSIC,
  shop: '/assets/audio/whiskey-lounge.mp3',
};
const vehicleRadio = createVehicleRadio(worldMusicTracks, pageMusicTracks, () => playWorldMusic(false));
let worldMusicTrack = worldMusicTracks.neighborhood;
const worldPlayer = createWorldMusicPlayer(worldMusicTrack);
let worldMusic = worldPlayer.current;
let worldMusicWanted = false;
let pageMusicTrack = pageMusicTracks.default;
const pageMusic = new Audio(pageMusicTrack);
pageMusic.loop = true;
pageMusic.preload = 'auto';
pageMusic.volume = 0.16;
let pageMusicWanted = false;
const commentJingle = new Audio('/assets/audio/jingle-12.mp3');
commentJingle.loop = false;
commentJingle.preload = 'auto';
commentJingle.volume = 0.55;
let commentJingleActive = false;
commentJingle.addEventListener('ended', () => {
  commentJingleActive = false;
  debugState.commentJinglePlaying = false;
  if (settings.musicEnabled && document.body.classList.contains('home-active')) {
    playPageMusic();
  }
});
const characters = {
  pen: {
    id: 'pen',
    name: 'Pen',
    type: 'obj',
    assetPath: '/assets/pen/',
    mtl: 'Pen (PS2 Style).mtl',
    model: 'Pen (PS2 Style).obj',
    previewSrc: '/assets/test-place-thumbnail.svg',
    previewAlt: 'Objexx pen character',
    targetHeight: 3.2,
    pivots: {
      leftArm: [-0.24, 1.072, -0.016],
      rightArm: [0.24, 1.072, -0.016],
      leftLeg: [-0.1, 0.54, -0.01],
      rightLeg: [0.1, 0.54, -0.01],
    },
    armY: [0.85, 1.25],
    armX: 0.16,
    legY: 0.58,
    legX: 0.045,
    wave: {
      arm: 'rightArm',
      x: -0.3,
      y: 0.22,
      z: 1.36,
      wagY: 0.32,
      wagZ: 0.42,
      positionLift: 0.05,
      positionSide: 0.03,
    },
  },
  marker: {
    id: 'marker',
    name: 'Marker',
    type: 'dae',
    assetPath: '/assets/marker/',
    model: 'model.dae',
    previewSrc: '/assets/marker/marker-icon.svg',
    previewAlt: 'Objexx marker character',
    targetHeight: 3.15,
    pivots: {
      leftArm: [-0.34, 1.2, 0],
      rightArm: [0.34, 1.2, 0],
      leftLeg: [-0.16, 0.48, 0],
      rightLeg: [0.16, 0.48, 0],
    },
    armY: [0.74, 1.72],
    armX: 0.22,
    legY: 0.75,
    legX: 0.07,
    wave: {
      arm: 'leftArm',
      x: -0.22,
      y: 0.3,
      z: 1.28,
      wagY: 0.5,
      wagZ: 0.56,
      positionLift: 0.12,
      positionSide: 0.07,
      secondaryArm: 'rightArm',
      secondaryAmount: 0.22,
      helper: true,
    },
  },
  liy: {
    id: 'liy',
    name: 'Liy',
    type: 'obj',
    assetPath: '/assets/liy/',
    mtl: 'model.mtl',
    model: 'model.obj',
    previewSrc: '/assets/liy/liy-icon.svg',
    previewAlt: 'Objexx Liy light switch character',
    targetHeight: 3.15,
    pivots: {
      leftArm: [-0.94, 1.2, -0.21],
      rightArm: [0.96, 1.22, -0.21],
      leftLeg: [-0.3, 0.8, -0.25],
      rightLeg: [0.48, 0.8, -0.27],
    },
    partNames: {
      leftArm: ['Vert.001', 'Cube.002'],
      rightArm: ['Vert', 'Cube.001'],
      leftLeg: ['Vert.002', 'Cube.003'],
      rightLeg: ['Vert.003', 'Cube.004'],
    },
    armY: [0.38, 1.35],
    armX: 0.72,
    legY: 0.74,
    legX: 0.18,
    wave: {
      arm: 'leftArm',
      x: -0.22,
      y: 0.44,
      z: 2.25,
      wagY: 0.5,
      wagZ: 0.38,
      positionLift: 0.16,
      positionSide: 0.06,
      secondaryArm: 'rightArm',
      secondaryAmount: 0.12,
    },
  },
};
// Blueberry model by Pokych Adams (https://sketchfab.com/Pokych_Adams).
const blueberryNpc = {
  houseId: 'house-3',
  name: 'Blueberry',
  line: "go away. you're not supposed to see this",
  assetPath: '/assets/blueberry/',
  mtl: 'model.mtl',
  model: 'model.obj',
  targetHeight: 1.35,
  root: new THREE.Group(),
  loaded: false,
  speechUntil: 0,
  speechLifetime: 8200,
  anchorHeight: 1.42,
};
const shopPreview = {
  renderer: null,
  scene: null,
  camera: null,
  root: null,
  model: null,
  loaded: false,
  loading: false,
};
const pointer = {
  active: false,
  x: 0,
  y: 0,
};
const settings = {
  controlMode: 'pc',
  autoControlMode: true,
  musicEnabled: loadMusicEnabled(),
};
const menuState = {
  open: false,
  selectedIndex: 0,
};
const personalMenuState = {
  open: false,
};
const cityShopMenuState = {
  open: false,
};
const gamepadState = {
  connected: false,
  index: null,
  id: '',
  moveX: 0,
  moveZ: 0,
  lookX: 0,
  lookY: 0,
  accelerate: 0,
  brake: 0,
  sprint: false,
  heldA: false,
  heldRB: false,
  suppressed: new Set(),
  previousButtons: new Set(),
  pressedButtons: new Set(),
  justPressedButtons: new Set(),
};
const gamepadButtons = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  leftBumper: 4,
  rightBumper: 5,
  leftStick: 10,
  rightStick: 11,
  leftTrigger: 6,
  rightTrigger: 7,
  view: 8,
  menu: 9,
  dpadUp: 12,
  dpadDown: 13,
  dpadLeft: 14,
  dpadRight: 15,
};
const controlHintSets = {
  pc: [
    ['Move', 'WASD / Arrow Keys'],
    ['Look', 'Mouse drag or Q / E'],
    ['Jump', 'Space'],
    ['Interact', 'F'],
    ['Chat', 'Enter'],
    ['Menu', 'Esc'],
  ],
  controller: [
    ['Move', 'Left Stick'],
    ['Look', 'Right Stick'],
    ['Jump', 'A'],
    ['Interact', 'X'],
    ['Run', 'Right Trigger'],
    ['Menu', 'Menu Button'],
  ],
};
const swimControlHintSets = {
  pc: [
    ['Swim', 'WASD / Arrow Keys'],
    ['Swim faster', 'Shift'],
    ['Dive', 'Hold C'],
    ['Rise', 'Space'],
    ['Climb out', 'F at the edge'],
    ['Menu', 'Esc'],
  ],
  controller: [
    ['Swim', 'Left Stick'],
    ['Swim faster', 'Right Trigger'],
    ['Dive', 'Hold Left Trigger'],
    ['Rise', 'A'],
    ['Climb out', 'X at the edge'],
    ['Menu', 'Menu Button'],
  ],
};
const vehicleControlHintSets = {
  pc: [
    ['Accelerate', 'W / Up'],
    ['Brake / Reverse', 'S / Down'],
    ['Handbrake / Drift', 'Hold Space'],
    ['Steer', 'A / D'],
    ['Look', 'Mouse drag or Q / E'],
    ['Horn', 'H'],
    ['Change song', '[ / ]'],
    ['Exit Van', 'F'],
    ['Menu', 'Esc'],
  ],
  controller: [
    ['Accelerate', 'Right Trigger'],
    ['Brake / Reverse', 'Left Trigger'],
    ['Handbrake / Drift', 'Hold A'],
    ['Steer', 'Left Stick'],
    ['Look', 'Right Stick'],
    ['Horn', 'Press Left Stick'],
    ['Change song', 'D-pad Left / Right'],
    ['Exit Van', 'X'],
    ['Menu', 'Menu Button'],
  ],
};

const world = {
  yaw: 0,
  pitch: 0.28,
  cameraDistance: 12,
  cameraHeight: 4,
  cameraSnap: false,
  walkTime: 0,
  activeDoor: null,
  activeShop: null,
  activeRemoteId: null,
  activeVehicle: null,
  insideHouseId: null,
};

const rides = createRideTracker();
let seatedDriver = null;
let remoteSteering = 0;
const multiplayer = {
  socket: null,
  id: '',
  connected: false,
  sendAccumulator: 0,
  reconnectTimer: null,
};

const player = {
  root: new THREE.Group(),
  pivot: new THREE.Group(),
  model: null,
  parts: null,
  characterId: 'pen',
  loadToken: 0,
  velocity: new THREE.Vector3(),
  lastMove: new THREE.Vector3(0, 0, 1),
  groundedY: 0,
  swim: null,
  jumpY: 0,
  verticalVelocity: 0,
  grounded: true,
  jumpQueued: false,
  walkBlend: 0,
  waveTime: 0,
  loaded: false,
};

const updateTireMarks = createTireMarks();
const cityVehicle = {
  get id() { return this.pink ? 'freesmart-van' : 'freesmart-supervan'; },
  get name() { return this.pink ? 'FreeSmart Van' : 'FreeSmart Supervan'; },
  root: new THREE.Group(),
  visualRoot: new THREE.Group(),
  model: null,
  cabin: new THREE.Group(),
  driverSeat: new THREE.Object3D(),
  wheelRigs: [],
  loaded: false,
  loadError: '',
  occupied: false,
  sinking: null,
  rollover: null,
  push: null,
  springs: createLandingSprings(),
  turbo: createTurbo(),
  floating: null,
  speed: 0,
  heading: 0,
  acceleration: 0,
  steeringVisual: 0,
  handbrake: false,
  slip: 0,
  turnRate: 0,
  lateralAcceleration: 0,
  wheelSpin: 0,
  bodyPitch: 0,
  bodyHeave: 0,
  bodyRoll: 0,
  interactionRadius: 3.1,
  get collisionHalfWidth() { return this.rollover?.halfWidth ?? 2.3; },
  get collisionHalfLength() { return vanHalfLength(this.pink); },
  get wheelBase() { return vanWheelBase(this.pink); },
  get rearAxleOffset() { return vanRearAxle(this.pink); },
  get maxForwardSpeed() { return this.pink ? FORWARD_LIMIT : TURBO_LIMIT; },
  maxReverseSpeed: REVERSE_LIMIT,
};

const gearState = {
  root: new THREE.Group(),
  equippedItemId: null,
  model: null,
  slashTrail: null,
  loadToken: 0,
  loading: false,
  loaded: false,
  swingTime: 0,
  grip: null,
};

const debugState = {
  modelLoaded: false,
  position: [0, 0, 0],
  velocity: [0, 0, 0],
  grounded: true,
  speech: '',
  speechCount: 0,
  chatCount: 0,
  homeActive: true,
  swimming: false,
  diving: false,
  homeView: activeHomeView,
  activePlaceId,
  activePlaceName: places[activePlaceId].name,
  worldObjects: 0,
  visiblePlaceGroups: [],
  activeDoor: null,
  insideHouseId: null,
  cameraMode: 'third-person',
  controlMode: 'pc',
  menuOpen: false,
  gamepadConnected: false,
  gamepadId: '',
  controllerAccelerate: 0,
  controllerBrake: 0,
  controllerSteer: 0,
  playerName: 'You',
  character: 'Pen',
  characterId: 'pen',
  commentsCount: 0,
  messagesCount: 0,
  publicAccountsCount: 0,
  apiAvailable: false,
  multiplayerConnected: false,
  multiplayerId: '',
  remotePlayersCount: 0,
  onlinePlayersCount: 1,
  activeRemote: null,
  activeVehicle: null,
  vanLoaded: false,
  vanLoadError: '',
  vanVisible: false,
  vanPosition: [0, 0, 0],
  vanYaw: 0,
  driving: false,
  vehicleSpeed: 0,
  vehicleAcceleration: 0,
  vehicleSteering: 0,
  vehicleTurnRate: 0,
  vehicleTurnRadius: null,
  vehicleLateralAcceleration: 0,
  frontWheelAngle: 0,
  frontWheelLeftAngle: 0,
  frontWheelRightAngle: 0,
  wheelSpin: 0,
  wheelRigCount: 0,
  wheelMeshCount: 0,
  vanBodyPitch: 0,
  vanBodyHeave: 0,
  vanBodyRoll: 0,
  driverSeatPosition: [0, 0, 0],
  driverSeatDistance: null,
  remoteWaveHelpersVisible: 0,
  visibleInteriorRooms: 0,
  musicEnabled: settings.musicEnabled,
  musicPlaying: false,
  musicError: '',
  worldMusicTrack,
  pageMusicPlaying: false,
  pageMusicError: '',
  pageMusicTrack,
  commentJinglePlaying: false,
  commentJingleError: '',
  blueberryLoaded: false,
  blueberryVisible: false,
  blueberrySpeechVisible: false,
  shopBalance: shopTestStartingBalance,
  shopInventory: [],
  shopPreviewLoaded: false,
  personalMenuOpen: false,
  cityShopMenuOpen: false,
  equippedGear: null,
  equippedGearLoaded: false,
  equippedGearParent: '',
  equippedGearGrip: null,
  equippedGearGripSource: '',
  equippedGearWorldGrip: null,
  equippedGearSwinging: false,
  limbs: null,
};
window.__OBJEXX_DEBUG__ = debugState;

const scratch = {
  forward: new THREE.Vector3(),
  right: new THREE.Vector3(),
  move: new THREE.Vector3(),
  cameraOffset: new THREE.Vector3(),
  cameraTarget: new THREE.Vector3(),
  cameraRay: new THREE.Ray(),
  cameraHit: new THREE.Vector3(),
  cameraWall: new THREE.Box3(),
  desiredCamera: new THREE.Vector3(),
  speechAnchor: new THREE.Vector3(),
  npcSpeechAnchor: new THREE.Vector3(),
  cameraFacing: new THREE.Vector3(),
  viewDirection: new THREE.Vector3(),
  collisionPoint: new THREE.Vector2(),
  vehicleForward: new THREE.Vector3(),
  vehicleHeadingForward: new THREE.Vector3(),
  vehicleRearAxle: new THREE.Vector3(),
  vehiclePreviousPosition: new THREE.Vector3(),
  vehicleTravel: new THREE.Vector3(),
  vehicleDoor: new THREE.Vector3(),
  vehicleExit: new THREE.Vector3(),
  driverSeat: new THREE.Vector3(),
  driverSeatQuaternion: new THREE.Quaternion(),
};

setupLights();
setupWorld();
scene.add(player.root);
player.root.add(player.pivot);
player.root.add(gearState.root);
renderOnlineList();
refreshPlayerCounts();
setInterval(refreshPlayerCounts, 5000);
document.addEventListener('visibilitychange', refreshPlayerCounts);

if (privatePreview) {
  initializePrivatePreview();
} else {
  initializeAuth();
  publicDataReady = initializePublicData();
  publicDataReady.then(() => {
    initializeAuth();
    renderComments();
    renderPeopleDirectory();
    refreshVisibleProfileViews();
  });
}

setSelectedCharacter(loadSelectedCharacterId(), { save: false, load: false });

loadPlayerModel(player.characterId).catch((error) => {
  console.error('Failed to load Objexx player model:', error);
});
bindInput();
updateMusicToggleUi();
playPageMusic();
updateControlModeUi();
if (!privatePreview) {
  renderComments();
  renderPeopleDirectory();
}
const startupGamepad = getActiveGamepad();
if (startupGamepad) {
  setControlMode('controller', { manual: false });
  updateControllerStatus(startupGamepad);
} else {
  updateControllerStatus();
}
resize();
animate();

function setupLights() {
  const hemisphere = new THREE.HemisphereLight(0xdce7ef, 0x252724, 2.4);
  scene.add(hemisphere);

  const key = new THREE.DirectionalLight(0xffffff, 2.7);
  key.position.set(-8, 14, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.1;
  key.shadow.camera.far = 45;
  key.shadow.camera.left = -22;
  key.shadow.camera.right = 22;
  key.shadow.camera.top = 22;
  key.shadow.camera.bottom = -22;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x7fb6ff, 1.1);
  rim.position.set(9, 7, -10);
  scene.add(rim);
}

function setupWorld() {
  const environment = new THREE.Group();
  const neighborhoodGroup = new THREE.Group();
  const cityGroup = new THREE.Group();
  const interiorsGroup = new THREE.Group();

  environment.name = 'Objexx World';
  neighborhoodGroup.name = 'Objexx Test Place Exterior';
  cityGroup.name = 'Objexx City Exterior';
  interiorsGroup.name = 'Objexx Interior Rooms';
  worldGroups.neighborhood = neighborhoodGroup;
  worldGroups.city = cityGroup;
  worldGroups.interiors = interiorsGroup;
  environment.add(neighborhoodGroup, cityGroup, interiorsGroup);
  scene.add(environment);

  const grassMaterial = new THREE.MeshStandardMaterial({
    map: createGrassTexture(),
    roughness: 0.95,
    metalness: 0,
    flatShading: true,
  });
  const dirtPathMaterial = new THREE.MeshStandardMaterial({
    map: createDirtTexture({ repeatX: 1.4, repeatY: 13 }),
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });
  const dirtCrossPathMaterial = new THREE.MeshStandardMaterial({
    map: createDirtTexture({ repeatX: 9, repeatY: 1.2 }),
    roughness: 1,
    metalness: 0,
    flatShading: true,
  });

  const grass = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 6, 6), grassMaterial);
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  neighborhoodGroup.add(grass);

  const path = new THREE.Mesh(new THREE.PlaneGeometry(7, 78, 1, 12), dirtPathMaterial);
  path.rotation.x = -Math.PI / 2;
  path.rotation.z = 0.18;
  path.position.y = 0.018;
  path.receiveShadow = true;
  neighborhoodGroup.add(path);

  const crossPath = new THREE.Mesh(new THREE.PlaneGeometry(48, 6, 8, 1), dirtCrossPathMaterial);
  crossPath.rotation.x = -Math.PI / 2;
  crossPath.rotation.z = -0.08;
  crossPath.position.set(4, 0.02, -9);
  crossPath.receiveShadow = true;
  neighborhoodGroup.add(crossPath);

  const wallA = createSoftLowPolyMaterial(['#e6d29b', '#d5bd7c', '#f0dfaf', '#c7ad6e']);
  const wallB = createSoftLowPolyMaterial(['#b9d5df', '#9ebcc8', '#d7e6ea', '#8eaebd']);
  const wallC = createSoftLowPolyMaterial(['#d9b6aa', '#c99d90', '#e7c9bf', '#b88778']);
  const roofRed = createSoftLowPolyMaterial(['#9f241b', '#7e1814', '#bf3a2c', '#731411']);
  const roofBlue = createSoftLowPolyMaterial(['#2364ad', '#19508c', '#337fca', '#153f72']);
  const roofGreen = createSoftLowPolyMaterial(['#307144', '#255c38', '#41915b', '#1d492e']);

  const houses = [
    createHouse('house-1', -17, -15, 0.25, wallA, roofRed, 1.05, new THREE.Vector3(-28, 0, 56)),
    createHouse('house-2', 17, -13, -0.35, wallB, roofBlue, 0.94, new THREE.Vector3(-8, 0, 56)),
    createHouse('house-3', -22, 15, -0.85, wallC, roofGreen, 1.12, new THREE.Vector3(12, 0, 56)),
    createHouse('house-4', 18, 17, 0.72, wallA, roofRed, 0.86, new THREE.Vector3(32, 0, 56)),
  ];

  for (const house of houses) {
    neighborhoodGroup.add(house);
    registerHouseInteraction(house, 'neighborhood');
    const interior = createInteriorRoom(
      house.userData.houseId,
      house.userData.interiorCenter,
      house.userData.wallMaterial,
      house.userData.roofMaterial,
    );
    if (house.userData.houseId === blueberryNpc.houseId) {
      placeBlueberryNpc(interior);
    }
    interior.visible = false;
    interiorRooms.set(house.userData.houseId, interior);
    interiorsGroup.add(interior);
  }

  for (const patch of [
    [-10, 5, 0.2],
    [-4, 14, -0.4],
    [9, 8, 0.8],
    [12, -2, -0.7],
    [-19, -3, 0.5],
    [24, 4, -0.2],
  ]) {
    neighborhoodGroup.add(createGrassPatch(...patch));
  }

  for (const tree of [
    [-31, -23, 0.4],
    [30, -25, -0.6],
    [-31, 26, -0.2],
    [31, 24, 0.8],
  ]) {
    neighborhoodGroup.add(createLowPolyTree(...tree));
  }

  createCityMap(cityGroup, interiorsGroup);

  debugState.worldObjects = countRenderableWorldObjects(environment);
  updateInteriorVisibility();
}

function countRenderableWorldObjects(root) {
  let count = 0;

  root.traverse((object) => {
    if (object !== root && object.type !== 'Group') {
      count += 1;
    }
  });

  return count;
}

function createMottledTexture(colors, options = {}) {
  const {
    size = 64,
    cellSize = 4,
    repeatX = 4,
    repeatY = 4,
    baseColor = colors[0],
    pixelated = false,
  } = options;
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = size;
  canvasTexture.height = size;
  const context = canvasTexture.getContext('2d');

  context.fillStyle = baseColor;
  context.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += cellSize) {
    for (let x = 0; x < size; x += cellSize) {
      const pick = Math.abs(Math.sin((x + 13) * 12.9898 + (y + 7) * 78.233));
      const color = colors[Math.floor(pick * colors.length) % colors.length];
      context.fillStyle = color;
      context.fillRect(x, y, cellSize, cellSize);
    }
  }

  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = pixelated ? THREE.NearestFilter : THREE.LinearFilter;
  texture.minFilter = pixelated ? THREE.NearestFilter : THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;
  return texture;
}

function createSurfaceTexture({
  baseColor,
  fleckColors,
  lineColors = fleckColors,
  repeatX = 4,
  repeatY = 4,
  size = 128,
  flecks = 280,
  strokes = 80,
}) {
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = size;
  canvasTexture.height = size;
  const context = canvasTexture.getContext('2d');

  context.fillStyle = baseColor;
  context.fillRect(0, 0, size, size);
  context.lineCap = 'round';

  for (let i = 0; i < flecks; i += 1) {
    const x = seededNoise(i, 13) * size;
    const y = seededNoise(i, 29) * size;
    const width = 0.7 + seededNoise(i, 47) * 2.2;
    const height = 0.5 + seededNoise(i, 61) * 1.8;
    context.globalAlpha = 0.18 + seededNoise(i, 83) * 0.22;
    context.fillStyle = fleckColors[i % fleckColors.length];
    context.fillRect(x, y, width, height);
  }

  for (let i = 0; i < strokes; i += 1) {
    const x = seededNoise(i, 101) * size;
    const y = seededNoise(i, 127) * size;
    const length = 3 + seededNoise(i, 151) * 8;
    const angle = -0.65 + seededNoise(i, 181) * 1.3;
    context.globalAlpha = 0.18 + seededNoise(i, 211) * 0.28;
    context.strokeStyle = lineColors[i % lineColors.length];
    context.lineWidth = 0.7 + seededNoise(i, 239) * 1.15;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    context.stroke();
  }

  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;
  return texture;
}

function createGrassTexture() {
  return createSurfaceTexture({
    baseColor: '#62b957',
    fleckColors: ['#4f9e45', '#72c866', '#3f843a', '#7ed172'],
    lineColors: ['#376f32', '#4a9141', '#84d178'],
    repeatX: 7,
    repeatY: 7,
    flecks: 380,
    strokes: 170,
  });
}

function createDirtTexture({ repeatX, repeatY }) {
  return createSurfaceTexture({
    baseColor: '#9b7a52',
    fleckColors: ['#80613f', '#b28d61', '#755738', '#c09a69'],
    lineColors: ['#7d5d3b', '#b59163', '#6f5134'],
    repeatX,
    repeatY,
    flecks: 330,
    strokes: 90,
  });
}

function seededNoise(index, salt) {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function createSoftLowPolyMaterial(palette) {
  const material = new THREE.MeshStandardMaterial({
    color: palette[0],
    roughness: 0.92,
    metalness: 0,
    flatShading: true,
  });
  material.userData.palette = palette;
  return material;
}

function createHouse(houseId, x, z, rotation, wallMaterial, roofMaterial, scale = 1, interiorCenter) {
  const house = new THREE.Group();
  house.name = 'Low Poly House';
  house.position.set(x, 0, z);
  house.rotation.y = rotation;
  house.scale.setScalar(scale);
  house.userData.houseId = houseId;
  house.userData.wallMaterial = wallMaterial;
  house.userData.roofMaterial = roofMaterial;
  house.userData.interiorCenter = interiorCenter.clone();
  house.userData.collision = {
    x,
    z,
    rotation,
    halfX: 3.05 * scale,
    halfZ: 2.75 * scale,
  };

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.6, 4.8), wallMaterial);
  body.position.y = 1.8;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  const roof = new THREE.Mesh(createGableRoofGeometry(6.4, 2.1, 5.8), roofMaterial);
  roof.position.y = 3.55;
  roof.castShadow = true;
  roof.receiveShadow = true;
  house.add(roof);

  const wallPalette = wallMaterial.userData.palette ?? ['#d8c596', '#c4aa74', '#f0dfaf'];
  const doorMaterial = new THREE.MeshStandardMaterial({
    color: 0x5c321c,
    roughness: 0.85,
    flatShading: true,
  });
  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x9bd7ff,
    roughness: 0.45,
    flatShading: true,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0xf7f0c8,
    roughness: 0.8,
    flatShading: true,
  });
  const sidingMaterial = new THREE.MeshStandardMaterial({
    color: wallPalette[1],
    roughness: 0.9,
    flatShading: true,
  });
  const cornerMaterial = new THREE.MeshStandardMaterial({
    color: wallPalette[2],
    roughness: 0.88,
    flatShading: true,
  });
  const foundationMaterial = new THREE.MeshStandardMaterial({
    color: 0x827b65,
    roughness: 0.92,
    flatShading: true,
  });

  addHouseTrim(house, sidingMaterial, cornerMaterial, foundationMaterial);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.85, 0.12), doorMaterial);
  door.position.set(0, 0.92, 2.46);
  door.castShadow = true;
  house.add(door);

  for (const side of [-1, 1]) {
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 0.1), trimMaterial);
    windowFrame.position.set(side * 1.7, 2.25, 2.47);
    house.add(windowFrame);

    const windowPane = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 0.12), windowMaterial);
    windowPane.position.set(side * 1.7, 2.25, 2.54);
    house.add(windowPane);
  }

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.3, 0.65), doorMaterial);
  chimney.position.set(1.9, 4.45, -1.25);
  chimney.castShadow = true;
  chimney.receiveShadow = true;
  house.add(chimney);

  const doorLocal = new THREE.Vector3(0, 0, 3.35 * scale);
  const doorNormal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
  const doorWorld = doorLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation).add(new THREE.Vector3(x, 0, z));
  house.userData.door = {
    x: doorWorld.x,
    z: doorWorld.z,
    normalX: doorNormal.x,
    normalZ: doorNormal.z,
  };
  house.userData.interiorSpawn = {
    x: interiorCenter.x,
    z: interiorCenter.z - 2.6,
  };
  house.userData.exitSpawn = {
    x: doorWorld.x + doorNormal.x * 1.15,
    z: doorWorld.z + doorNormal.z * 1.15,
  };

  return house;
}

function addHouseTrim(house, sidingMaterial, cornerMaterial, foundationMaterial) {
  const frontBackStrip = new THREE.BoxGeometry(5.55, 0.08, 0.06);
  const sideStrip = new THREE.BoxGeometry(0.06, 0.08, 4.75);
  const cornerPost = new THREE.BoxGeometry(0.16, 3.58, 0.16);
  const foundationFrontBack = new THREE.BoxGeometry(5.72, 0.22, 0.14);
  const foundationSide = new THREE.BoxGeometry(0.14, 0.22, 4.82);

  for (const y of [0.78, 1.48, 2.18, 2.88]) {
    for (const z of [2.43, -2.43]) {
      const strip = new THREE.Mesh(frontBackStrip, sidingMaterial);
      strip.position.set(0, y, z);
      strip.castShadow = true;
      strip.receiveShadow = true;
      house.add(strip);
    }

    for (const x of [2.73, -2.73]) {
      const strip = new THREE.Mesh(sideStrip, sidingMaterial);
      strip.position.set(x, y, 0);
      strip.castShadow = true;
      strip.receiveShadow = true;
      house.add(strip);
    }
  }

  for (const x of [-2.76, 2.76]) {
    for (const z of [-2.46, 2.46]) {
      const post = new THREE.Mesh(cornerPost, cornerMaterial);
      post.position.set(x, 1.79, z);
      post.castShadow = true;
      post.receiveShadow = true;
      house.add(post);
    }
  }

  for (const z of [2.48, -2.48]) {
    const foundation = new THREE.Mesh(foundationFrontBack, foundationMaterial);
    foundation.position.set(0, 0.12, z);
    foundation.castShadow = true;
    foundation.receiveShadow = true;
    house.add(foundation);
  }

  for (const x of [2.8, -2.8]) {
    const foundation = new THREE.Mesh(foundationSide, foundationMaterial);
    foundation.position.set(x, 0.12, 0);
    foundation.castShadow = true;
    foundation.receiveShadow = true;
    house.add(foundation);
  }
}

function registerHouseInteraction(house, placeId = 'neighborhood') {
  const collision = house.userData.collision;
  worldColliders.push({
    mode: 'outside',
    type: 'house',
    placeId,
    houseId: house.userData.houseId,
    x: collision.x,
    z: collision.z,
    rotation: collision.rotation,
    halfX: collision.halfX,
    halfZ: collision.halfZ,
  });

  doorZones.push({
    mode: 'outside',
    action: 'enter',
    placeId,
    houseId: house.userData.houseId,
    x: house.userData.door.x,
    z: house.userData.door.z,
    radius: 2.25,
    target: house.userData.interiorSpawn,
  });

  doorZones.push({
    mode: 'inside',
    action: 'exit',
    houseId: house.userData.houseId,
    x: house.userData.interiorSpawn.x,
    z: house.userData.interiorSpawn.z,
    radius: 2.15,
    target: house.userData.exitSpawn,
  });
}

function createCityMap(cityGroup, interiorsGroup) {
  const plazaMaterial = new THREE.MeshStandardMaterial({
    map: createSurfaceTexture({
      baseColor: '#6b9f63',
      fleckColors: ['#5c8f54', '#77b26e', '#4f7b49'],
      repeatX: 37,
      repeatY: 31,
      flecks: 260,
      strokes: 90,
    }),
    roughness: 0.92,
    flatShading: true,
  });

  const buildings = [
    createCityBuilding({
      id: 'city-shop-gear',
      name: 'Gear Shop',
      x: -31,
      z: -101,
      rotation: 0,
      width: 12,
      depth: 8,
      height: 7,
      color: 0xcf7b43,
      roofColor: 0x81411f,
      sign: 'GEAR SHOP',
      isShop: true,
      interiorCenter: new THREE.Vector3(-58, 0, -148),
    }),
    createCityBuilding({
      id: 'city-shop-market',
      name: 'Market Shop',
      x: 31,
      z: -101,
      rotation: 0,
      width: 12,
      depth: 8,
      height: 6.4,
      color: 0x79a85d,
      roofColor: 0x335c2e,
      sign: 'MARKET',
      isShop: true,
      interiorCenter: new THREE.Vector3(-36, 0, -148),
    }),
    createCityBuilding({
      id: 'city-office',
      name: 'Office Building',
      x: -30,
      z: -139,
      rotation: Math.PI,
      width: 13,
      depth: 9,
      height: 12,
      color: 0x6888b8,
      roofColor: 0x2f4e7c,
      sign: 'OFFICE',
      interiorCenter: new THREE.Vector3(-14, 0, -148),
    }),
    createCityBuilding({
      id: 'city-tower',
      name: 'Tower Building',
      x: 30,
      z: -140,
      rotation: Math.PI,
      width: 11,
      depth: 9,
      height: 15,
      color: 0xd0b24f,
      roofColor: 0x7c6725,
      sign: 'TOWER',
      interiorCenter: new THREE.Vector3(8, 0, -148),
    }),
  ];

  for (const building of buildings) {
    cityGroup.add(building);
    registerCityBuildingInteraction(building, 'city');
    const interior = createCityInteriorRoom(
      building.userData.houseId,
      building.userData.interiorCenter,
      building.userData.wallMaterial,
      building.userData.isShop,
      building.userData.displayName,
    );
    interior.visible = false;
    interiorRooms.set(building.userData.houseId, interior);
    interiorsGroup.add(interior);
  }

  for (const tree of [
    [-49, -90, 0.2],
    [49, -90, -0.2],
    [-50, -151, 0.6],
    [50, -151, -0.5],
  ]) {
    const model = createLowPolyTree(...tree, true);
    cityGroup.add(model);
    const base = model.quaternion.clone();
    cityTrees.plant(tree[0], tree[1], .46, 3.45, 1.7, () => model,
      () => (axis, angle) => model.quaternion.setFromAxisAngle(axis, angle).multiply(base));
  }

  cityProps = createObjexxProps(cityGroup, worldColliders, (id, volume) => effects.play(id, volume));
  cityDistricts = createObjexxDistricts(cityGroup, buildings, plazaMaterial, cityTrees, cityProps);
  rail = createObjexxRail(cityGroup);
  for (const collider of [...cityDistricts.colliders, ...rail.colliders]) {
    worldColliders.push({ mode: 'outside', placeId: 'city', type: 'building', ...collider });
  }

  cityProps.finish();
  createCityVehicle(cityGroup);
}

function createCityVehicle(cityGroup) {
  cityVehicle.root.name = cityVehicle.name;
  cityVehicle.root.position.copy(parkedVans.city.position);
  cityVehicle.root.rotation.y = parkedVans.city.heading;
  cityVehicle.heading = cityVehicle.root.rotation.y;

  cityVehicle.visualRoot.name = 'Supervan Body Suspension';
  cityVehicle.root.add(cityVehicle.visualRoot);
  cityVehicle.visualRoot.add(cityVehicle.cabin);

  cityVehicle.driverSeat.name = 'Supervan Driver Seat';
  cityVehicle.driverSeat.position.set(0.68, 0.42, 1.52);
  cityVehicle.cabin.add(cityVehicle.driverSeat);

  const cabinLight = new THREE.PointLight(0xfff1da, 18, 6, 2);
  cabinLight.name = 'Supervan Cabin Light';
  cabinLight.position.set(0.55, 2.7, 1.25);
  cabinLight.castShadow = false;
  cityVehicle.cabin.add(cabinLight);
  cityGroup.add(cityVehicle.root);
  updateCityVehicleDebug();

  loadCityVehicleModel().catch((error) => {
    cityVehicle.loadError = error.message || String(error);
    debugState.vanLoadError = cityVehicle.loadError;
    console.error('Failed to load the local FreeSmart Supervan model:', error);
  });
}

async function loadCityVehicleModel() {
  const mtlLoader = new MTLLoader();
  mtlLoader.setPath(supervanAssetPath);
  mtlLoader.setResourcePath(supervanAssetPath);
  const materials = await mtlLoader.loadAsync('supervan-test.mtl');
  materials.preload();

  for (const material of Object.values(materials.materials || {})) {
    if (material.name === 'Window') {
      material.transparent = true;
      material.opacity = 0.2;
      material.depthWrite = false;
    }
  }

  const objLoader = new OBJLoader();
  objLoader.setPath(supervanAssetPath);
  objLoader.setMaterials(materials);
  const model = await objLoader.loadAsync('supervan-test.obj');
  const box = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  box.getCenter(center);

  model.name = 'FreeSmart Supervan Model';
  model.position.set(-center.x, -box.min.y, -center.z);
  model.traverse((object) => {
    if (!object.isMesh) return;
    const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
    const isWindow = objectMaterials.some((material) => material?.name === 'Window');
    object.castShadow = !isWindow;
    object.receiveShadow = true;
  });

  cityVehicle.cabin.add(model);
  rigCityVehicleWheels(model);
  cityVehicle.model = model;
  cityVehicle.paint = createVanPaint(model, cityVehicle);
  cityVehicle.driverRig = createDriverRig(cityVehicle);
  cityVehicle.loaded = true;
  cityVehicle.loadError = '';
  updateCityVehicleDebug();
}

function rigCityVehicleWheels(model) {
  const wheelSpecs = [
    {
      name: 'Front Left',
      front: true,
      meshes: ['Circle_Material.002', 'Plane.010_Tire', 'Circle.001_Material.001'],
    },
    {
      name: 'Rear Left',
      front: false,
      meshes: ['Circle.002_Material.002', 'Plane.011_Tire', 'Circle.003_Material.001'],
    },
    {
      name: 'Rear Right',
      front: false,
      meshes: ['Circle.004_Material.002', 'Plane.012_Tire', 'Circle.005_Material.001'],
    },
    {
      name: 'Front Right',
      front: true,
      meshes: ['Circle.006_Material.002', 'Plane.013_Tire', 'Circle.007_Material.001'],
    },
  ];

  cityVehicle.root.updateMatrixWorld(true);
  const assemblies = wheelSpecs.map((spec) => {
    const meshes = spec.meshes.map((name) => model.getObjectByName(name)).filter(Boolean);
    if (meshes.length !== spec.meshes.length) {
      throw new Error(`Could not find every mesh for the Supervan ${spec.name} wheel.`);
    }

    const bounds = new THREE.Box3();
    for (const mesh of meshes) bounds.expandByObject(mesh);
    const center = bounds.getCenter(new THREE.Vector3());
    cityVehicle.root.worldToLocal(center);
    return { ...spec, meshes, center };
  });

  cityVehicle.wheelRigs = assemblies.map(({ name, front, meshes, center }) => {
    const steeringPivot = new THREE.Group();
    const rollPivot = new THREE.Group();
    steeringPivot.name = `Supervan ${name} Steering`;
    rollPivot.name = `Supervan ${name} Roll`;
    steeringPivot.position.copy(center);
    steeringPivot.add(rollPivot);
    cityVehicle.root.add(steeringPivot);
    cityVehicle.root.updateMatrixWorld(true);

    for (const mesh of meshes) rollPivot.attach(mesh);
    return { front, centerX: center.x, steeringPivot, rollPivot, meshCount: meshes.length };
  });
}

function createCityBuilding({
  id,
  name,
  x,
  z,
  rotation,
  width,
  depth,
  height,
  color,
  roofColor,
  sign,
  interiorCenter,
  isShop = false,
}) {
  const building = new THREE.Group();
  const wallMaterial = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    flatShading: true,
  });
  const roofMaterial = new THREE.MeshStandardMaterial({
    color: roofColor,
    roughness: 0.9,
    flatShading: true,
  });
  const doorMaterial = new THREE.MeshStandardMaterial({
    color: 0x3b2416,
    roughness: 0.85,
    flatShading: true,
  });
  const signMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff4c2,
    roughness: 0.72,
    flatShading: true,
  });

  building.name = name;
  building.position.set(x, 0, z);
  building.rotation.y = rotation;
  building.userData.houseId = id;
  building.userData.displayName = name;
  building.userData.wallMaterial = wallMaterial;
  building.userData.interiorCenter = interiorCenter.clone();
  building.userData.isShop = isShop;
  building.userData.collision = {
    height,
    x,
    z,
    rotation,
    halfX: width / 2,
    halfZ: depth / 2,
  };

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMaterial);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  building.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.55, depth + 0.6), roofMaterial);
  roof.position.y = height + 0.28;
  roof.castShadow = true;
  roof.receiveShadow = true;
  building.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.5, 0.18), doorMaterial);
  door.position.set(0, 1.25, depth / 2 + 0.09);
  door.castShadow = true;
  building.add(door);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(Math.min(width - 1.5, 7), 1.1, 0.2), signMaterial);
  signBoard.position.set(0, Math.min(height - 1.2, 4.8), depth / 2 + 0.16);
  building.add(signBoard);
  signBoard.userData.signText = sign;

  const doorLocal = new THREE.Vector3(0, 0, depth / 2 + 1.15);
  const doorNormal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
  const doorWorld = doorLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation).add(new THREE.Vector3(x, 0, z));
  building.userData.door = {
    x: doorWorld.x,
    z: doorWorld.z,
    normalX: doorNormal.x,
    normalZ: doorNormal.z,
  };
  building.userData.interiorSpawn = {
    x: interiorCenter.x,
    z: interiorCenter.z - 2.8,
  };
  building.userData.exitSpawn = {
    x: doorWorld.x + doorNormal.x * 1.35,
    z: doorWorld.z + doorNormal.z * 1.35,
  };

  return building;
}

function registerCityBuildingInteraction(building, placeId = 'city') {
  const collision = building.userData.collision;
  worldColliders.push({
    mode: 'outside',
    type: 'building',
    placeId,
    houseId: building.userData.houseId,
    height: collision.height,
    x: collision.x,
    z: collision.z,
    rotation: collision.rotation,
    halfX: collision.halfX,
    halfZ: collision.halfZ,
  });

  doorZones.push({
    mode: 'outside',
    action: 'enter',
    placeId,
    houseId: building.userData.houseId,
    x: building.userData.door.x,
    z: building.userData.door.z,
    radius: 2.6,
    target: building.userData.interiorSpawn,
    enterLabel: building.userData.isShop ? 'Enter Shop' : 'Enter Building',
  });

  doorZones.push({
    mode: 'inside',
    action: 'exit',
    houseId: building.userData.houseId,
    x: building.userData.interiorSpawn.x,
    z: building.userData.interiorSpawn.z,
    radius: 2.15,
    target: building.userData.exitSpawn,
    exitLabel: building.userData.isShop ? 'Exit Shop' : 'Exit Building',
  });
}

function createCityInteriorRoom(houseId, center, wallMaterial, isShop = false, displayName = 'Building') {
  const room = new THREE.Group();
  room.name = `Interior ${displayName}`;
  room.position.copy(center);

  if (isShop) {
    shopInteriorIds.add(houseId);
  }

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: isShop ? 0xc7b58a : 0x8f9097,
    roughness: 0.88,
    flatShading: true,
  });
  const ceilingMaterial = new THREE.MeshStandardMaterial({
    color: isShop ? 0x5e4a38 : 0x4d5260,
    roughness: 0.9,
    flatShading: true,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x3f342a,
    roughness: 0.84,
    flatShading: true,
  });
  const doorMaterial = new THREE.MeshStandardMaterial({
    color: isShop ? 0x7a4325 : 0x343033,
    roughness: 0.82,
    flatShading: true,
  });
  const counterMaterial = new THREE.MeshStandardMaterial({
    color: 0x5d351f,
    roughness: 0.83,
    flatShading: true,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.34, 10.2), ceilingMaterial);
  ceiling.position.set(0, 3.97, 0);
  ceiling.castShadow = true;
  ceiling.receiveShadow = true;
  room.add(ceiling);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(12, 3.8, 0.3), wallMaterial);
  backWall.position.set(0, 1.9, 5);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 10), wallMaterial);
  leftWall.position.set(-6, 1.9, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 10), wallMaterial);
  rightWall.position.set(6, 1.9, 0);
  const frontWallA = new THREE.Mesh(new THREE.BoxGeometry(4.7, 3.8, 0.3), wallMaterial);
  frontWallA.position.set(-3.65, 1.9, -5);
  const frontWallB = new THREE.Mesh(new THREE.BoxGeometry(4.7, 3.8, 0.3), wallMaterial);
  frontWallB.position.set(3.65, 1.9, -5);
  const frontWallTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 0.3), wallMaterial);
  frontWallTop.position.set(0, 3.27, -5);

  for (const wall of [backWall, leftWall, rightWall, frontWallA, frontWallB, frontWallTop]) {
    wall.castShadow = true;
    wall.receiveShadow = true;
    room.add(wall);
  }

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.42, 2.78, 0.16), doorMaterial);
  doorPanel.position.set(0, 1.39, -4.82);
  doorPanel.castShadow = true;
  doorPanel.receiveShadow = true;
  room.add(doorPanel);

  const light = new THREE.PointLight(isShop ? 0xffedb5 : 0xd8e8ff, 2.35, 11);
  light.position.set(0, 2.8, 0.4);
  room.add(light);

  addInteriorDoorFrame(room, trimMaterial);

  if (isShop) {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.2, 1.2), counterMaterial);
    counter.position.set(0, 0.6, 2.4);
    counter.castShadow = true;
    counter.receiveShadow = true;
    room.add(counter);

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.25, 0.65), counterMaterial);
    shelf.position.set(0, 2.2, 4.35);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    room.add(shelf);

    const swordDisplay = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.0, 0.22), new THREE.MeshStandardMaterial({
      color: 0xe6e6e6,
      metalness: 0.35,
      roughness: 0.52,
      flatShading: true,
    }));
    swordDisplay.position.set(-1.6, 1.8, 4.1);
    swordDisplay.rotation.z = -0.45;
    swordDisplay.castShadow = true;
    room.add(swordDisplay);

    shopZones.push({
      mode: 'inside',
      houseId,
      x: center.x,
      z: center.z + 2.1,
      radius: 3.1,
    });
  } else {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 1.5), counterMaterial);
    desk.position.set(-1.7, 1.05, 1.8);
    desk.castShadow = true;
    room.add(desk);
  }

  worldColliders.push({
    mode: 'inside',
    type: 'bounds',
    houseId,
    minX: center.x - 5.5,
    maxX: center.x + 5.5,
    minZ: center.z - 4.5,
    maxZ: center.z + 4.5,
  });

  return room;
}

function createInteriorRoom(houseId, center, wallMaterial, roofMaterial) {
  const room = new THREE.Group();
  room.name = `Interior ${houseId}`;
  room.position.copy(center);

  const floorMaterial = new THREE.MeshStandardMaterial({
    map: createSurfaceTexture({
      baseColor: '#a87b4d',
      fleckColors: ['#8d623d', '#b48655', '#c09661', '#765638'],
      lineColors: ['#7a5435', '#bf915e'],
      repeatX: 3,
      repeatY: 3,
      flecks: 220,
      strokes: 110,
    }),
    roughness: 0.9,
    flatShading: true,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x5d351f,
    roughness: 0.85,
    flatShading: true,
  });
  const doorMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a2a19,
    roughness: 0.85,
    flatShading: true,
  });
  const roofColor = roofMaterial.color?.clone() ?? new THREE.Color(0x2d5f9d);
  const interiorRoofMaterial = new THREE.MeshStandardMaterial({
    color: roofColor,
    emissive: roofColor.clone().multiplyScalar(0.16),
    roughness: 0.9,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 9), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  room.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 0.3), wallMaterial);
  backWall.position.set(0, 1.6, 4.5);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 9), wallMaterial);
  leftWall.position.set(-5, 1.6, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 9), wallMaterial);
  rightWall.position.set(5, 1.6, 0);
  const frontWallA = new THREE.Mesh(new THREE.BoxGeometry(3.85, 3.2, 0.3), wallMaterial);
  frontWallA.position.set(-3.075, 1.6, -4.5);
  const frontWallB = new THREE.Mesh(new THREE.BoxGeometry(3.85, 3.2, 0.3), wallMaterial);
  frontWallB.position.set(3.075, 1.6, -4.5);
  const frontWallTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.58, 0.3), wallMaterial);
  frontWallTop.position.set(0, 2.91, -4.5);

  for (const wall of [backWall, leftWall, rightWall, frontWallA, frontWallB, frontWallTop]) {
    wall.castShadow = true;
    wall.receiveShadow = true;
    room.add(wall);
  }

  const roof = new THREE.Mesh(createGableRoofGeometry(10.8, 1.85, 9.8), interiorRoofMaterial);
  roof.position.y = 3.12;
  roof.castShadow = true;
  roof.receiveShadow = true;
  room.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.18), doorMaterial);
  door.position.set(0, 1.2, -4.36);
  door.castShadow = true;
  room.add(door);

  addInteriorDoorFrame(room, trimMaterial);

  const roomLight = new THREE.PointLight(0xffedc9, 2.3, 9);
  roomLight.position.set(0, 2.45, 0.4);
  room.add(roomLight);

  const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 1.2), trimMaterial);
  table.position.set(-2.4, 1.05, 1.3);
  table.castShadow = true;
  table.receiveShadow = true;
  room.add(table);

  for (const [x, z] of [
    [-3.1, 0.8],
    [-1.7, 0.8],
    [-3.1, 1.8],
    [-1.7, 1.8],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1, 0.18), trimMaterial);
    leg.position.set(x, 0.5, z);
    leg.castShadow = true;
    room.add(leg);
  }

  worldColliders.push({
    mode: 'inside',
    type: 'bounds',
    houseId,
    minX: center.x - 4.5,
    maxX: center.x + 4.5,
    minZ: center.z - 4,
    maxZ: center.z + 4,
  });

  return room;
}

function placeBlueberryNpc(room) {
  blueberryNpc.root.name = 'Blueberry NPC';
  blueberryNpc.root.position.set(2.2, 0.02, 1.65);
  blueberryNpc.root.rotation.y = Math.PI;
  blueberryNpc.root.visible = false;
  room.add(blueberryNpc.root);

  loadBlueberryNpc().catch((error) => {
    debugState.blueberryLoaded = false;
    console.error('Failed to load Blueberry NPC:', error);
  });
}

async function loadBlueberryNpc() {
  const model = await loadObjCharacter(blueberryNpc);

  normalizeModel(model, blueberryNpc);
  prepareCharacterMaterials(model);
  disposeObject(blueberryNpc.model);
  blueberryNpc.model = model;
  blueberryNpc.root.add(model);
  blueberryNpc.loaded = true;
  debugState.blueberryLoaded = true;
}

function addInteriorDoorFrame(room, trimMaterial) {
  const framePieces = [
    {
      geometry: new THREE.BoxGeometry(0.25, 2.64, 0.2),
      position: new THREE.Vector3(-0.96, 1.32, -4.22),
    },
    {
      geometry: new THREE.BoxGeometry(0.25, 2.64, 0.2),
      position: new THREE.Vector3(0.96, 1.32, -4.22),
    },
    {
      geometry: new THREE.BoxGeometry(2.16, 0.26, 0.2),
      position: new THREE.Vector3(0, 2.54, -4.22),
    },
    {
      geometry: new THREE.BoxGeometry(1.92, 0.16, 0.28),
      position: new THREE.Vector3(0, 0.08, -4.16),
    },
  ];

  for (const { geometry, position } of framePieces) {
    const frame = new THREE.Mesh(geometry, trimMaterial);
    frame.position.copy(position);
    frame.castShadow = true;
    frame.receiveShadow = true;
    room.add(frame);
  }
}

function createGableRoofGeometry(width, height, depth) {
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const vertices = new Float32Array([
    -halfWidth, 0, halfDepth,
    halfWidth, 0, halfDepth,
    0, height, halfDepth,
    -halfWidth, 0, -halfDepth,
    halfWidth, 0, -halfDepth,
    0, height, -halfDepth,
  ]);
  const indices = [
    0, 1, 2,
    4, 3, 5,
    3, 0, 2,
    3, 2, 5,
    1, 4, 5,
    1, 5, 2,
    3, 4, 1,
    3, 1, 0,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createGrassPatch(x, z, rotation = 0) {
  const patch = new THREE.Group();
  patch.name = 'Grass Patch';
  patch.position.set(x, 0, z);
  patch.rotation.y = rotation;

  const bladeMaterial = new THREE.MeshStandardMaterial({
    color: 0x2f7b2b,
    roughness: 1,
    flatShading: true,
  });

  for (let i = 0; i < 7; i += 1) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.85, 3), bladeMaterial);
    const angle = i * 0.9;
    blade.position.set(Math.cos(angle) * 0.42, 0.42, Math.sin(angle) * 0.28);
    blade.rotation.set(0.35 + (i % 2) * 0.16, angle, 0.25);
    blade.castShadow = true;
    patch.add(blade);
  }

  return patch;
}

function createLowPolyTree(x, z, rotation = 0, layered = false) {
  const tree = new THREE.Group();
  tree.name = 'Low Poly Tree';
  tree.position.set(x, 0, z);
  tree.rotation.y = rotation;

  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x6a4125,
    roughness: 0.95,
    flatShading: true,
  });
  const leafMaterial = createSoftLowPolyMaterial(['#26722e', '#398c37', '#1f5f28', '#4d9d45']);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 2.5, layered ? 12 : 5), trunkMaterial);
  trunk.position.y = 1.25;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const tiers = layered ? [[1.7, 2.22, 2.93], [1.43, 2.16, 3.62], [1.03, 1.92, 4.31]] : [[1.7, 3.1, 3.45]];
  for (const [radius, height, y] of tiers) {
    const leaves = new THREE.Mesh(new THREE.ConeGeometry(radius, height, layered ? 14 : 6), leafMaterial);
    leaves.position.y = y;
    leaves.castShadow = true;
    leaves.receiveShadow = true;
    tree.add(leaves);
  }

  return tree;
}

async function loadPlayerModel(characterId = player.characterId) {
  const character = characters[characterId] || characters.pen;
  const loadToken = ++player.loadToken;

  player.loaded = false;
  debugState.modelLoaded = false;
  setCharacterStatus(`Loading ${character.name}...`);

  const model = character.type === 'dae' ? await loadColladaCharacter(character) : await loadObjCharacter(character);

  if (loadToken !== player.loadToken) {
    disposeObject(model);
    return;
  }

  normalizeModel(model, character);
  prepareCharacterMaterials(model);

  const rig = buildAnimatedRig(model, character);

  player.root.add(gearState.root);
  standUp(player, true);
  resetSwimPose(player);
  if (cityVehicle.occupied) cityVehicle.driverRig?.leave();
  disposeObject(player.pivot);
  disposeObject(player.model);
  player.pivot.clear();
  player.model = model;
  player.parts = rig.userData.parts;
  player.pivot.add(rig);
  if (cityVehicle.occupied) cityVehicle.driverRig.seat(player);
  player.loaded = true;
  debugState.modelLoaded = true;
  debugState.character = character.name;
  debugState.characterId = character.id;
  applyEquippedGearTransform();
  setCharacterStatus(`Selected: ${character.name}`);
}

async function loadObjCharacter(character) {
  const assetPath = character.assetPath;
  const mtlLoader = new MTLLoader();
  mtlLoader.setPath(assetPath);
  mtlLoader.setResourcePath(assetPath);

  const materials = await mtlLoader.loadAsync(character.mtl);
  materials.preload();

  Object.values(materials.materials).forEach((material) => {
    material.flatShading = true;
    material.shininess = 8;
    material.specular = new THREE.Color(0x111111);

    if (material.map) {
      material.map.colorSpace = THREE.SRGBColorSpace;
      material.map.magFilter = THREE.NearestFilter;
      material.map.minFilter = THREE.NearestFilter;
      material.map.generateMipmaps = false;
      material.map.anisotropy = 1;
      material.map.needsUpdate = true;
    }

    material.needsUpdate = true;
  });

  const objLoader = new OBJLoader();
  objLoader.setPath(assetPath);
  objLoader.setMaterials(materials);

  return objLoader.loadAsync(character.model);
}

async function loadColladaCharacter(character) {
  const loader = new ColladaLoader();
  loader.setPath(character.assetPath);
  const collada = await loader.loadAsync(character.model);
  return collada.scene;
}

function prepareCharacterMaterials(model) {
  model.traverse((child) => {
    if (!child.isMesh) return;

    child.castShadow = true;
    child.receiveShadow = true;
    child.frustumCulled = false;

    for (const material of toMaterialList(child.material)) {
      material.flatShading = true;
      material.shininess = Math.min(material.shininess ?? 8, 12);
      material.specular = material.specular || new THREE.Color(0x111111);

      if (material.map) {
        material.map.colorSpace = THREE.SRGBColorSpace;
        material.map.magFilter = THREE.NearestFilter;
        material.map.minFilter = THREE.NearestFilter;
        material.map.generateMipmaps = false;
        material.map.anisotropy = 1;
        material.map.needsUpdate = true;
      }

      material.needsUpdate = true;
    }
  });
}

function normalizeModel(model, character = characters.pen) {
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const targetHeight = character.targetHeight || 3.2;
  const scale = targetHeight / Math.max(size.y, 0.0001);
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
}

function buildAnimatedRig(source, character = characters.pen) {
  source.updateMatrixWorld(true);

  const rig = new THREE.Group();
  const pivots = getCharacterPivots(character);
  const parts = {
    body: new THREE.Group(),
    leftArm: new THREE.Group(),
    rightArm: new THREE.Group(),
    leftLeg: new THREE.Group(),
    rightLeg: new THREE.Group(),
  };

  for (const [name, group] of Object.entries(parts)) {
    group.name = name;
  }

  parts.leftArm.position.copy(pivots.leftArm);
  parts.rightArm.position.copy(pivots.rightArm);
  parts.leftLeg.position.copy(pivots.leftLeg);
  parts.rightLeg.position.copy(pivots.rightLeg);

  const waveHelper = createWaveHelper(character, pivots);
  if (waveHelper) {
    parts.waveHelper = waveHelper;
  }

  for (const group of Object.values(parts)) {
    group.userData.basePosition = group.position.clone();
  }

  rig.add(parts.body, parts.leftArm, parts.rightArm, parts.leftLeg, parts.rightLeg);
  if (parts.waveHelper) {
    rig.add(parts.waveHelper);
  }

  source.traverse((child) => {
    if (!child.isMesh) return;

    for (const piece of splitMeshIntoPieces(child)) {
      const partName = classifyPiece(piece.box, character, piece.sourceName);

      if (partName === 'body') {
        parts.body.add(piece.mesh);
        continue;
      }

      const pivot = pivots[partName];
      const geometry = piece.mesh.geometry;
      geometry.translate(-pivot.x, -pivot.y, -pivot.z);
      // Pen's left arm and palm are closed meshes with inward-facing
      // triangles. Reverse the draw order on these two local pieces only.
      if (character.id === 'pen' && partName === 'leftArm') {
        const indices = [];
        for (let i = 0; i < geometry.attributes.position.count; i += 3) indices.push(i, i + 2, i + 1);
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
      }
      // Both imported Liy shoes point to her left, at different angles.
      // Align each heel-to-toe axis with +Z around its ankle, keeping the
      // original knee swing, material and foot height.
      if (character.id === 'liy' && (partName === 'leftLeg' || partName === 'rightLeg') &&
          piece.sourceName.startsWith('Cube.')) {
        const center = geometry.boundingBox.getCenter(new THREE.Vector3());
        geometry.rotateY(-Math.atan2(center.x, center.z));
      }
      parts[partName].add(piece.mesh);
    }
  });

  const spread = restArmSpread(character.id);
  parts.leftArm.rotation.z = -spread;
  parts.rightArm.rotation.z = spread;
  parts.rightArm.userData.gearGrip = getPartGripPoint(parts.rightArm, 'rightArm');
  parts.leftArm.userData.gearGrip = getPartGripPoint(parts.leftArm, 'leftArm');
  rig.userData.parts = parts;
  return rig;
}

function getPartGripPoint(part, partName) {
  const box = getPartLocalBox(part);

  if (!box) {
    return null;
  }

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const side = partName === 'rightArm' ? 1 : -1;
  const handX = side > 0 ? box.max.x - size.x * 0.08 : box.min.x + size.x * 0.08;
  return new THREE.Vector3(handX, center.y, center.z);
}

function getPartLocalBox(part) {
  const box = new THREE.Box3();
  let hasMesh = false;

  part.updateMatrixWorld(true);
  part.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;

    child.geometry.computeBoundingBox();
    if (!child.geometry.boundingBox) return;

    child.updateMatrix();
    const childBox = child.geometry.boundingBox.clone().applyMatrix4(child.matrix);
    box.union(childBox);
    hasMesh = true;
  });

  return hasMesh ? box : null;
}

function createWaveHelper(character, pivots) {
  const profile = character.wave;
  if (!profile?.helper) return null;

  const side = profile.arm === 'leftArm' ? -1 : 1;
  const pivot = pivots[profile.arm] || new THREE.Vector3(side * 0.34, 1.2, 0);
  const helper = new THREE.Group();
  const material = new THREE.MeshLambertMaterial({
    color: 0x050505,
    flatShading: true,
  });
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.72, 6), material);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), material.clone());

  helper.name = `${character.id}-wave-helper`;
  helper.position.copy(pivot);
  helper.userData.side = side;
  helper.visible = false;
  arm.name = 'Wave Helper Arm';
  arm.rotation.z = -side * Math.PI * 0.5;
  arm.position.x = side * 0.34;
  arm.castShadow = true;
  hand.name = 'Wave Helper Hand';
  hand.position.x = side * 0.69;
  hand.castShadow = true;
  helper.add(arm, hand);
  return helper;
}

function getCharacterPivots(character) {
  return Object.fromEntries(
    Object.entries(character.pivots || characters.pen.pivots).map(([name, value]) => [
      name,
      new THREE.Vector3(...value),
    ]),
  );
}

function loadSelectedCharacterId() {
  try {
    const saved = localStorage.getItem(characterStorageKey);
    return characters[saved] ? saved : 'pen';
  } catch {
    return 'pen';
  }
}

function setSelectedCharacter(characterId, options = {}) {
  const character = characters[characterId] || characters.pen;
  const shouldSave = options.save !== false;
  const shouldLoad = options.load !== false;

  player.characterId = character.id;
  debugState.character = character.name;
  debugState.characterId = character.id;
  updateCharacterButtons();
  renderOnlineList();
  setCharacterStatus(`Selected: ${character.name}`);
  sendMultiplayerState();

  if (shouldSave) {
    try {
      localStorage.setItem(characterStorageKey, character.id);
    } catch {
      // Character selection still works for this play session.
    }
  }

  if (shouldLoad) {
    loadPlayerModel(character.id).catch((error) => {
      console.error(`Failed to load ${character.name}:`, error);

      if (character.id !== 'pen') {
        setCharacterStatus(`${character.name} failed to load. Switched back to Pen.`);
        setSelectedCharacter('pen');
      } else {
        setCharacterStatus('Could not load Pen.');
      }
    });
  }
}

function updateCharacterButtons() {
  const character = characters[player.characterId] || characters.pen;

  for (const button of characterButtons) {
    const active = button.dataset.characterId === player.characterId;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }

  if (featurePreviewImage) {
    featurePreviewImage.src = character.previewSrc;
    featurePreviewImage.alt = character.previewAlt;
    featurePreviewImage.dataset.previewCharacter = character.id;
  }
}

function setCharacterStatus(message) {
  if (characterStatus) {
    characterStatus.textContent = message;
  }
}

function toMaterialList(material) {
  return Array.isArray(material) ? material.filter(Boolean) : [material].filter(Boolean);
}

function disposeObject(object) {
  if (!object) return;

  object.traverse?.((child) => {
    if (!child.isMesh) return;
    child.geometry?.dispose?.();

    for (const material of toMaterialList(child.material)) {
      material.map?.dispose?.();
      material.dispose?.();
    }
  });
}

function splitMeshIntoPieces(mesh) {
  const geometry = mesh.geometry;
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  const index = geometry.index;
  const faceCount = (index ? index.count : position.count) / 3;
  const keyToFaces = new Map();

  for (let face = 0; face < faceCount; face += 1) {
    for (let corner = 0; corner < 3; corner += 1) {
      const vertexIndex = getFaceVertexIndex(index, face, corner);
      const key = getPositionKey(position, vertexIndex);

      if (!keyToFaces.has(key)) {
        keyToFaces.set(key, []);
      }

      keyToFaces.get(key).push(face);
    }
  }

  const neighbors = Array.from({ length: faceCount }, () => new Set());

  for (const faces of keyToFaces.values()) {
    for (let i = 0; i < faces.length; i += 1) {
      for (let j = i + 1; j < faces.length; j += 1) {
        neighbors[faces[i]].add(faces[j]);
        neighbors[faces[j]].add(faces[i]);
      }
    }
  }

  const seen = new Array(faceCount).fill(false);
  const components = [];

  for (let face = 0; face < faceCount; face += 1) {
    if (seen[face]) continue;

    const stack = [face];
    const component = [];
    seen[face] = true;

    while (stack.length) {
      const current = stack.pop();
      component.push(current);

      for (const neighbor of neighbors[current]) {
        if (seen[neighbor]) continue;
        seen[neighbor] = true;
        stack.push(neighbor);
      }
    }

    components.push(component);
  }

  return components.map((faces) => createPieceMesh(mesh, faces, position, normal, uv, index));
}

function createPieceMesh(sourceMesh, faces, position, normal, uv, index) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const vertex = new THREE.Vector3();
  const normalVector = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(sourceMesh.matrixWorld);

  for (const face of faces) {
    for (let corner = 0; corner < 3; corner += 1) {
      const vertexIndex = getFaceVertexIndex(index, face, corner);

      vertex.fromBufferAttribute(position, vertexIndex).applyMatrix4(sourceMesh.matrixWorld);
      positions.push(vertex.x, vertex.y, vertex.z);

      if (normal) {
        normalVector.fromBufferAttribute(normal, vertexIndex).applyMatrix3(normalMatrix).normalize();
        normals.push(normalVector.x, normalVector.y, normalVector.z);
      }

      if (uv) {
        uvs.push(uv.getX(vertexIndex), uv.getY(vertexIndex));
      }
    }
  }

  const pieceGeometry = new THREE.BufferGeometry();
  pieceGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

  if (normals.length) {
    pieceGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  } else {
    pieceGeometry.computeVertexNormals();
  }

  if (uvs.length) {
    pieceGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  }

  pieceGeometry.computeBoundingBox();
  pieceGeometry.computeBoundingSphere();

  const sourceMaterial = Array.isArray(sourceMesh.material) ? sourceMesh.material[0] : sourceMesh.material;
  const pieceMesh = new THREE.Mesh(pieceGeometry, sourceMaterial);
  pieceMesh.name = sourceMesh.name || 'Character Piece';
  pieceMesh.castShadow = true;
  pieceMesh.receiveShadow = true;
  pieceMesh.frustumCulled = false;

  return {
    mesh: pieceMesh,
    box: pieceGeometry.boundingBox.clone(),
    sourceName: sourceMesh.name || '',
  };
}

function getFaceVertexIndex(index, face, corner) {
  const positionIndex = face * 3 + corner;
  return index ? index.getX(positionIndex) : positionIndex;
}

function getPositionKey(position, vertexIndex) {
  const x = position.getX(vertexIndex).toFixed(5);
  const y = position.getY(vertexIndex).toFixed(5);
  const z = position.getZ(vertexIndex).toFixed(5);
  return `${x},${y},${z}`;
}

function classifyPiece(box, character = characters.pen, sourceName = '') {
  const namedPart = getNamedCharacterPart(character, sourceName);
  if (namedPart) {
    return namedPart;
  }

  const center = box.getCenter(new THREE.Vector3());
  const absX = Math.abs(center.x);
  const [armMinY, armMaxY] = character.armY || characters.pen.armY;
  const armX = character.armX ?? characters.pen.armX;
  const legY = character.legY ?? characters.pen.legY;
  const legX = character.legX ?? characters.pen.legX;

  if (center.y < legY && absX > legX) {
    return center.x < 0 ? 'leftLeg' : 'rightLeg';
  }

  if (center.y > armMinY && center.y < armMaxY && absX > armX) {
    return center.x < 0 ? 'leftArm' : 'rightArm';
  }

  return 'body';
}

function getNamedCharacterPart(character, sourceName) {
  if (!character.partNames || !sourceName) return '';

  const cleanSourceName = String(sourceName).trim();
  for (const [partName, names] of Object.entries(character.partNames)) {
    if (
      names.some((name) =>
        cleanSourceName === name ||
        cleanSourceName.startsWith(`${name}_`) ||
        cleanSourceName.endsWith(`_${name}`)
      )
    ) {
      return partName;
    }
  }

  return '';
}

function uiHasInput() {
  return trainMenu.active || rail.active || menuState.open || personalMenuState.open || cityShopMenuState.open ||
    yoyle?.guide.isOpen() || document.activeElement === chatInput;
}

function releaseGameplayInput() {
  keys.clear();
  player.jumpQueued = false;
  pointer.active = false;
}

function bindInput() {
  window.addEventListener('keydown', (event) => {
    if (memory.playing) {
      event.preventDefault();
      if (event.code === 'Escape') memory.finish();
      return;
    }
    if (document.body.classList.contains('home-active')) {
      return;
    }

    if (trainMenu.active) return trainMenu.keyboard(event);
    if (rail.active) {
      event.preventDefault();
      return;
    }
    if (isChatTarget(event.target)) {
      if (event.code === 'Escape') {
        chatInput.blur();
      }
      return;
    }

    if (event.repeat && ['Escape', 'KeyG', 'KeyM', 'Enter', 'Space'].includes(event.code)) {
      event.preventDefault();
      return;
    }

    if (personalMenuState.open) {
      if (event.code === 'Escape' || event.code === 'KeyG') {
        setPersonalMenuOpen(false);
        event.preventDefault();
      }
      return;
    }

    if (cityShopMenuState.open) {
      if (event.code === 'Escape') {
        setCityShopMenuOpen(false);
        event.preventDefault();
      }
      return;
    }

    if (menuState.open) {
      handleMenuKeyboard(event);
      return;
    }

    if (inLift() && event.code !== 'Escape' && event.code !== 'KeyM') return;
    if (yoyle?.guide.isOpen() && event.code === 'Escape') {
      yoyle.guide.toggle();
      return;
    }
    if (event.code === 'KeyV' && activePlaceId === 'yoyle' && !world.insideHouseId) {
      if (!event.repeat) yoyle.guide.toggle();
      event.preventDefault();
      return;
    }

    if (yoyle?.guide.isOpen()) {
      if (event.code === 'KeyT' && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (!event.repeat) yoyle.guide.teleportToSelection();
      }
      return;
    }

    // A key held across closing a menu needs a new press to resume.
    if (event.repeat && !keys.has(event.code)) return;
    if (event.code === 'KeyG') {
      setPersonalMenuOpen(true);
      event.preventDefault();
      return;
    }

    if (event.code === 'Escape' || event.code === 'KeyM') {
      setGameMenuOpen(true);
      event.preventDefault();
      return;
    }

    if (event.code === 'Enter') {
      chatInput.focus();
      event.preventDefault();
      return;
    }

    if (cityVehicle.occupied && !cityVehicle.sinking && !event.ctrlKey && !event.metaKey &&
        (event.code === 'BracketLeft' || event.code === 'BracketRight')) {
      if (!event.repeat) vehicleRadio.tune(event.code === 'BracketRight' ? 1 : -1);
      event.preventDefault();
      return;
    }

    const wasDown = keys.has(event.code);
    keys.add(event.code);

    if (event.code === 'Space' && !wasDown && !cityVehicle.occupied) {
      player.jumpQueued = true;
    }

    if (event.code === 'KeyH' && !wasDown && cityVehicle.occupied && !cityVehicle.sinking) effects.horn();
    if (event.code === 'KeyF' && !wasDown && !event.repeat) {
      useActiveDoorOrRemote();
      event.preventDefault();
    }

    if (
      event.code === 'ArrowUp' ||
      event.code === 'ArrowDown' ||
      event.code === 'ArrowLeft' ||
      event.code === 'ArrowRight' ||
      event.code === 'Space'
    ) {
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
  });

  window.addEventListener('focus', syncPublicDataIntoVisibleViews);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      syncPublicDataIntoVisibleViews();
      playPageMusic();
    }
  });
  window.addEventListener('click', () => playPageMusic());
  window.addEventListener('keydown', () => playPageMusic());

  chatInput.addEventListener('focus', releaseGameplayInput);
  chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    say(chatInput.value);
    chatInput.value = '';
    chatInput.blur();
  });

  registerButton?.addEventListener('click', registerAccount);
  loginButton?.addEventListener('click', loginAccount);
  myObjexxLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showMyObjexxPage();
  });
  messagesLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showMessagesPage();
  });
  friendsLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showFriendsPage();
  });
  helpLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showHelpPage();
  });
  homeTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showHomeMain();
  });
  videos = createVideos({
    author: () => localPlayerName,
    renderThreads: renderCommentThreads,
    login: focusLogin,
    openProfile: videoProfile,
    pauseMusic() {
      stopCommentJingle(true);
      stopPageMusic();
    },
    resumeMusic: playPageMusic,
  });
  videosTabLink.addEventListener('click', event => {
    event.preventDefault();
    if (privatePreview) return;
    showHomeView('videos');
    setHomeTabActive(videosTabLink);
    waitForPublicData().then(videos.load);
  });
  gamesTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showGamesPage();
  });
  catalogTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showCatalogPage();
  });
  shopTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showShopPage();
  });
  browseTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showBrowsePage();
  });
  peopleTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showPeoplePage();
  });
  forumTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showForumPage();
  });
  commentsTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showCommentsPage();
  });
  newsTabLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showNewsPage();
  });
  const headlines = document.getElementById('home-news');
  for (const post of newsPosts.slice(0, 4)) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#';
    link.dataset.newsId = post.id;
    link.textContent = post.title;
    link.addEventListener('click', (event) => {
      event.preventDefault();
      showNewsPage(post.id);
    });
    item.append(link);
    headlines.append(item);
  }
  document.querySelector('.home-logo')?.addEventListener('click', (event) => {
    event.preventDefault();
    showHomeMain();
  });
  if (!privatePreview) {
    for (const button of document.querySelectorAll('[data-comments-place]')) {
      button.hidden = false;
      button.addEventListener('click', () => showCommentsPage(button.dataset.commentsPlace));
    }
  }
  for (const id of ['comments', 'forum']) {
    const button = document.querySelector('#' + id + '-refresh');
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const status = id === 'forum' ? setForumStatus : setCommentsStatus;
        await waitForPublicData();
        if (apiAvailable && !await refreshPublicData()) {
          status('Could not refresh. Your draft is still here.', 'error');
          return;
        }
        status('Discussion refreshed.', 'success');
        if (id === 'forum') renderForumThreads();
        else renderComments();
      } finally {
        button.disabled = false;
      }
    });
  }
  commentTextInput.addEventListener('input', () => {
    commentDrafts.set(commentDraftKey(commentsScope, commentTarget?.id), commentTextInput.value);
  });
  commentScopeSelect.addEventListener('change', () => selectCommentsScope(commentScopeSelect.value));
  commentCancel.addEventListener('click', () => {
    selectCommentTarget(null);
    setCommentsStatus('Reply canceled.', 'neutral');
    commentTextInput.focus();
  });
  commentPostButton?.addEventListener('click', postComment);
  commentsBackHomeButton?.addEventListener('click', showHomeMain);
  peopleRefreshButton?.addEventListener('click', async () => {
    await refreshPublicData();
    renderPeopleDirectory();
    refreshVisibleProfileViews();
    setPeopleStatus(getPeople().length ? 'Member list refreshed.' : 'No public accounts yet.', 'success');
  });
  peopleBackHomeButton?.addEventListener('click', showHomeMain);
  peopleSearchInput?.addEventListener('input', renderPeopleDirectory);
  messageSendButton?.addEventListener('click', sendMessageFromComposer);
  messageRefreshButton?.addEventListener('click', async () => {
    await refreshMessages();
    renderMessages();
    setMessagesStatus('Messages refreshed.', 'success');
  });
  messagesBackHomeButton?.addEventListener('click', showHomeMain);
  friendsFindPeopleButton?.addEventListener('click', showPeoplePage);
  friendsBackHomeButton?.addEventListener('click', showHomeMain);
  helpPlayButton?.addEventListener('click', () => {
    enterGame('neighborhood');
  });
  helpMyPageButton?.addEventListener('click', showMyObjexxPage);
  helpPeopleButton?.addEventListener('click', showPeoplePage);
  helpMessagesButton?.addEventListener('click', showMessagesPage);
  helpForumButton?.addEventListener('click', showForumPage);
  helpCommentsButton?.addEventListener('click', () => showCommentsPage());
  helpBackHomeButton?.addEventListener('click', showHomeMain);
  for (const button of gamesPlayButtons) {
    button.addEventListener('click', async () => {
      const place = button.dataset.playPlace || 'neighborhood';
      if (place === 'yoyle' && !yoyle) {
        button.disabled = true;
        button.textContent = 'Loading city…';
        try {
          await preparePlace(place);
          button.textContent = 'Play';
        } catch (error) {
          button.textContent = 'Retry map';
          console.error('Could not load the Yoyle City map', error);
          return;
        } finally {
          button.disabled = false;
        }
        if (!debugState.homeActive || document.querySelector('#games-page').hidden) return;
      }
      enterGame(place);
    });
  }
  catalogMyPageButton?.addEventListener('click', showMyObjexxPage);
  for (const button of catalogObjectButtons) {
    button.addEventListener('click', () => {
      setFavoriteObjectFromCatalog(button.dataset.catalogObject);
    });
  }
  for (const button of shopBuyButtons) {
    button.addEventListener('click', () => {
      buyShopItem(button.dataset.shopBuy);
    });
  }
  browseSearchInput?.addEventListener('input', renderBrowseResults);
  forumPostButton?.addEventListener('click', postForumThread);
  forumClearButton?.addEventListener('click', clearForumThreads);
  publicProfileBackButton?.addEventListener('click', showPeoplePage);
  publicFollowButton?.addEventListener('click', () => {
    toggleFollow(selectedPublicUsername);
  });
  commentTextInput?.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.code === 'Enter') {
      postComment();
      event.preventDefault();
    }
  });
  profileSaveButton?.addEventListener('click', saveProfileFromEditor);
  profileResetButton?.addEventListener('click', resetProfileEditor);
  profileViewPublicButton?.addEventListener('click', () => {
    showPublicProfile(localPlayerName);
  });
  profileBackHomeButton?.addEventListener('click', showHomeMain);

  for (const input of [
    profileDisplayNameInput,
    profileTaglineInput,
    profileAboutInput,
    profileObjectSelect,
    profileColorSelect,
  ]) {
    input?.addEventListener('input', updateProfilePreviewFromEditor);
  }

  for (const input of [loginUsernameInput, loginPasswordInput]) {
    input?.addEventListener('keydown', (event) => {
      if (event.code !== 'Enter') return;
      loginAccount();
      event.preventDefault();
    });
  }

  playBetaButton?.addEventListener('click', () => {
    enterGame('neighborhood');
  });

  personalMenuButton?.addEventListener('click', () => {
    setPersonalMenuOpen(!personalMenuState.open);
  });

  personalMenuCloseButton?.addEventListener('click', () => {
    setPersonalMenuOpen(false);
  });

  personalMenu?.addEventListener('click', (event) => {
    if (event.target === personalMenu) {
      setPersonalMenuOpen(false);
    }
  });

  cityShopCloseButton?.addEventListener('click', () => {
    setCityShopMenuOpen(false);
  });

  cityShopMenu?.addEventListener('click', (event) => {
    if (event.target === cityShopMenu) {
      setCityShopMenuOpen(false);
    }
  });

  for (const button of cityShopBuyButtons) {
    button.addEventListener('click', () => {
      buyCityShopItem(button.dataset.cityShopBuy);
    });
  }

  for (const button of characterButtons) {
    button.addEventListener('click', () => {
      setSelectedCharacter(button.dataset.characterId);
    });
  }

  menuButton?.addEventListener('click', () => {
    setGameMenuOpen(!menuState.open);
  });

  menuCloseButton?.addEventListener('click', () => {
    setGameMenuOpen(false);
  });

  homeMusicToggleButton?.addEventListener('click', () => {
    toggleMusicEnabled();
  });

  gameMenu?.addEventListener('click', (event) => {
    if (event.target === gameMenu) {
      setGameMenuOpen(false);
    }
  });

  for (const item of menuItems) {
    item.addEventListener('click', () => {
      activateMenuItem(item);
    });
  }

  window.addEventListener('gamepadconnected', (event) => {
    gamepadState.index = event.gamepad.index;
    if (settings.autoControlMode) {
      setControlMode('controller', { manual: false });
    }
    updateControllerStatus(event.gamepad);
  });

  window.addEventListener('gamepaddisconnected', (event) => {
    if (gamepadState.index === event.gamepad.index) {
      gamepadState.index = null;
      gamepadState.connected = false;
      gamepadState.id = '';
      gamepadState.previousButtons.clear();
      gamepadState.pressedButtons.clear();
      gamepadState.justPressedButtons.clear();
      gamepadState.moveX = 0;
      gamepadState.moveZ = 0;
      gamepadState.lookX = 0;
      gamepadState.lookY = 0;
      gamepadState.accelerate = 0;
      gamepadState.brake = 0;
      gamepadState.sprint = false;
      gamepadState.heldA = false;
      gamepadState.heldRB = false;
      gamepadState.suppressed.clear();
      debugState.controllerAccelerate = 0;
      debugState.controllerBrake = 0;
      debugState.controllerSteer = 0;
      updateControllerStatus();
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (uiHasInput()) return;
    pointer.active = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointer.active || inLift() || uiHasInput()) return;

    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    world.yaw -= dx * 0.006;
    adjustCameraPitch(dy * 0.004);
  });

  canvas.addEventListener('pointerup', (event) => {
    pointer.active = false;
    canvas.releasePointerCapture(event.pointerId);
  });

  canvas.addEventListener(
    'wheel',
    (event) => {
      if (uiHasInput()) return;
      world.cameraDistance = THREE.MathUtils.clamp(
        world.cameraDistance + event.deltaY * 0.012,
        7,
        32,
      );
      event.preventDefault();
    },
    { passive: false },
  );

  window.addEventListener('resize', resize);
}

function initializeAuth() {
  const session = apiAvailable ? { username: publicData.sessionUsername } : loadSession();

  if (session?.username) {
    setLocalPlayerName(session.username);
    loginUsernameInput.value = session.username;
    setAuthStatus(
      apiAvailable
        ? `Logged in as ${session.username}. Public account data is shared on this computer.`
        : `Logged in as ${session.username}. Browser-only fallback is active.`,
      'success',
    );
    populateProfileEditor(loadProfile());
    return;
  }

  setLocalPlayerName('You');
  setAuthStatus(
    apiAvailable ? 'Register a public beta account.' : 'Register a local beta account.',
    'neutral',
  );
  populateProfileEditor(loadProfile());
}

function initializePrivatePreview() {
  document.body.dataset.privatePreview = 'true';
  setLocalPlayerName('Guest');
  publicDataReady = Promise.resolve(publicData);

  for (const element of [
    document.querySelector('.login-panel'),
    myObjexxLink,
    messagesLink,
    friendsLink,
    videosTabLink,
    peopleTabLink,
    forumTabLink,
    commentsTabLink,
    catalogMyPageButton,
    helpMyPageButton,
    helpPeopleButton,
    helpMessagesButton,
    helpForumButton,
    helpCommentsButton,
  ]) {
    if (element) element.hidden = true;
  }

  const userbar = document.querySelector('.home-userbar');
  if (userbar) {
    const logoutForm = document.createElement('form');
    const logoutButton = document.createElement('button');
    logoutForm.method = 'post';
    logoutForm.action = '/_objexx/logout';
    logoutForm.className = 'preview-logout-form';
    logoutButton.type = 'submit';
    logoutButton.textContent = 'Exit Preview';
    logoutForm.append(logoutButton);
    userbar.append(logoutForm);
  }

  const announcement = document.querySelector('.home-announcement');
  if (announcement) {
    const notice = document.createElement('div');
    notice.className = 'home-announcement';
    const title = document.createElement('strong');
    const detail = document.createElement('span');
    title.textContent = 'PRIVATE PREVIEW';
    detail.textContent = 'Accounts and social pages are disabled. Multiplayer uses temporary guest names.';
    notice.append(title, detail);
    announcement.before(notice);
  }
}

async function registerAccount() {
  const username = sanitizeUsername(loginUsernameInput.value);
  const password = loginPasswordInput.value;
  const error = validateAccountInput(username, password);

  if (error) {
    setAuthStatus(error, 'error');
    return;
  }

  await waitForPublicData();

  if (apiAvailable) {
    try {
      const payload = await requestPublicApi('register', {
        method: 'POST',
        body: { username, password },
      });
      adoptPublicState(payload.state);
      saveAccountLocally(username, password);
      completeLogin(username, `Registered public account ${username}.`, 'success');
      return;
    } catch (error) {
      setAuthStatus(error.message || 'Could not register this account.', 'error');
      return;
    }
  }

  const accounts = loadAccounts();
  const key = username.toLowerCase();

  if (accounts[key]) {
    setAuthStatus('That username is already registered.', 'error');
    return;
  }

  accounts[key] = {
    username,
    password,
    createdAt: Date.now(),
  };
  saveAccounts(accounts);
  completeLogin(username, `Registered and logged in as ${username}.`, 'success');
}

async function loginAccount() {
  const username = sanitizeUsername(loginUsernameInput.value);
  const password = loginPasswordInput.value;

  if (!username || !password) {
    setAuthStatus('Type a username and password first.', 'error');
    return;
  }

  await waitForPublicData();

  if (apiAvailable) {
    try {
      const payload = await requestPublicApi('login', {
        method: 'POST',
        body: { username, password },
      });
      adoptPublicState(payload.state);
      saveAccountLocally(payload.username, password);
      completeLogin(payload.username, `Logged in as ${payload.username}.`, 'success');
      return;
    } catch (error) {
      setAuthStatus(error.message || 'Username or password is wrong.', 'error');
      return;
    }
  }

  const accounts = loadAccounts();
  const account = accounts[username.toLowerCase()];

  if (!account || account.password !== password) {
    setAuthStatus('Username or password is wrong.', 'error');
    return;
  }

  completeLogin(account.username, `Logged in as ${account.username}.`, 'success');
}

function completeLogin(username, message, type) {
  saveSession(username);
  setLocalPlayerName(username);
  populateProfileEditor(loadProfile(username));
  loginUsernameInput.value = username;
  loginPasswordInput.value = '';
  setAuthStatus(message, type);
  renderPeopleDirectory();
  refreshVisibleProfileViews();
}

function validateAccountInput(username, password) {
  if (!username || !password) {
    return 'Type a username and password first.';
  }

  if (username.length < 3 || username.length > 16) {
    return 'Username must be 3-16 characters.';
  }

  if (!/^[a-z0-9_]+$/i.test(username)) {
    return 'Use letters, numbers, or underscores.';
  }

  if (password.length < 4) {
    return 'Password must be at least 4 characters.';
  }

  return '';
}

function sanitizeUsername(value) {
  return String(value ?? '').trim().replace(/\s+/g, '_').slice(0, 16);
}

function setLocalPlayerName(username) {
  if (localPlayerName !== (username || 'You')) {
    returnPoints.clear();
    videos?.resetAccount();
    forumView.reset();
    commentDrafts.clear();
    selectCommentTarget(null);
    forumTitleInput.value = '';
    forumBodyInput.value = '';
  }
  localPlayerName = username || 'You';
  loadShopState(localPlayerName);
  debugState.playerName = localPlayerName;

  if (onlinePlayerName) {
    onlinePlayerName.textContent = localPlayerName;
  }

  renderOnlineList();
  sendMultiplayerState();
}

// Browsing Home shouldn't add another player to the relay. During play,
// the Online list below already receives joins and leaves by WebSocket.
async function refreshPlayerCounts() {
  if (!debugState.homeActive || document.hidden) return;
  let counts;
  try {
    const response = await fetch('/objexx-players', { cache: 'no-store', signal: AbortSignal.timeout(4500) });
    if (response.ok) counts = await response.json();
  } catch {
    // An offline or static build has no live count.
  }
  let total = 0;
  for (const element of document.querySelectorAll('[data-players-in]')) {
    const count = counts?.[element.dataset.playersIn];
    element.textContent = Number.isInteger(count) ? count : '—';
    total += count;
  }
  document.querySelector('#stats-playing').textContent = Number.isInteger(total) ? total : '—';
}

function renderOnlineList() {
  if (!onlineList) return;

  const players = [
    {
      id: 'local',
      name: localPlayerName || 'You',
      characterId: player.characterId,
      local: true,
    },
    ...[...remotePlayers.values()]
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((remote) => ({
        id: remote.id,
        name: remote.name || 'Guest',
        characterId: remote.characterId,
        local: false,
      })),
  ];
  const expanded = players.length > 1;

  onlineList.replaceChildren(...players.map(createOnlineListItem));
  onlineList.setAttribute('aria-label', `${players.length} player${players.length === 1 ? '' : 's'} online`);

  if (onlineSection) {
    onlineSection.classList.toggle('expanded', expanded);
    onlineSection.dataset.playerCount = String(players.length);
  }

  document.querySelector('#online-count').textContent = players.length;
  debugState.onlinePlayersCount = players.length;
}

function createOnlineListItem(onlinePlayer) {
  const item = document.createElement('li');
  const dot = document.createElement('span');
  const name = document.createElement('span');
  const character = characters[onlinePlayer.characterId] || characters.pen;

  dot.className = 'status-dot';
  name.textContent =
    onlinePlayer.local && onlinePlayer.name !== 'You' ? `${onlinePlayer.name} (You)` : onlinePlayer.name;
  item.dataset.playerId = onlinePlayer.id;
  item.dataset.characterId = character.id;
  item.append(dot, name);
  return item;
}

function showMyObjexxPage() {
  if (privatePreview) return;
  populateProfileEditor(loadProfile());
  showHomeView('my-objexx');
  setHomeTabActive(null);
  setProfileStatus(
    apiAvailable ? 'Edit your public Objexx page.' : 'Edit your local Objexx page.',
    'neutral',
  );
}

function showHomeMain() {
  showHomeView('home');
  setHomeTabActive(homeTabLink);
}

function showGamesPage() {
  showHomeView('games');
  refreshPlayerCounts();
  setHomeTabActive(gamesTabLink);
}

function showCatalogPage() {
  showHomeView('catalog');
  setHomeTabActive(catalogTabLink);
  const profile = loadProfile();
  setCatalogStatus(`Current favorite object: ${profile.object || 'Pen'}.`, 'neutral');
}

function showShopPage() {
  showHomeView('shop');
  setHomeTabActive(shopTabLink);
  renderShop();
  if (shopState.dailyBonusGranted) {
    setShopStatus(`Daily bonus: +${dailyObcoinzBonus} ${currencyName}.`, 'success');
    shopState.dailyBonusGranted = false;
    shopState.dailyBonusUsername = '';
  } else {
    setShopStatus('Pick an item to buy.', 'neutral');
  }
  ensureShopPreview();
}

function showBrowsePage() {
  showHomeView('browse');
  setHomeTabActive(browseTabLink);
  renderBrowseResults();
}

function canPostDiscussion() {
  return !privatePreview && apiAvailable && isRealPlayer(localPlayerName)
    && publicData.sessionUsername === localPlayerName;
}

function focusLogin() {
  showHomeMain();
  loginUsernameInput.select();
}

// Leave the map selector, older posts and their delete controls available to readers.
function setupDiscussionComposer(post, ...fields) {
  const login = document.createElement('button');
  login.type = 'button';
  login.textContent = 'Log in or register';
  login.addEventListener('click', focusLogin);
  post.before(login);
  return () => {
    const allowed = canPostDiscussion();
    login.hidden = allowed;
    post.hidden = !allowed;
    for (const field of fields) field.closest('label').hidden = !allowed;
  };
}

async function showForumPage() {
  if (privatePreview) return;
  showHomeView('forum');
  setHomeTabActive(forumTabLink);
  renderForumThreads();
  setForumStatus(
    canPostDiscussion() ? 'Choose a thread to read replies or post your own.' : discussionReadOnlyMessage(),
    'neutral',
  );
  await syncPublicDataIntoVisibleViews();
}

function showCommentsPage(scope = 'general') {
  if (privatePreview) return;
  showHomeView('comments');
  setHomeTabActive(commentsTabLink);
  selectCommentsScope(scope);
  syncPublicDataIntoVisibleViews();
}

function commentDraftKey(scope, parentId = null) {
  return JSON.stringify([scope, parentId]);
}

function discussionReadOnlyMessage() {
  return apiAvailable ? 'Log in to post or reply.' : 'Offline. Reconnect to post or reply.';
}

function selectCommentsScope(scope) {
  commentsScope = commentScopeSelect.value = scope;
  selectCommentTarget(null);
  renderComments();
  setCommentsStatus(canPostDiscussion() ? 'Comments are public.' : discussionReadOnlyMessage(), 'neutral');
}

function selectCommentTarget(comment) {
  commentTarget = comment;
  commentTargetBox.hidden = !comment;
  document.querySelector('#comment-target-author').textContent = comment ? 'Replying to ' + discussionAuthor(comment) : '';
  document.querySelector('#comment-target-text').textContent = comment?.text || '';
  document.querySelector('#comment-label').textContent = comment ? 'Your Reply' : 'Leave a Comment';
  commentPostButton.textContent = comment ? 'Post Reply' : 'Post Comment';
  commentTextInput.value = commentDrafts.get(commentDraftKey(commentsScope, comment?.id)) || '';
  if (comment) {
    commentTextInput.focus();
    commentTargetBox.scrollIntoView({ block: 'nearest' });
    setCommentsStatus('Your reply will appear under this comment.', 'neutral');
  }
}

async function showMessagesPage() {
  if (privatePreview) return;
  showHomeView('messages');
  setHomeTabActive(null);
  populateMessageRecipients();
  renderMessages();
  setMessagesStatus(
    isRealPlayer(localPlayerName)
      ? 'Send a beta message to another Objexx member.'
      : 'Register or login before sending messages.',
    'neutral',
  );
  await refreshMessages();
  populateMessageRecipients();
  renderMessages();
}

async function showFriendsPage() {
  if (privatePreview) return;
  showHomeView('friends');
  setHomeTabActive(null);
  renderFriendsPage();
  setFriendsStatus(
    isRealPlayer(localPlayerName)
      ? 'These are the members connected to your Objexx page.'
      : 'Register or login to build a friends list.',
    'neutral',
  );
  await syncPublicDataIntoVisibleViews();
  renderFriendsPage();
}

function showHelpPage() {
  showHomeView('help');
  setHomeTabActive(null);
}

function showNewsPage(newsId = newsPosts[0].id) {
  showHomeView('news');
  setHomeTabActive(newsTabLink);
  showNewsPost(newsId);
}

async function showPeoplePage() {
  if (privatePreview) return;
  showHomeView('people');
  setHomeTabActive(peopleTabLink);
  renderPeopleDirectory();
  setPeopleStatus(
    apiAvailable ? 'Browse public Objexx accounts.' : 'Browse accounts saved in this browser.',
    'neutral',
  );
  await syncPublicDataIntoVisibleViews();
}

function showPublicProfile(username) {
  const person = getPerson(username);

  if (!person) {
    showPeoplePage();
    setPeopleStatus('That account is not public yet.', 'error');
    return;
  }

  selectedPublicUsername = person.username;
  showHomeView('public-profile');
  setHomeTabActive(peopleTabLink);
  renderPublicProfile(person.username);
}

function showHomeView(view) {
  if (activeHomeView !== view) document.body.scrollTop = 0;
  activeHomeView = view;
  debugState.homeView = activeHomeView;
  homeMain.hidden = view !== 'home';
  gamesPage.hidden = view !== 'games';
  videosPage.hidden = view !== 'videos';
  catalogPage.hidden = view !== 'catalog';
  shopPage.hidden = view !== 'shop';
  browsePage.hidden = view !== 'browse';
  forumPage.hidden = view !== 'forum';
  newsPage.hidden = view !== 'news';
  myObjexxPage.hidden = view !== 'my-objexx';
  commentsPage.hidden = view !== 'comments';
  peoplePage.hidden = view !== 'people';
  messagesPage.hidden = view !== 'messages';
  friendsPage.hidden = view !== 'friends';
  helpPage.hidden = view !== 'help';
  publicProfilePage.hidden = view !== 'public-profile';

  if (document.body.classList.contains('home-active')) {
    playPageMusic();
  }
}

function setHomeTabActive(activeLink) {
  for (const link of [
    homeTabLink,
    gamesTabLink,
    catalogTabLink,
    shopTabLink,
    browseTabLink,
    videosTabLink,
    peopleTabLink,
    forumTabLink,
    commentsTabLink,
    newsTabLink,
  ]) {
    link?.classList.toggle('active', activeLink === link);
  }
}

async function setFavoriteObjectFromCatalog(objectName) {
  if (!favoriteObjects.includes(objectName)) {
    setCatalogStatus('That object is not in the catalog yet.', 'error');
    return;
  }

  const profile = loadProfile();
  const updatedProfile = {
    ...profile,
    object: objectName,
    updatedAt: Date.now(),
  };
  const saveResult = await saveProfile(updatedProfile);

  renderPeopleDirectory();
  refreshVisibleProfileViews();

  if (saveResult === 'error') {
    setCatalogStatus(`${objectName} was saved locally, but the public page did not update.`, 'error');
    return;
  }

  setCatalogStatus(
    saveResult === 'public'
      ? `${objectName} is now your public favorite object.`
      : `${objectName} is now your favorite object in this browser.`,
    'success',
  );
}

function setCatalogStatus(message, type) {
  if (!catalogStatus) return;

  catalogStatus.textContent = message;
  catalogStatus.dataset.type = type;
}

function loadShopState(username = localPlayerName) {
  const saved = loadLocalShopState(username);
  const next = normalizeShopState(saved);
  const adjusted = applyShopPriceAdjustments(next);
  const dailyBonusGranted = applyDailyShopBonus(next);
  const userKey = getUserKey(username) || 'guest';
  const keepDailyBonusNotice =
    !dailyBonusGranted && shopState.dailyBonusGranted && shopState.dailyBonusUsername === userKey;

  shopState.balance = next.balance;
  shopState.inventory = next.inventory;
  shopState.priceAdjustments = next.priceAdjustments;
  shopState.lastDailyBonusDate = next.lastDailyBonusDate;
  shopState.dailyBonusGranted = dailyBonusGranted || keepDailyBonusNotice;
  shopState.dailyBonusUsername = shopState.dailyBonusGranted ? userKey : '';

  if (gearState.equippedItemId && !shopState.inventory.has(gearState.equippedItemId)) {
    unequipGear();
  }

  if (adjusted || dailyBonusGranted) {
    saveShopState(username);
  } else {
    updateShopDebug();
  }

  if (personalMenuState.open) {
    renderPersonalMenu();
  }
  if (cityShopMenuState.open) {
    renderCityShop();
  }
}

function loadLocalShopState(username = localPlayerName) {
  try {
    return JSON.parse(localStorage.getItem(getShopStorageKey(username)));
  } catch {
    return null;
  }
}

function saveShopState(username = localPlayerName) {
  const next = normalizeShopState({
    balance: shopState.balance,
    inventory: Array.from(shopState.inventory),
    priceAdjustments: Array.from(shopState.priceAdjustments),
    lastDailyBonusDate: shopState.lastDailyBonusDate,
  });

  shopState.balance = next.balance;
  shopState.inventory = next.inventory;
  shopState.priceAdjustments = next.priceAdjustments;
  shopState.lastDailyBonusDate = next.lastDailyBonusDate;

  try {
    localStorage.setItem(
      getShopStorageKey(username),
      JSON.stringify({
        balance: next.balance,
        inventory: Array.from(next.inventory),
        priceAdjustments: Array.from(next.priceAdjustments),
        lastDailyBonusDate: next.lastDailyBonusDate,
      }),
    );
    updateShopDebug();
    return true;
  } catch {
    updateShopDebug();
    return false;
  }
}

function normalizeShopState(saved) {
  const balance = Number(saved?.balance);
  const inventory = new Set();
  const savedInventory = Array.isArray(saved?.inventory) ? saved.inventory : [];
  const priceAdjustments = new Set();
  const savedPriceAdjustments = Array.isArray(saved?.priceAdjustments) ? saved.priceAdjustments : [];
  const lastDailyBonusDate = typeof saved?.lastDailyBonusDate === 'string' ? saved.lastDailyBonusDate : '';

  for (const itemId of savedInventory) {
    const key = String(itemId);
    if (shopItems[key]) {
      inventory.add(key);
    }
  }

  for (const adjustmentId of savedPriceAdjustments) {
    const key = String(adjustmentId);
    if (key) {
      priceAdjustments.add(key);
    }
  }

  return {
    balance: Number.isFinite(balance) ? Math.max(0, Math.floor(balance)) : shopTestStartingBalance,
    inventory,
    priceAdjustments,
    lastDailyBonusDate,
  };
}

function applyDailyShopBonus(next) {
  const today = getLocalDateStamp();

  if (next.lastDailyBonusDate !== today) {
    next.balance += dailyObcoinzBonus;
    next.lastDailyBonusDate = today;
    return true;
  }

  return false;
}

function applyShopPriceAdjustments(next) {
  if (
    next.inventory.has('sword') &&
    !next.priceAdjustments.has(swordPriceAdjustmentId) &&
    next.balance <= shopTestStartingBalance - 50
  ) {
    next.balance += 40;
    next.priceAdjustments.add(swordPriceAdjustmentId);
    return true;
  }

  return false;
}

function getLocalDateStamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getShopStorageKey(username = localPlayerName) {
  return `${shopStoragePrefix}${getUserKey(username) || 'guest'}`;
}

function updateShopDebug() {
  debugState.shopBalance = shopState.balance;
  debugState.shopInventory = Array.from(shopState.inventory);
}

function renderShop() {
  if (shopBalance) {
    shopBalance.textContent = String(shopState.balance);
  }

  for (const button of shopBuyButtons) {
    const item = shopItems[button.dataset.shopBuy];
    const owned = item ? shopState.inventory.has(item.id) : false;

    button.disabled = !item || owned;
    button.textContent = owned ? 'Owned' : 'Buy';
  }

  if (shopInventory) {
    shopInventory.replaceChildren();

    if (!shopState.inventory.size) {
      const empty = document.createElement('li');
      empty.textContent = 'No items owned.';
      shopInventory.append(empty);
    } else {
      for (const itemId of shopState.inventory) {
        const item = shopItems[itemId];
        if (!item) continue;

        const ownedItem = document.createElement('li');
        const name = document.createElement('span');
        const type = document.createElement('strong');

        name.textContent = item.name;
        type.textContent = item.type;
        ownedItem.append(name, type);
        shopInventory.append(ownedItem);
      }
    }
  }

  debugState.shopBalance = shopState.balance;
  debugState.shopInventory = Array.from(shopState.inventory);
}

function buyShopItem(itemId) {
  const item = shopItems[itemId];

  if (!item) {
    setShopStatus('That item is not for sale yet.', 'error');
    return;
  }

  if (shopState.inventory.has(item.id)) {
    setShopStatus(`${item.name} is already in your inventory.`, 'neutral');
    return;
  }

  if (shopState.balance < item.price) {
    setShopStatus(`You need ${item.price - shopState.balance} more ${currencyName}.`, 'error');
    return;
  }

  shopState.balance -= item.price;
  shopState.inventory.add(item.id);
  const saved = saveShopState();
  renderShop();
  if (personalMenuState.open) {
    renderPersonalMenu();
  }
  if (cityShopMenuState.open) {
    renderCityShop();
  }
  setShopStatus(
    saved
      ? `${item.name} purchased for ${item.price} ${currencyName}.`
      : `${item.name} purchased, but could not be saved in this browser.`,
    saved ? 'success' : 'error',
  );
}

function setShopStatus(message, type) {
  if (!shopStatus) return;

  shopStatus.textContent = message;
  shopStatus.dataset.type = type;
}

function ensureShopPreview() {
  if (!shopSwordPreviewCanvas) return;

  if (!shopPreview.renderer) {
    shopPreview.scene = new THREE.Scene();
    shopPreview.camera = new THREE.PerspectiveCamera(38, 220 / 176, 0.1, 40);
    shopPreview.camera.position.set(0, 2.7, 6.8);
    shopPreview.camera.lookAt(0, 0, 0);
    shopPreview.renderer = new THREE.WebGLRenderer({
      canvas: shopSwordPreviewCanvas,
      antialias: false,
      alpha: true,
    });
    shopPreview.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
    shopPreview.renderer.outputColorSpace = THREE.SRGBColorSpace;
    resizeShopPreview();

    const ambient = new THREE.HemisphereLight(0xffffff, 0x454545, 2.3);
    const key = new THREE.DirectionalLight(0xffffff, 2.7);
    key.position.set(2.2, 4.5, 5);
    const rim = new THREE.DirectionalLight(0x8eb9ff, 1.25);
    rim.position.set(-3.4, 2.8, -2.5);
    shopPreview.scene.add(ambient, key, rim);

    shopPreview.root = new THREE.Group();
    shopPreview.root.rotation.set(-0.64, 0, -0.22);
    shopPreview.scene.add(shopPreview.root);
  }

  if (!shopPreview.loaded && !shopPreview.loading) {
    loadShopPreviewItem(shopItems.sword).catch((error) => {
      shopPreview.loading = false;
      debugState.shopPreviewLoaded = false;
      console.error('Failed to load shop sword preview:', error);
    });
  }
}

async function loadShopPreviewItem(item) {
  shopPreview.loading = true;
  const model = await loadObjCharacter(item);

  normalizeShopPreviewModel(model);
  prepareCharacterMaterials(model);
  disposeObject(shopPreview.model);
  shopPreview.root.clear();
  shopPreview.model = model;
  shopPreview.root.add(model);
  shopPreview.loaded = true;
  shopPreview.loading = false;
  debugState.shopPreviewLoaded = true;
}

function normalizeShopPreviewModel(model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const largestSide = Math.max(size.x, size.y, size.z, 0.0001);
  const scale = 5.3 / largestSide;
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
}

function resizeShopPreview() {
  if (!shopPreview.renderer || !shopSwordPreviewCanvas) return;

  const width = shopSwordPreviewCanvas.clientWidth || shopSwordPreviewCanvas.width || 220;
  const height = shopSwordPreviewCanvas.clientHeight || shopSwordPreviewCanvas.height || 176;

  shopPreview.camera.aspect = width / height;
  shopPreview.camera.updateProjectionMatrix();
  shopPreview.renderer.setSize(width, height, false);
}

function renderShopPreview(dt = 0) {
  if (
    !shopPreview.renderer ||
    !shopPreview.scene ||
    !shopPreview.camera ||
    !shopPreview.root ||
    shopPage?.hidden
  ) {
    return;
  }

  resizeShopPreview();
  shopPreview.root.rotation.y += dt * 0.72;
  shopPreview.renderer.render(shopPreview.scene, shopPreview.camera);
}

function setPersonalMenuOpen(open) {
  if (open) {
    setGameMenuOpen(false);
    setCityShopMenuOpen(false);
    renderPersonalMenu();
  }

  personalMenuState.open = open;
  debugState.personalMenuOpen = open;
  keys.clear();

  if (personalMenu) {
    personalMenu.hidden = !open;
  }

  if (personalMenuButton) {
    personalMenuButton.setAttribute('aria-expanded', String(open));
  }
}

function setCityShopMenuOpen(open) {
  if (open) {
    setGameMenuOpen(false);
    setPersonalMenuOpen(false);
    renderCityShop();
    setCityShopStatus('City shop uses your shared Obcoinz wallet.', 'neutral');
  }

  cityShopMenuState.open = open;
  debugState.cityShopMenuOpen = open;
  keys.clear();

  if (cityShopMenu) {
    cityShopMenu.hidden = !open;
  }
}

function renderCityShop() {
  if (cityShopBalance) {
    cityShopBalance.textContent = String(shopState.balance);
  }

  for (const button of cityShopBuyButtons) {
    const item = shopItems[button.dataset.cityShopBuy];
    const owned = item ? shopState.inventory.has(item.id) : false;

    button.disabled = !item || owned;
    button.textContent = owned ? 'Owned' : `Buy ${item.name} - ${item.price} ${currencyName}`;
  }

  if (!cityShopInventory) return;

  cityShopInventory.replaceChildren();

  if (!shopState.inventory.size) {
    const empty = document.createElement('li');
    empty.textContent = 'No items owned.';
    cityShopInventory.append(empty);
    return;
  }

  for (const itemId of shopState.inventory) {
    const item = shopItems[itemId];
    if (!item) continue;

    const ownedItem = document.createElement('li');
    const name = document.createElement('span');
    const type = document.createElement('strong');

    name.textContent = item.name;
    type.textContent = item.type;
    ownedItem.append(name, type);
    cityShopInventory.append(ownedItem);
  }
}

function buyCityShopItem(itemId) {
  const item = shopItems[itemId];

  if (!item) {
    setCityShopStatus('That item is not for sale yet.', 'error');
    return;
  }

  if (shopState.inventory.has(item.id)) {
    setCityShopStatus(`${item.name} is already in your inventory.`, 'neutral');
    renderCityShop();
    return;
  }

  if (shopState.balance < item.price) {
    setCityShopStatus(`You need ${item.price - shopState.balance} more ${currencyName}.`, 'error');
    return;
  }

  shopState.balance -= item.price;
  shopState.inventory.add(item.id);
  const saved = saveShopState();
  renderCityShop();
  renderShop();
  if (personalMenuState.open) {
    renderPersonalMenu();
  }
  setCityShopStatus(
    saved
      ? `${item.name} purchased for ${item.price} ${currencyName}.`
      : `${item.name} purchased, but could not be saved in this browser.`,
    saved ? 'success' : 'error',
  );
}

function setCityShopStatus(message, type) {
  if (!cityShopStatus) return;

  cityShopStatus.textContent = message;
  cityShopStatus.dataset.type = type;
}

function renderPersonalMenu() {
  if (personalBalance) {
    personalBalance.textContent = String(shopState.balance);
  }

  if (!personalGearList) return;

  personalGearList.replaceChildren();
  personalGearList.append(createPersonalGearItem(shopItems.sword));
}

function createPersonalGearItem(item) {
  const owned = shopState.inventory.has(item.id);
  const equipped = gearState.equippedItemId === item.id;
  const itemElement = document.createElement('li');
  const details = document.createElement('div');
  const title = document.createElement('strong');
  const description = document.createElement('span');
  const button = document.createElement('button');

  itemElement.className = 'personal-gear-item';
  title.textContent = item.name;
  description.textContent = owned
    ? equipped
      ? 'Equipped'
      : 'Owned'
    : `Buy in Shop for ${item.price} ${currencyName}`;
  button.type = 'button';
  button.disabled = !owned || gearState.loading;
  button.textContent = owned ? (equipped ? 'Unequip' : 'Equip') : 'Locked';
  button.addEventListener('click', () => {
    toggleGearItem(item.id);
  });

  details.append(title, description);
  itemElement.append(details, button);
  return itemElement;
}

function toggleGearItem(itemId) {
  if (gearState.equippedItemId === itemId) {
    unequipGear();
    setPersonalStatus('Sword unequipped.', 'neutral');
    renderPersonalMenu();
    return;
  }

  equipGear(itemId);
}

async function equipGear(itemId) {
  const item = shopItems[itemId];

  if (!item) {
    setPersonalStatus('That gear is not available yet.', 'error');
    return;
  }

  if (!shopState.inventory.has(item.id)) {
    setPersonalStatus(`Buy ${item.name} in the Shop first.`, 'error');
    renderPersonalMenu();
    return;
  }

  releaseSwordGrip();
  const loadToken = ++gearState.loadToken;
  gearState.equippedItemId = item.id;
  gearState.loading = true;
  gearState.loaded = false;
  debugState.equippedGear = item.id;
  debugState.equippedGearLoaded = false;
  setPersonalStatus(`Equipping ${item.name}...`, 'neutral');
  renderPersonalMenu();

  disposeObject(gearState.model);
  disposeObject(gearState.slashTrail);
  gearState.root.clear();
  gearState.model = null;
  gearState.slashTrail = null;

  try {
    const model = await loadObjCharacter(item);

    if (loadToken !== gearState.loadToken || gearState.equippedItemId !== item.id) {
      disposeObject(model);
      return;
    }

    normalizeEquippedGearModel(model);
    prepareCharacterMaterials(model);
    gearState.model = model;
    gearState.slashTrail = createSwordSlashTrail();
    gearState.root.add(model, gearState.slashTrail);
    gearState.loading = false;
    gearState.loaded = true;
    applyEquippedGearTransform();
    updateEquippedGearVisibility();
    updateEquippedGearDebug();
    setPersonalStatus(`${item.name} equipped.`, 'success');
    renderPersonalMenu();
  } catch (error) {
    if (loadToken !== gearState.loadToken) return;

    gearState.loading = false;
    gearState.loaded = false;
    gearState.equippedItemId = null;
    updateEquippedGearDebug();
    setPersonalStatus(`Could not equip ${item.name}.`, 'error');
    renderPersonalMenu();
    console.error('Failed to equip gear:', error);
  }
}

function unequipGear() {
  gearState.loadToken += 1;
  gearState.equippedItemId = null;
  gearState.loading = false;
  gearState.loaded = false;
  releaseSwordGrip();
  disposeObject(gearState.model);
  disposeObject(gearState.slashTrail);
  gearState.root.clear();
  gearState.model = null;
  gearState.slashTrail = null;
  updateEquippedGearDebug();
  updateEquippedGearVisibility();
}

function normalizeEquippedGearModel(model) {
  const gripCenter = new THREE.Vector3(-4.42, 0, 0);
  const swordLength = 11.529549;
  // Fit both fists on the grip and keep the blade visible past the avatar.
  const scale = 1.78 / swordLength;
  model.scale.setScalar(scale);
  model.position.set(-gripCenter.x * scale, -gripCenter.y * scale, -gripCenter.z * scale);
}

function createSwordSlashTrail() {
  const geometry = new THREE.RingGeometry(0.42, 0.76, 26, 1, -0.58, 1.62);
  geometry.rotateX(Math.PI * 0.5);
  geometry.translate(0.18, 0.04, 0);

  const material = new THREE.MeshBasicMaterial({
    color: 0xb8d7ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const trail = new THREE.Mesh(geometry, material);
  trail.name = 'Sword Slash Trail';
  trail.visible = false;
  trail.renderOrder = 4;
  return trail;
}

function releaseSwordGrip() {
  gearState.grip?.release(cityVehicle.occupied);
  gearState.grip = null;
  gearState.swingTime = 0;
  gearState.root.visible = false;
  delete gearState.root.userData.gripSource;
  if (gearState.slashTrail) gearState.slashTrail.visible = false;
}

function applyEquippedGearTransform() {
  releaseSwordGrip();
  updateEquippedGearVisibility();
  updateEquippedGearDebug();
}

function updateEquippedGearVisibility() {
  const visible = gearState.loaded && gearState.model && player.loaded &&
    !document.body.classList.contains('home-active') && !world.insideHouseId &&
    !player.swim && !inLift() && !isSeated(player) && !cityVehicle.occupied && !cityVehicle.push;
  if (!visible) {
    if (gearState.grip) releaseSwordGrip();
    return;
  }
  if (!gearState.grip) {
    gearState.grip = createSwordGrip(player, gearState.root);
    gearState.grip.pose(0);
    gearState.root.userData.gripSource = 'two-handed';
  }
  gearState.root.visible = true;
}

function updateEquippedGearAnimation(dt) {
  if (gearState.grip) {
    gearState.swingTime = Math.max(0, gearState.swingTime - dt);
    const progress = 1 - gearState.swingTime / gearSwingDuration;
    const cut = gearState.grip.pose(progress);
    const trail = gearState.slashTrail;
    const sweep = Math.sin(cut * Math.PI);
    trail.visible = sweep > .025;
    trail.material.opacity = .35 * sweep;
    trail.rotation.z = -.48 + cut * .96;
  }
  updateEquippedGearDebug();
}

function useEquippedGear() {
  if (!gearState.grip) return false;
  if (gearState.swingTime === 0) gearState.swingTime = gearSwingDuration;
  updateEquippedGearDebug();
  return true;
}

function updateEquippedGearDebug() {
  const worldGrip = new THREE.Vector3();

  if (gearState.root.parent) {
    gearState.root.getWorldPosition(worldGrip);
  }

  debugState.equippedGear = gearState.equippedItemId;
  debugState.equippedGearLoaded = Boolean(gearState.loaded && gearState.model);
  debugState.equippedGearParent = gearState.root.parent?.name || '';
  debugState.equippedGearGrip = gearState.root.position.toArray();
  debugState.equippedGearGripSource = gearState.root.userData.gripSource || '';
  debugState.equippedGearWorldGrip = gearState.root.parent ? worldGrip.toArray() : null;
  debugState.equippedGearSwinging = gearState.swingTime > 0;
}

function setPersonalStatus(message, type) {
  if (!personalStatus) return;

  personalStatus.textContent = message;
  personalStatus.dataset.type = type;
}

function renderBrowseResults() {
  if (!browseResults) return;

  const query = (browseSearchInput?.value || '').trim().toLowerCase();
  const disabledPreviewActions = new Set(['people', 'forum']);
  const results = browseEntries.filter((entry) => {
    if (privatePreview && disabledPreviewActions.has(entry.action)) return false;
    return [entry.title, entry.kind, entry.text].some((value) => value.toLowerCase().includes(query));
  });

  browseResults.replaceChildren();
  browseStatus.textContent = results.length
    ? `${results.length} result${results.length === 1 ? '' : 's'} found.`
    : 'No results found.';

  if (!results.length) {
    const empty = document.createElement('li');
    empty.className = 'comments-empty';
    empty.textContent = 'Try games, marker, people, forum, or news.';
    browseResults.append(empty);
    return;
  }

  for (const entry of results) {
    const item = document.createElement('li');
    const title = document.createElement('h2');
    const kind = document.createElement('span');
    const body = document.createElement('p');
    const button = document.createElement('button');

    item.className = 'browse-result';
    title.textContent = entry.title;
    kind.textContent = entry.kind;
    body.textContent = entry.text;
    button.type = 'button';
    button.textContent = `Open ${entry.kind}`;
    button.addEventListener('click', () => openBrowseEntry(entry.action));

    item.append(title, kind, body, button);
    browseResults.append(item);
  }
}

function openBrowseEntry(action) {
  switch (action) {
    case 'games':
      showGamesPage();
      break;
    case 'catalog':
      showCatalogPage();
      break;
    case 'shop':
      showShopPage();
      break;
    case 'people':
      showPeoplePage();
      break;
    case 'forum':
      showForumPage();
      break;
    case 'news':
      showNewsPage();
      break;
    default:
      showHomeMain();
  }
}

function renderForumThreads() {
  updateForumComposer();
  forumClearButton.hidden = apiAvailable;
  forumView.render(loadForumThreads());
}

function canDeleteForumReply(threadId, reply) {
  if (reply.deleted) return false;
  if (apiAvailable) return publicData.ownForumReplyIds.has(forumReplyKey(threadId, reply.id));
  return getUserKey(reply.author) === getUserKey(localPlayerName);
}

async function saveForumReply(change) {
  if (privatePreview || forumPostButton.disabled) throw new Error('Please wait before trying again.');
  const body = { ...change, author: localPlayerName };
  let warning;
  forumPostButton.disabled = forumClearButton.disabled = true;
  try {
    await waitForPublicData();
    if (!change.id && !canPostDiscussion()) throw new Error(discussionReadOnlyMessage());
    if (apiAvailable) {
      const action = change.id ? 'forum/delete-reply' : 'forum/reply';
      adoptPublicState(await requestPublicApi(action, { method: 'POST', body }));
      if (change.id) {
        const copies = loadLocalForumThreads();
        const copy = copies.find(t => t.id === change.threadId);
        if (copy) {
          const local = deleteComment(copy.replies, change, c => getUserKey(c.author) === getUserKey(body.author));
          if (local.comments) {
            copy.replies = local.comments;
            try {
              saveForumThreads(copies);
            } catch {
              warning = 'Deleted on the server. Could not clear the offline copy.';
            }
          }
        }
      }
    } else {
      const threads = loadForumThreads();
      const thread = threads.find(t => t.id === change.threadId);
      if (!thread) throw new Error('This thread is no longer available.');
      const result = deleteComment(thread.replies, change, c => canDeleteForumReply(thread.id, c));
      if (result.error) throw new Error(result.error);
      thread.replies = result.comments;
      saveForumThreads(threads);
    }
    return { updated: loadForumThreads(), warning };
  } finally {
    forumPostButton.disabled = forumClearButton.disabled = false;
  }
}

async function postForumThread() {
  if (!canPostDiscussion() || forumPostButton.disabled) return;
  const title = forumTitleInput.value.trim().replace(/\s+/g, ' ').slice(0, 48);
  const body = forumBodyInput.value.trim().replace(/\s+/g, ' ').slice(0, 220);
  if (!title || !body) {
    setForumStatus('Type a title and post first.', 'error');
    return;
  }

  const controls = [forumPostButton, forumClearButton, forumTitleInput, forumBodyInput];
  for (const control of controls) control.disabled = true;
  try {
    const post = { author: localPlayerName, title, body };
    adoptPublicState(await requestPublicApi('forum', { method: 'POST', body: post }));
    forumTitleInput.value = '';
    forumBodyInput.value = '';
    renderForumThreads();
    setForumStatus('Thread posted publicly.', 'success');
  } catch (error) {
    setForumStatus(error.message || 'Could not post this thread.', 'error');
  } finally {
    for (const control of controls) control.disabled = false;
  }
}

function clearForumThreads() {
  if (apiAvailable || privatePreview) return;
  if (!window.confirm('Clear the threads and replies saved in this browser?')) return;
  try {
    saveForumThreads([]);
  } catch (error) {
    setForumStatus(error.message, 'error');
    return;
  }
  forumView.reset();
  renderForumThreads();
  setForumStatus('Local forum threads cleared.', 'success');
}

function loadForumThreads() {
  if (apiAvailable) {
    return publicData.forumThreads;
  }

  const localThreads = loadLocalForumThreads();
  return localThreads.length ? localThreads : normalizeForumThreads(getDefaultForumThreads());
}

function loadLocalForumThreads() {
  try {
    return normalizeForumThreads(JSON.parse(localStorage.getItem(forumStorageKey)));
  } catch {
    return [];
  }
}

function saveForumThreads(threads) {
  try {
    localStorage.setItem(forumStorageKey, JSON.stringify(normalizeForumThreads(threads)));
  } catch {
    throw new Error('Could not save forum threads in this browser.');
  }
}

function getDefaultForumThreads() {
  return [
    {
      id: 'doors',
      title: 'House doors are working',
      body: 'Try walking up to a door and pressing F, or X Button on controller.',
      author: 'Objexx',
      createdAt: Date.parse('2013-06-11T00:59:40.847Z'),
    },
    {
      id: 'marker',
      title: 'Marker sightings thread',
      body: 'Post here if Marker looks strange in the test place.',
      author: 'Objexx',
      createdAt: Date.parse('2013-06-11T00:14:40.847Z'),
    },
  ];
}

function setForumStatus(message, type) {
  if (!forumStatus) return;

  forumStatus.textContent = message;
  forumStatus.dataset.type = type;
}

function renderNewsList(activeId = newsPosts[0].id) {
  if (!newsList) return;

  newsList.replaceChildren();
  for (const post of newsPosts) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const date = document.createElement('span');

    button.type = 'button';
    button.textContent = post.title;
    button.classList.toggle('active', post.id === activeId);
    button.addEventListener('click', () => showNewsPost(post.id));
    date.textContent = newsDateline(post);
    item.append(button, date);
    newsList.append(item);
  }
}

function showNewsPost(newsId) {
  const post = newsPosts.find((item) => item.id === newsId) || newsPosts[0];

  renderNewsList(post.id);
  newsArticleTitle.textContent = post.title;
  newsArticleDate.textContent = newsDateline(post);
  newsArticleBody.textContent = post.body;
  if (newsArticleTitle.getBoundingClientRect().top < 0) {
    newsArticleTitle.scrollIntoView({ block: 'start' });
  }
}

function getDefaultProfile(username = localPlayerName) {
  const cleanUsername = sanitizeUsername(username || 'Guest') || 'Guest';
  const displayName = cleanUsername && cleanUsername !== 'You' ? cleanUsername : 'Guest';

  return {
    username: cleanUsername,
    displayName,
    tagline: 'Objects have started acting strange.',
    about: 'This Objexx page has not been edited yet.',
    object: 'Pen',
    color: 'Classic Blue',
    updatedAt: Date.now(),
  };
}

function loadProfile(username = localPlayerName) {
  const defaults = getDefaultProfile(username);
  const person = publicData.people.find((item) => getUserKey(item.username) === getUserKey(username));
  const saved = loadLocalProfile(username);

  if (person?.profile) {
    const publicProfile = normalizeProfile({ ...defaults, ...person.profile, username: person.username }, person.username);

    if (
      isCurrentUser(username) &&
      saved &&
      isEditedProfile(saved, username) &&
      (isDefaultProfile(publicProfile, username) || (saved.updatedAt || 0) >= (publicProfile.updatedAt || 0))
    ) {
      return normalizeProfile({ ...defaults, ...saved, username: person.username }, person.username);
    }

    return publicProfile;
  }

  return saved ? normalizeProfile({ ...defaults, ...saved }, username) : defaults;
}

function loadLocalProfile(username = localPlayerName) {
  try {
    return JSON.parse(localStorage.getItem(getProfileStorageKey(username)));
  } catch {
    return null;
  }
}

function normalizeProfile(profile, username = localPlayerName) {
  const defaults = getDefaultProfile(username);

  return {
    ...defaults,
    ...profile,
    object: favoriteObjects.includes(profile?.object) ? profile.object : defaults.object,
  };
}

async function saveProfile(profile, username = localPlayerName) {
  const cleanUsername = sanitizeUsername(username || localPlayerName);
  const profileToSave = normalizeProfile({ ...profile, username: cleanUsername }, cleanUsername);

  try {
    localStorage.setItem(getProfileStorageKey(cleanUsername), JSON.stringify(profileToSave));
  } catch {
    setProfileStatus('Could not save this page in your browser.', 'error');
  }

  await waitForPublicData();

  if (!apiAvailable || !isRealPlayer(cleanUsername)) {
    return 'local';
  }

  try {
    const payload = await requestPublicApi('profile', {
      method: 'POST',
      body: { username: cleanUsername, profile: profileToSave },
    });
    adoptPublicState(payload.state);
    return 'public';
  } catch (error) {
    setProfileStatus(error.message || 'Could not save this page publicly.', 'error');
    return 'error';
  }
}

function getProfileStorageKey(username = localPlayerName) {
  return `${profileStoragePrefix}${sanitizeUsername(username || 'You').toLowerCase()}`;
}

function populateProfileEditor(profile) {
  profileDisplayNameInput.value = profile.displayName;
  profileTaglineInput.value = profile.tagline;
  profileAboutInput.value = profile.about;
  profileObjectSelect.value = profile.object;
  profileColorSelect.value = profile.color;
  updateProfilePreview(profile);
}

function readProfileEditor() {
  return {
    displayName: profileDisplayNameInput.value.trim().replace(/\s+/g, ' ').slice(0, 20),
    tagline: profileTaglineInput.value.trim().replace(/\s+/g, ' ').slice(0, 64),
    about: profileAboutInput.value.trim().replace(/\s+/g, ' ').slice(0, 240),
    object: favoriteObjects.includes(profileObjectSelect.value) ? profileObjectSelect.value : 'Pen',
    color: profileColorSelect.value,
    updatedAt: Date.now(),
  };
}

async function saveProfileFromEditor() {
  const profile = readProfileEditor();

  if (!profile.displayName) {
    setProfileStatus('Display Name cannot be blank.', 'error');
    return;
  }

  if (!profile.tagline) {
    profile.tagline = 'Objects have started acting strange.';
  }

  if (!profile.about) {
    profile.about = 'This Objexx page has not been edited yet.';
  }

  const saveResult = await saveProfile(profile);
  populateProfileEditor(profile);
  renderPeopleDirectory();
  refreshVisibleProfileViews();

  if (saveResult === 'error') {
    setProfileStatus('Saved locally, but the public page did not update.', 'error');
    return;
  }

  setProfileStatus(
    saveResult === 'public' ? 'Your public Objexx page was saved.' : 'Your Objexx page was saved locally.',
    'success',
  );
}

function resetProfileEditor() {
  populateProfileEditor(loadProfile());
  setProfileStatus('Changes were reset.', 'neutral');
}

function updateProfilePreviewFromEditor() {
  updateProfilePreview(readProfileEditor());
}

function updateProfilePreview(profile) {
  const stats = getRelationshipStats(localPlayerName);

  profilePreviewName.textContent = profile.displayName || 'Guest';
  profilePreviewTagline.textContent = profile.tagline || 'Objects have started acting strange.';
  profilePreviewAbout.textContent = profile.about || 'This Objexx page has not been edited yet.';
  profilePreviewObject.textContent = profile.object || 'Pen';
  profilePreviewColor.textContent = profile.color || 'Classic Blue';
  profilePreviewFollowers.textContent = stats.followers;
  profilePreviewFollowing.textContent = stats.following;
  setAvatarImage(profileAvatarImage, profile.object, profile.displayName || localPlayerName || 'Guest');
  myObjexxPage.dataset.color = getProfileColorSlug(profile.color);
}

function setAvatarImage(image, favoriteObject, displayName = 'Objexx') {
  if (!image) return;

  const objectName = favoriteObjects.includes(favoriteObject) ? favoriteObject : 'Pen';
  const character = characters[objectName.toLowerCase()] || characters.pen;

  image.src = character.previewSrc;
  image.alt = `${displayName} ${objectName} avatar`;
  image.dataset.favoriteObject = character.id;
}

function getProfileColorSlug(color) {
  return color.toLowerCase().replace(/\s+/g, '-');
}

function isCurrentUser(username) {
  return getUserKey(username) === getUserKey(localPlayerName);
}

function isEditedProfile(profile, username = localPlayerName) {
  return !isDefaultProfile(profile, username);
}

function isDefaultProfile(profile, username = localPlayerName) {
  const defaults = getDefaultProfile(username);

  return (
    String(profile?.displayName || '') === defaults.displayName &&
    String(profile?.tagline || '') === defaults.tagline &&
    String(profile?.about || '') === defaults.about &&
    String(profile?.object || '') === defaults.object &&
    String(profile?.color || '') === defaults.color
  );
}

function setProfileStatus(message, type) {
  if (!profileStatus) return;

  profileStatus.textContent = message;
  profileStatus.dataset.type = type;
}

function setCommentBusy(busy) {
  for (const control of [commentPostButton, commentTextInput, commentScopeSelect, commentCancel]) {
    control.disabled = busy;
  }
}

async function postComment() {
  if (!canPostDiscussion() || commentPostButton.disabled) return;
  const text = commentTextInput.value.trim().replace(/\s+/g, ' ').slice(0, 180);
  if (!text) {
    setCommentsStatus(commentTarget ? 'Type a reply first.' : 'Type a comment first.', 'error');
    return;
  }

  if (isCommentJingleTrigger(text)) {
    commentDrafts.delete(commentDraftKey(commentsScope, commentTarget?.id));
    commentTextInput.value = '';
    playCommentJingle();
    return;
  }

  const body = { author: localPlayerName, text, scope: commentsScope, parentId: commentTarget?.id ?? null };
  setCommentBusy(true);
  try {
    adoptPublicState(await requestPublicApi('comments', { method: 'POST', body }));
    commentDrafts.delete(commentDraftKey(body.scope, body.parentId));
    if (body.scope === commentsScope && (commentTarget?.id ?? null) === body.parentId) {
      selectCommentTarget(null);
      const item = body.parentId ? 'Reply' : 'Comment';
      setCommentsStatus(item + ' posted publicly.', 'success');
    }
    renderComments();
    if (!commentsPage.hidden && body.scope === commentsScope) {
      const latest = loadComments().find(c => c.scope === body.scope && c.parentId === body.parentId
        && c.text === text && canDeleteComment(c));
      if (latest) commentsList.querySelector('[data-comment-id="' + CSS.escape(latest.id) + '"] > .comment-body')
        ?.scrollIntoView({ block: 'nearest' });
    }
  } catch (error) {
    setCommentsStatus(error.message || 'Could not post this comment.', 'error');
  } finally {
    setCommentBusy(false);
  }
}

function canDeleteComment(comment) {
  if (comment.deleted) return false;
  if (apiAvailable) return publicData.ownCommentIds.has(comment.id);
  return getUserKey(comment.author) === getUserKey(localPlayerName);
}

function discussionAuthor(comment, threadId) {
  if (isRealPlayer(comment.author)) return comment.author;
  const mine = threadId ? canDeleteForumReply(threadId, comment) : canDeleteComment(comment);
  return mine ? 'You' : 'Guest';
}

async function removeComment(comment) {
  if (privatePreview || commentPostButton.disabled || !canDeleteComment(comment)) return;
  const kind = comment.parentId ? 'reply' : 'comment';
  if (!window.confirm('Delete this ' + kind + '? Any replies will stay.')) return;

  const target = { id: comment.id, scope: comment.scope };
  setCommentBusy(true);
  try {
    await waitForPublicData();
    if (apiAvailable) {
      adoptPublicState(await requestPublicApi('comments/delete', { method: 'POST', body: target }));
      // Also remove any pre-migration copy kept for offline use.
      const local = deleteComment(loadLocalComments(), target, c => c.author === comment.author);
      if (local.comments) {
        try {
          localStorage.setItem(commentsStorageKey, JSON.stringify(local.comments));
        } catch {
          renderComments();
          setCommentsStatus('Deleted on the server. Could not clear the offline copy.', 'error');
          return;
        }
      }
    } else {
      const result = deleteComment(loadComments(), target, canDeleteComment);
      if (result.error) throw new Error(result.error);
      saveComments(result.comments);
    }
    renderComments();
    setCommentsStatus(kind === 'reply' ? 'Reply deleted.' : 'Comment deleted.', 'success');
  } catch (error) {
    setCommentsStatus(error.message || 'Could not delete this ' + kind + '.', 'error');
  } finally {
    setCommentBusy(false);
  }
}

function isCommentJingleTrigger(text) {
  return text.toLowerCase() === 'jingle 12';
}

function playCommentJingle() {
  if (!settings.musicEnabled) {
    stopCommentJingle(true);
    setCommentsStatus('Music is off.', 'neutral');
    return;
  }

  commentJingleActive = true;
  stopPageMusic();

  try {
    commentJingle.pause();
    commentJingle.currentTime = 0;
  } catch {
    // Keep the secret trigger reliable even if the audio element is not ready to seek yet.
  }

  const playRequest = commentJingle.play();
  setCommentsStatus('Jingle 12.', 'success');

  if (playRequest) {
    playRequest
      .then(() => {
        if (!commentJingleActive || !settings.musicEnabled) {
          debugState.commentJinglePlaying = false;
          return;
        }
        debugState.commentJinglePlaying = true;
        debugState.commentJingleError = '';
      })
      .catch((error) => {
        commentJingleActive = false;
        debugState.commentJinglePlaying = false;
        debugState.commentJingleError = error.message;
        playPageMusic();
        setCommentsStatus('Jingle 12 could not play.', 'error');
      });
  } else {
    debugState.commentJinglePlaying = true;
    debugState.commentJingleError = '';
  }
}

function stopCommentJingle(reset = false) {
  commentJingleActive = false;
  commentJingle.pause();

  if (reset) {
    try {
      commentJingle.currentTime = 0;
    } catch {
      // Some browsers can reject seeking before the audio metadata is ready.
    }
  }

  debugState.commentJinglePlaying = false;
}

function renderComments() {
  updateCommentComposer();
  if (commentTarget && !canPostDiscussion()) selectCommentTarget(null);
  const comments = loadComments();
  if (commentTarget && !comments.some(c => c.id === commentTarget.id && !c.deleted)) {
    selectCommentTarget(null);
    setCommentsStatus('The comment you were replying to was removed.', 'neutral');
  }
  const heading = document.querySelector('#comments-heading');
  heading.textContent = commentScopeSelect.selectedOptions[0].textContent + ' Comments';
  debugState.commentsCount = comments.filter(c => c.scope === commentsScope && !c.deleted).length;
  renderCommentThreads(commentsList, comments, commentsScope);
}

function renderCommentThreads(container, comments, scope, actions) {
  const threads = commentThreads(comments, scope);
  container.replaceChildren();
  if (!threads.length) {
    const empty = document.createElement('li');
    empty.className = 'comments-empty';
    empty.textContent = 'No comments yet.';
    container.append(empty);
    return;
  }

  for (const { root, replies } of threads) {
    const item = commentItem(root, null, actions?.(root));
    if (replies.length) {
      const list = document.createElement('ol');
      list.className = 'comment-replies';
      for (const { comment, parent } of replies) list.append(commentItem(comment, parent, actions?.(comment)));
      item.append(list);
    }
    container.append(item);
  }
}

// A new video commenter may have registered since we last loaded People.
function videoProfile(author) {
  if (!isRealPlayer(author)) return null;
  return async () => {
    if (attachmentPlayer.open) attachmentPlayer.close();
    if (!getPerson(author)) await refreshPublicData();
    showPublicProfile(author);
  };
}

function discussionAuthorNode(author, profile) {
  if (!isRealPlayer(author) || (!profile && !getPerson(author))) return document.createTextNode(author);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'comment-author-button';
  button.textContent = author;
  button.addEventListener('click', profile ?? (() => showPublicProfile(author)));
  return button;
}

function commentItem(comment, parent, actions = null) {
  const forum = actions?.threadId ? actions : null;
  const item = document.createElement('li');
  if (comment.deleted) {
    item.className = 'comment-deleted';
    item.textContent = parent || forum ? 'Reply deleted.' : 'Comment deleted.';
    return item;
  }
  const meta = document.createElement('div');
  const time = document.createElement('span');
  const body = document.createElement('p');

  meta.className = 'comment-meta';
  time.textContent = formatCommentTime(comment.createdAt);
  body.className = 'comment-body';
  body.textContent = comment.text;
  item.dataset.commentId = comment.id;
  const author = discussionAuthor(comment, forum?.threadId);
  meta.append(discussionAuthorNode(author, actions?.profile), time);
  item.append(meta);
  if (parent) {
    const reference = document.createElement(parent.deleted ? 'div' : 'button');
    reference.className = 'comment-reply-to';
    const excerpt = parent.text.length > 56 ? parent.text.slice(0, 55) + '…' : parent.text;
    reference.textContent = parent.deleted
      ? 'In reply to a deleted comment'
      : 'In reply to ' + discussionAuthor(parent, forum?.threadId) + (forum || parent.parentId ? ' · “' + excerpt + '”' : '');
    if (!parent.deleted) enableParentJump(reference, parent.id);
    item.append(reference);
  }
  item.append(body);
  if (actions?.canReply ?? canPostDiscussion()) {
    const reply = document.createElement('button');
    reply.type = 'button';
    reply.className = forum ? 'forum-reply' : 'comment-reply';
    reply.textContent = 'Reply';
    reply.setAttribute('aria-label', 'Reply to ' + author);
    reply.addEventListener('click', () => {
      if (actions) return actions.reply();
      if (!commentPostButton.disabled && commentTarget?.id !== comment.id) selectCommentTarget(comment);
    });
    item.append(reply);
  }
  if (actions?.canDelete ?? (forum ? canDeleteForumReply(forum.threadId, comment) : canDeleteComment(comment))) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'comment-delete';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', forum || comment.parentId ? 'Delete your reply' : 'Delete your comment');
    remove.addEventListener('click', actions?.remove ?? (() => removeComment(comment)));
    item.append(remove);
  }
  return item;
}

function loadComments() {
  return apiAvailable ? publicData.comments : loadLocalComments();
}

function loadLocalComments() {
  try {
    return recentComments(JSON.parse(localStorage.getItem(commentsStorageKey)));
  } catch {
    return [];
  }
}

function saveComments(comments) {
  try {
    localStorage.setItem(commentsStorageKey, JSON.stringify(comments));
  } catch {
    throw new Error('Could not save comments in this browser.');
  }
  publicData.comments = comments;
}

function setCommentsStatus(message, type) {
  if (!commentsStatus) return;

  commentsStatus.textContent = message;
  commentsStatus.dataset.type = type;
}

function populateMessageRecipients() {
  if (!messageRecipientSelect) return;

  const selected = messageRecipientSelect.value;
  const localKey = getUserKey(localPlayerName);
  const recipients = getPeople()
    .filter((person) => getUserKey(person.username) !== localKey)
    .sort((a, b) => a.username.localeCompare(b.username));

  messageRecipientSelect.replaceChildren();

  if (!recipients.length) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'No members yet';
    messageRecipientSelect.append(option);
    messageRecipientSelect.disabled = true;
    return;
  }

  messageRecipientSelect.disabled = false;

  for (const person of recipients) {
    const profile = person.profile || getDefaultProfile(person.username);
    const option = document.createElement('option');
    option.value = person.username;
    option.textContent = `${profile.displayName || person.username} (@${person.username})`;
    messageRecipientSelect.append(option);
  }

  if (recipients.some((person) => person.username === selected)) {
    messageRecipientSelect.value = selected;
  }
}

async function refreshMessages() {
  if (!isRealPlayer(localPlayerName)) {
    accountMessages = [];
    debugState.messagesCount = 0;
    return false;
  }

  await waitForPublicData();

  if (apiAvailable) {
    try {
      const payload = await requestMessagesForUser(localPlayerName);
      accountMessages = normalizeMessages(payload.messages);
      debugState.messagesCount = accountMessages.length;
      return true;
    } catch (error) {
      apiAvailable = false;
      debugState.apiAvailable = false;
      console.info('Objexx messages API unavailable; using browser storage.', error);
    }
  }

  accountMessages = getMessagesForUser(loadLocalMessages(), localPlayerName);
  debugState.messagesCount = accountMessages.length;
  return false;
}

async function requestMessagesForUser(username) {
  const params = new URLSearchParams({ username: sanitizeUsername(username) });
  const response = await fetch(`${apiBase}/messages?${params}`, {
    headers: {
      Accept: 'application/json',
    },
  });
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error('Objexx messages server is not running.');
  }

  const payload = await response.json();

  if (!response.ok || payload.error) {
    throw new Error(payload.error || 'Objexx messages request failed.');
  }

  return payload;
}

async function sendMessageFromComposer() {
  const to = sanitizeUsername(messageRecipientSelect?.value);
  const subject = String(messageSubjectInput?.value ?? '').trim().replace(/\s+/g, ' ').slice(0, 48);
  const body = String(messageBodyInput?.value ?? '').trim().replace(/\s+/g, ' ').slice(0, 220);

  if (!isRealPlayer(localPlayerName)) {
    setMessagesStatus('Register or login before sending messages.', 'error');
    return;
  }

  if (!to) {
    setMessagesStatus('Pick a member to message first.', 'error');
    return;
  }

  if (getUserKey(to) === getUserKey(localPlayerName)) {
    setMessagesStatus('You cannot message yourself.', 'error');
    return;
  }

  if (!subject || !body) {
    setMessagesStatus('Type a subject and message first.', 'error');
    return;
  }

  await waitForPublicData();

  if (apiAvailable) {
    try {
      const payload = await requestPublicApi('messages', {
        method: 'POST',
        body: {
          from: localPlayerName,
          to,
          subject,
          body,
        },
      });
      accountMessages = normalizeMessages(payload.messages);
      clearMessageComposer();
      renderMessages();
      setMessagesStatus(`Message sent to ${to}.`, 'success');
      return;
    } catch (error) {
      setMessagesStatus(error.message || 'Could not send message.', 'error');
      return;
    }
  }

  const target = getPerson(to);
  if (!target) {
    setMessagesStatus('That member does not exist in this browser.', 'error');
    return;
  }

  const messages = loadLocalMessages();
  messages.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    from: sanitizeUsername(localPlayerName),
    to: target.username,
    subject,
    body,
    createdAt: Date.now(),
  });
  saveLocalMessages(messages.slice(0, messagesLimit));
  accountMessages = getMessagesForUser(messages, localPlayerName);
  clearMessageComposer();
  renderMessages();
  setMessagesStatus(`Message saved for ${target.username} in this browser.`, 'success');
}

function clearMessageComposer() {
  if (messageSubjectInput) messageSubjectInput.value = '';
  if (messageBodyInput) messageBodyInput.value = '';
}

function renderMessages() {
  if (!messagesInboxList || !messagesSentList) return;

  const localKey = getUserKey(localPlayerName);
  const inbox = accountMessages
    .filter((message) => getUserKey(message.to) === localKey)
    .sort((a, b) => b.createdAt - a.createdAt);
  const sent = accountMessages
    .filter((message) => getUserKey(message.from) === localKey)
    .sort((a, b) => b.createdAt - a.createdAt);

  renderMessageList(messagesInboxList, inbox, 'No messages yet.');
  renderMessageList(messagesSentList, sent, 'No sent messages yet.');
  debugState.messagesCount = accountMessages.length;
}

function renderMessageList(list, messages, emptyText) {
  list.replaceChildren();

  if (!isRealPlayer(localPlayerName)) {
    const empty = document.createElement('li');
    empty.className = 'comments-empty';
    empty.textContent = 'Login or register to use messages.';
    list.append(empty);
    return;
  }

  if (!messages.length) {
    const empty = document.createElement('li');
    empty.className = 'comments-empty';
    empty.textContent = emptyText;
    list.append(empty);
    return;
  }

  for (const message of messages) {
    list.append(createMessageItem(message));
  }
}

function createMessageItem(message) {
  const item = document.createElement('li');
  const title = document.createElement('h2');
  const meta = document.createElement('span');
  const body = document.createElement('p');

  item.className = 'message-item';
  title.textContent = message.subject || '(No Subject)';
  meta.textContent = `From ${message.from} to ${message.to} - ${formatCommentTime(message.createdAt)}`;
  body.textContent = message.body;
  item.append(title, meta, body);
  return item;
}

function normalizeMessages(messages) {
  return Array.isArray(messages)
    ? messages.map(normalizeMessage).filter(Boolean).slice(0, messagesLimit)
    : [];
}

function normalizeMessage(message) {
  const from = sanitizeUsername(message?.from);
  const to = sanitizeUsername(message?.to);
  const subject = String(message?.subject ?? '').trim().replace(/\s+/g, ' ').slice(0, 48);
  const body = String(message?.body ?? '').trim().replace(/\s+/g, ' ').slice(0, 220);

  if (!from || !to || !subject || !body) return null;

  return {
    id: String(message?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    from,
    to,
    subject,
    body,
    createdAt: Number(message?.createdAt) || Date.now(),
  };
}

function getMessagesForUser(messages, username) {
  const key = getUserKey(username);
  return normalizeMessages(messages)
    .filter((message) => getUserKey(message.from) === key || getUserKey(message.to) === key)
    .sort((a, b) => b.createdAt - a.createdAt);
}

function loadLocalMessages() {
  try {
    return JSON.parse(localStorage.getItem(messagesStorageKey)) ?? [];
  } catch {
    return [];
  }
}

function saveLocalMessages(messages) {
  try {
    localStorage.setItem(messagesStorageKey, JSON.stringify(normalizeMessages(messages)));
  } catch {
    setMessagesStatus('Could not save messages in this browser.', 'error');
  }
}

function setMessagesStatus(message, type) {
  if (!messagesStatus) return;

  messagesStatus.textContent = message;
  messagesStatus.dataset.type = type;
}

function createEmptyPublicData() {
  return {
    sessionUsername: null,
    people: [],
    comments: [],
    ownCommentIds: new Set(),
    forumThreads: [],
    ownForumReplyIds: new Set(),
    follows: {},
  };
}

async function initializePublicData() {
  try {
    const migrationData = collectLocalPublicData();

    if (hasMigrationData(migrationData)) {
      const migrated = await requestPublicApi('migrate', {
        method: 'POST',
        body: migrationData,
      });
      adoptPublicState(migrated);
    } else {
      await refreshPublicData();
    }
  } catch (error) {
    apiAvailable = false;
    debugState.apiAvailable = false;
    updateHomeStats();
    console.info('Objexx public account API unavailable; using browser storage.', error);
  }

  return publicData;
}

async function waitForPublicData() {
  try {
    await publicDataReady;
  } catch {
    // The startup path already switches to browser storage when the API is unavailable.
  }
}

async function refreshPublicData() {
  const before = publicData;
  try {
    const state = await requestPublicApi('state');
    // A successful post or login during the request already gave us fresh data.
    if (before === publicData) {
      adoptPublicState(state);
      if ((publicData.sessionUsername || 'You') !== localPlayerName) initializeAuth();
    }
    return true;
  } catch (error) {
    if (before !== publicData) return true;
    // Don't turn a temporary network error into an offline edit of a shared post.
    console.info('Could not refresh the public account data.', error);
    return false;
  }
}

async function syncPublicDataIntoVisibleViews() {
  if (!document.body.classList.contains('home-active')) {
    return;
  }

  await waitForPublicData();

  if (!apiAvailable) {
    return;
  }

  const refreshed = await refreshPublicData();
  if (!refreshed) return;

  renderPeopleDirectory();
  refreshVisibleProfileViews();

  if (!friendsPage.hidden) {
    renderFriendsPage();
  }

  if (!commentsPage.hidden) {
    renderComments();
  }

  if (!forumPage.hidden) {
    renderForumThreads();
  }

  if (!messagesPage.hidden) {
    populateMessageRecipients();
    await refreshMessages();
    renderMessages();
  }
}

async function requestPublicApi(action, options = {}) {
  const fetchOptions = {
    method: options.method || 'GET',
    headers: {
      Accept: 'application/json',
    },
  };

  if (options.body !== undefined) {
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(options.body);
  }

  const response = await fetch(`${apiBase}/${action}`, fetchOptions);
  const contentType = response.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    throw new Error('Objexx public account server is not running.');
  }

  const payload = await response.json();

  if (!response.ok || payload.error) {
    throw new Error(payload.error || 'Objexx public account request failed.');
  }

  return payload;
}

function adoptPublicState(payload) {
  const state = payload?.state || payload;
  publicData = normalizePublicData(state);
  apiAvailable = true;
  debugState.apiAvailable = true;
  debugState.publicAccountsCount = publicData.people.length;
  updateHomeStats();
}

function normalizePublicData(state) {
  const next = createEmptyPublicData();

  if (Array.isArray(state?.people)) {
    next.people = state.people
      .map(normalizePerson)
      .filter(Boolean)
      .sort((a, b) => a.username.localeCompare(b.username));
  }

  // Never grant posting access from the browser's saved name or offline accounts.
  if (isRealPlayer(state?.sessionUsername) && next.people.some(
    person => !person.archived && person.username === state.sessionUsername,
  )) next.sessionUsername = state.sessionUsername;

  if (Array.isArray(state?.comments)) {
    next.comments = recentComments(state.comments);
    next.ownCommentIds = new Set(state.ownCommentIds || []);
  }

  if (Array.isArray(state?.forumThreads)) {
    next.forumThreads = normalizeForumThreads(state.forumThreads);
    next.ownForumReplyIds = new Set(state.ownForumReplyIds || []);
  }

  if (state?.follows && typeof state.follows === 'object') {
    next.follows = Object.fromEntries(
      Object.entries(state.follows).map(([follower, targets]) => [
        getUserKey(follower),
        Array.isArray(targets) ? targets.map(getUserKey).filter(Boolean) : [],
      ]),
    );
  }

  return next;
}

function normalizePerson(person) {
  const username = sanitizeUsername(person?.username);
  if (!username) return null;

  return {
    username,
    archived: person.archived === true,
    createdAt: Number(person.createdAt) || Date.now(),
    profile: { ...getDefaultProfile(username), ...(person.profile || {}), username },
    followersCount: Number(person.followersCount) || 0,
    followingCount: Number(person.followingCount) || 0,
  };
}

function collectLocalPublicData() {
  const profiles = {};

  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith(profileStoragePrefix)) continue;

      const username = key.slice(profileStoragePrefix.length);
      const profile = JSON.parse(localStorage.getItem(key));
      profiles[username] = { ...profile, username: profile?.username || username };
    }
  } catch {
    // Bad old profile data should not block public account startup.
  }

  return {
    accounts: loadAccounts(),
    sessionUsername: loadSession()?.username,
    profiles,
    follows: loadLocalFollows(),
    comments: loadLocalComments(),
    forumThreads: loadLocalForumThreads(),
    messages: loadLocalMessages(),
  };
}

function hasMigrationData(data) {
  return (
    Object.keys(data.accounts || {}).length > 0 ||
    Object.keys(data.profiles || {}).length > 0 ||
    Object.keys(data.follows || {}).length > 0 ||
    (Array.isArray(data.comments) && data.comments.length > 0) ||
    (Array.isArray(data.forumThreads) && data.forumThreads.length > 0) ||
    (Array.isArray(data.messages) && data.messages.length > 0)
  );
}

function getPeople() {
  if (publicData.people.length) {
    return publicData.people;
  }

  return Object.values(loadAccounts())
    .map((account) => {
      const username = sanitizeUsername(account.username);
      if (!username) return null;

      const profile = loadProfile(username);
      const stats = getRelationshipStatsFromFollows(username, loadLocalFollows());

      return {
        username,
        createdAt: Number(account.createdAt) || Date.now(),
        profile,
        followersCount: stats.followers,
        followingCount: stats.following,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.username.localeCompare(b.username));
}

function getPerson(username) {
  const key = getUserKey(username);
  if (!key) return null;

  return getPeople().find((person) => getUserKey(person.username) === key) || null;
}

function renderPeopleDirectory() {
  if (!peopleList) return;

  const query = (peopleSearchInput?.value || '').trim().toLowerCase();
  const people = getPeople().filter((person) => {
    const profile = person.profile || getDefaultProfile(person.username);
    return (
      person.username.toLowerCase().includes(query) ||
      (profile.displayName || '').toLowerCase().includes(query)
    );
  });

  updateHomeStats();
  peopleList.replaceChildren();

  if (!people.length) {
    const empty = document.createElement('li');
    empty.className = 'comments-empty';
    empty.textContent = query ? 'No matching members.' : 'No public accounts yet. Register first.';
    peopleList.append(empty);
    return;
  }

  for (const person of people) {
    const profile = person.profile || getDefaultProfile(person.username);
    const stats = getRelationshipStats(person.username);
    const item = document.createElement('li');
    const avatar = document.createElement('div');
    const avatarImage = document.createElement('img');
    const info = document.createElement('div');
    const name = document.createElement('h2');
    const tagline = document.createElement('p');
    const meta = document.createElement('div');
    const followers = document.createElement('span');
    const following = document.createElement('span');
    const actions = document.createElement('div');
    const viewButton = document.createElement('button');
    const followButton = document.createElement('button');

    item.className = 'people-card';
    avatar.className = 'people-card-avatar';
    setAvatarImage(avatarImage, profile.object, profile.displayName || person.username);
    avatar.append(avatarImage);

    name.textContent = profile.displayName || person.username;
    tagline.textContent = profile.tagline || 'Objects have started acting strange.';
    meta.className = 'people-card-meta';
    followers.textContent = `${stats.followers} Followers`;
    following.textContent = `${stats.following} Following`;
    meta.append(followers, following);
    info.append(name, tagline, meta);

    actions.className = 'people-card-actions';
    viewButton.type = 'button';
    viewButton.textContent = 'View Page';
    viewButton.addEventListener('click', () => showPublicProfile(person.username));

    followButton.type = 'button';
    updateFollowButton(followButton, person.username);
    followButton.addEventListener('click', () => toggleFollow(person.username));
    actions.append(viewButton, followButton);

    item.append(avatar, info, actions);
    peopleList.append(item);
  }
}

function renderFriendsPage() {
  if (!friendsFollowingList || !friendsFollowersList) return;

  const localKey = getUserKey(localPlayerName);
  const follows = loadFollows();
  const peopleByKey = new Map(getPeople().map((person) => [getUserKey(person.username), person]));
  const following = (follows[localKey] || [])
    .map((targetKey) => peopleByKey.get(getUserKey(targetKey)))
    .filter(Boolean)
    .sort((a, b) => a.username.localeCompare(b.username));
  const followers = Object.entries(follows)
    .filter(([, targets]) => Array.isArray(targets) && targets.includes(localKey))
    .map(([followerKey]) => peopleByKey.get(getUserKey(followerKey)))
    .filter(Boolean)
    .sort((a, b) => a.username.localeCompare(b.username));

  if (friendsFollowersCount) {
    friendsFollowersCount.textContent = followers.length;
  }

  if (friendsFollowingCount) {
    friendsFollowingCount.textContent = following.length;
  }

  renderFriendList(
    friendsFollowingList,
    following,
    isRealPlayer(localPlayerName) ? 'You are not following anyone yet.' : 'Login or register to follow people.',
  );
  renderFriendList(
    friendsFollowersList,
    followers,
    isRealPlayer(localPlayerName) ? 'No followers yet.' : 'Login or register to see followers.',
  );
}

function renderFriendList(list, people, emptyText) {
  list.replaceChildren();

  if (!people.length) {
    const empty = document.createElement('li');
    empty.className = 'comments-empty';
    empty.textContent = emptyText;
    list.append(empty);
    return;
  }

  for (const person of people) {
    list.append(createFriendItem(person));
  }
}

function createFriendItem(person) {
  const profile = person.profile || getDefaultProfile(person.username);
  const stats = getRelationshipStats(person.username);
  const item = document.createElement('li');
  const avatar = document.createElement('div');
  const avatarImage = document.createElement('img');
  const info = document.createElement('div');
  const name = document.createElement('h2');
  const tagline = document.createElement('p');
  const meta = document.createElement('div');
  const followers = document.createElement('span');
  const following = document.createElement('span');
  const actions = document.createElement('div');
  const viewButton = document.createElement('button');
  const followButton = document.createElement('button');

  item.className = 'people-card friend-card';
  avatar.className = 'people-card-avatar';
  setAvatarImage(avatarImage, profile.object, profile.displayName || person.username);
  avatar.append(avatarImage);

  name.textContent = profile.displayName || person.username;
  tagline.textContent = profile.tagline || 'Objects have started acting strange.';
  meta.className = 'people-card-meta';
  followers.textContent = `${stats.followers} Followers`;
  following.textContent = `${stats.following} Following`;
  meta.append(followers, following);
  info.append(name, tagline, meta);

  actions.className = 'people-card-actions';
  viewButton.type = 'button';
  viewButton.textContent = 'View Page';
  viewButton.addEventListener('click', () => showPublicProfile(person.username));

  followButton.type = 'button';
  updateFollowButton(followButton, person.username);
  followButton.addEventListener('click', () => toggleFollow(person.username));
  actions.append(viewButton, followButton);

  item.append(avatar, info, actions);
  return item;
}

function renderPublicProfile(username) {
  const person = getPerson(username);
  if (!person) return;

  const profile = person.profile || getDefaultProfile(person.username);
  const stats = getRelationshipStats(person.username);

  selectedPublicUsername = person.username;
  publicProfileName.textContent = profile.displayName || person.username;
  publicProfileUsername.textContent = `@${person.username}`;
  publicProfileTagline.textContent = profile.tagline || 'Objects have started acting strange.';
  publicProfileObject.textContent = profile.object || 'Pen';
  publicProfileColor.textContent = profile.color || 'Classic Blue';
  setAvatarImage(publicProfileAvatarImage, profile.object, profile.displayName || person.username);
  publicProfileFollowers.textContent = stats.followers;
  publicProfileFollowing.textContent = stats.following;
  publicProfileCreated.textContent = formatMemberSince(person);
  publicProfileAboutText.textContent = profile.about || 'This Objexx page has not been edited yet.';
  publicProfilePage.dataset.color = getProfileColorSlug(profile.color || 'Classic Blue');
  updateFollowButton(publicFollowButton, person.username);
  setPublicProfileStatus(
    apiAvailable ? 'This is a public Objexx page.' : 'This page is from browser-only storage.',
    'neutral',
  );
}

function updateFollowButton(button, targetUsername) {
  if (!button) return;

  const targetKey = getUserKey(targetUsername);
  const localKey = getUserKey(localPlayerName);
  const canFollow = isRealPlayer(localPlayerName) && targetKey && targetKey !== localKey;

  button.disabled = !canFollow;

  if (!isRealPlayer(localPlayerName)) {
    button.textContent = 'Login First';
    return;
  }

  if (targetKey === localKey) {
    button.textContent = 'This Is You';
    return;
  }

  button.textContent = isFollowing(localPlayerName, targetUsername) ? 'Unfollow' : 'Follow';
}

async function toggleFollow(targetUsername) {
  const target = getPerson(targetUsername);

  if (!target) {
    setSocialStatus('That account is not public yet.', 'error');
    return;
  }

  if (!isRealPlayer(localPlayerName)) {
    setSocialStatus('Register or login before following people.', 'error');
    return;
  }

  const followerKey = getUserKey(localPlayerName);
  const targetKey = getUserKey(target.username);

  if (followerKey === targetKey) {
    setSocialStatus('You cannot follow yourself.', 'error');
    return;
  }

  const shouldFollow = !isFollowing(localPlayerName, target.username);
  await waitForPublicData();

  if (apiAvailable) {
    try {
      const state = await requestPublicApi('follow', {
        method: 'POST',
        body: {
          follower: localPlayerName,
          target: target.username,
          following: shouldFollow,
        },
      });
      adoptPublicState(state);
      renderPeopleDirectory();
      refreshVisibleProfileViews();
      setSocialStatus(
        shouldFollow ? `You are now following ${target.username}.` : `Unfollowed ${target.username}.`,
        'success',
      );
      return;
    } catch (error) {
      setSocialStatus(error.message || 'Could not update following.', 'error');
      return;
    }
  }

  const follows = loadLocalFollows();
  const current = new Set(follows[followerKey] || []);

  if (shouldFollow) {
    current.add(targetKey);
  } else {
    current.delete(targetKey);
  }

  follows[followerKey] = [...current];
  saveFollows(follows);
  renderPeopleDirectory();
  refreshVisibleProfileViews();
  setSocialStatus(
    shouldFollow ? `You are now following ${target.username}.` : `Unfollowed ${target.username}.`,
    'success',
  );
}

function refreshVisibleProfileViews() {
  if (!myObjexxPage.hidden) {
    populateProfileEditor(loadProfile(localPlayerName));
  }

  if (!publicProfilePage.hidden && selectedPublicUsername) {
    renderPublicProfile(selectedPublicUsername);
  }

  if (!friendsPage.hidden) {
    renderFriendsPage();
  }

  updateHomeStats();
}

function getRelationshipStats(username) {
  const key = getUserKey(username);
  const person = getPerson(username);

  if (apiAvailable && person) {
    return {
      followers: person.followersCount || 0,
      following: person.followingCount || 0,
    };
  }

  return getRelationshipStatsFromFollows(key, loadFollows());
}

function getRelationshipStatsFromFollows(username, follows) {
  const key = getUserKey(username);
  const following = Array.isArray(follows[key]) ? follows[key].length : 0;
  let followers = 0;

  for (const targets of Object.values(follows)) {
    if (Array.isArray(targets) && targets.includes(key)) {
      followers += 1;
    }
  }

  return { followers, following };
}

function isFollowing(follower, target) {
  const follows = loadFollows();
  const followerKey = getUserKey(follower);
  const targetKey = getUserKey(target);
  return Array.isArray(follows[followerKey]) && follows[followerKey].includes(targetKey);
}

function loadFollows() {
  if (apiAvailable || Object.keys(publicData.follows).length) {
    return publicData.follows;
  }

  return loadLocalFollows();
}

function loadLocalFollows() {
  try {
    return JSON.parse(localStorage.getItem(followsStorageKey)) ?? {};
  } catch {
    return {};
  }
}

function saveFollows(follows) {
  publicData.follows = follows;

  try {
    localStorage.setItem(followsStorageKey, JSON.stringify(follows));
  } catch {
    setSocialStatus('Could not save following in this browser.', 'error');
  }
}

function saveAccountLocally(username, password) {
  const accounts = loadAccounts();
  const key = getUserKey(username);
  const existing = accounts[key];

  accounts[key] = {
    username,
    password,
    createdAt: existing?.createdAt || Date.now(),
  };
  saveAccounts(accounts);
}

function setSocialStatus(message, type) {
  setPeopleStatus(message, type);
  setPublicProfileStatus(message, type);
  setFriendsStatus(message, type);
}

function setPeopleStatus(message, type) {
  if (!peopleStatus) return;

  peopleStatus.textContent = message;
  peopleStatus.dataset.type = type;
}

function setPublicProfileStatus(message, type) {
  if (!publicProfileStatus) return;

  publicProfileStatus.textContent = message;
  publicProfileStatus.dataset.type = type;
}

function setFriendsStatus(message, type) {
  if (!friendsStatus) return;

  friendsStatus.textContent = message;
  friendsStatus.dataset.type = type;
}

function updateHomeStats() {
  if (statsAccountCount) {
    statsAccountCount.textContent = getPeople().length;
  }

  debugState.publicAccountsCount = getPeople().length;
}

function formatMemberSince(person) {
  // An archived post can predate the local account that now owns it.
  let first = person.createdAt;
  function include(post) {
    if (post.author === person.username && post.createdAt < first) first = post.createdAt;
  }
  loadComments().forEach(include);
  for (const thread of loadForumThreads()) {
    include(thread);
    thread.replies.forEach(include);
  }
  return first ? siteDay(first).label : 'Today';
}

function isRealPlayer(username) {
  const key = getUserKey(username);
  return Boolean(key && key !== 'you' && key !== 'guest');
}

function getUserKey(username) {
  return sanitizeUsername(username).toLowerCase();
}

function setAuthStatus(message, type) {
  if (!authStatus) return;

  authStatus.textContent = message;
  authStatus.dataset.type = type;
}

function loadAccounts() {
  try {
    return JSON.parse(localStorage.getItem(accountStorageKey)) ?? {};
  } catch {
    return {};
  }
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(accountStorageKey, JSON.stringify(accounts));
  } catch {
    setAuthStatus('Could not save account in this browser.', 'error');
  }
}

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(sessionStorageKey));
  } catch {
    return null;
  }
}

function saveSession(username) {
  try {
    localStorage.setItem(sessionStorageKey, JSON.stringify({ username }));
  } catch {
    setAuthStatus('Could not save login in this browser.', 'error');
  }
}

function loadMusicEnabled() {
  try {
    return localStorage.getItem(musicStorageKey) !== 'off';
  } catch {
    return true;
  }
}

function saveMusicEnabled() {
  try {
    localStorage.setItem(musicStorageKey, settings.musicEnabled ? 'on' : 'off');
  } catch {
    // Music preference is nice to have; playback should still respond for this session.
  }
}

function toggleMusicEnabled() {
  setMusicEnabled(!settings.musicEnabled, { save: true });
}

function setMusicEnabled(enabled, options = {}) {
  settings.musicEnabled = Boolean(enabled);

  if (options.save) {
    saveMusicEnabled();
  }

  updateMusicToggleUi();

  if (!settings.musicEnabled) {
    stopCommentJingle(true);
    stopPageMusic();
    stopWorldMusic(false);
    return;
  }

  if (document.body.classList.contains('home-active')) {
    playPageMusic();
  } else {
    playWorldMusic(false);
  }
}

function updateMusicToggleUi() {
  for (const button of musicToggleButtons) {
    button.textContent = settings.musicEnabled ? 'Music: On' : 'Music: Off';
    button.setAttribute('aria-pressed', String(settings.musicEnabled));
  }

  debugState.musicEnabled = settings.musicEnabled;
}

function getDesiredPageMusicTrack() {
  if (activeHomeView === 'games') {
    return pageMusicTracks.games;
  }

  if (activeHomeView === 'news') {
    return pageMusicTracks.news;
  }

  return activeHomeView === 'shop' ? pageMusicTracks.shop : pageMusicTracks.default;
}

function getDesiredWorldMusicTrack() {
  if (cityVehicle.occupied) return vehicleRadio.track;
  if (isShopInteriorId(world.insideHouseId)) {
    return worldMusicTracks.shop;
  }

  return worldMusicTracks[activePlaceId] || worldMusicTracks.neighborhood;
}

function isShopInteriorId(houseId) {
  return Boolean(houseId && (shopInteriorIds.has(houseId) || String(houseId).startsWith('city-shop-')));
}

function setPageMusicTrack(track) {
  const nextTrack = track || pageMusicTracks.default;
  if (pageMusicTrack === nextTrack) return false;

  pageMusic.pause();
  pageMusicTrack = nextTrack;
  pageMusic.src = nextTrack;
  pageMusic.load();
  debugState.pageMusicTrack = pageMusicTrack;
  debugState.pageMusicPlaying = false;
  return true;
}

function setWorldMusicTrack(track) {
  const nextTrack = track || worldMusicTracks.neighborhood;
  if (worldMusicTrack === nextTrack) return false;

  worldMusic = worldPlayer.select(nextTrack);
  worldMusicTrack = nextTrack;
  debugState.worldMusicTrack = worldMusicTrack;
  debugState.musicPlaying = false;
  return true;
}

function playPageMusic(reset = false) {
  if (!settings.musicEnabled) return;
  if (commentJingleActive || attachmentPlayer.open) return;
  if (!document.body.classList.contains('home-active')) return;

  const trackChanged = setPageMusicTrack(getDesiredPageMusicTrack());
  pageMusicWanted = true;

  if (reset || trackChanged) {
    try {
      pageMusic.currentTime = 0;
    } catch {
      // Some browsers can reject seeking before the audio metadata is ready.
    }
  }

  const playRequest = pageMusic.play();

  if (playRequest) {
    playRequest
      .then(() => {
        if (!settings.musicEnabled || !pageMusicWanted || !document.body.classList.contains('home-active')) {
          pageMusic.pause();
          debugState.pageMusicPlaying = false;
          return;
        }
        debugState.pageMusicPlaying = true;
        debugState.pageMusicError = '';
      })
      .catch((error) => {
        debugState.pageMusicPlaying = false;
        debugState.pageMusicError = error.message;
        console.info('Objexx page music could not autoplay.', error);
      });
  } else {
    debugState.pageMusicPlaying = true;
    debugState.pageMusicError = '';
  }
}

function stopPageMusic(reset = false) {
  pageMusicWanted = false;
  pageMusic.pause();

  if (reset) {
    try {
      pageMusic.currentTime = 0;
    } catch {
      // Keep page switching reliable even if the audio element is not seekable yet.
    }
  }

  debugState.pageMusicPlaying = false;
}

function playWorldMusic(reset = true) {
  if (!settings.musicEnabled) return;
  if (document.body.classList.contains('home-active')) return;

  setWorldMusicTrack(getDesiredWorldMusicTrack());
  worldMusicWanted = true;

  if (reset) {
    try {
      worldMusic.currentTime = 0;
    } catch {
      // Some browsers can reject seeking before the audio metadata is ready.
    }
  }

  const audio = worldMusic;
  const playRequest = audio.play();

  if (playRequest) {
    playRequest
      .then(() => {
        if (audio !== worldMusic) return;
        if (!settings.musicEnabled || !worldMusicWanted || document.body.classList.contains('home-active')) {
          worldMusic.pause();
          debugState.musicPlaying = false;
          return;
        }
        debugState.musicPlaying = true;
        debugState.musicError = '';
      })
      .catch((error) => {
        if (audio !== worldMusic || error.name === 'AbortError') return; // Another song was selected before playback began.
        debugState.musicPlaying = false;
        debugState.musicError = error.message;
        console.info('Objexx world music could not autoplay.', error);
      });
  } else {
    debugState.musicPlaying = true;
    debugState.musicError = '';
  }
}

function stopWorldMusic(reset = true) {
  worldMusicWanted = false;
  worldMusic.pause();

  if (reset) {
    try {
      worldMusic.currentTime = 0;
    } catch {
      // Keep leaving the world reliable even if the audio element is not seekable yet.
    }
  }

  debugState.musicPlaying = false;
}

// Share a pending download between Games and the station. A cancelled
// ticket can finish loading the map without switching the player's world.
function preparePlace(id) {
  if (id !== 'yoyle' || yoyle) return;
  cityDownload ??= Promise.all([
    fetch('/assets/yoyle/city.bin').then(response => {
      if (!response.ok) throw new Error('Map download failed');
      return response.arrayBuffer();
    }),
    loadYoyleImages(),
  ]).then(([data, images]) => loadYoyleCity(data, images))
    .finally(() => { cityDownload = null; });
  return cityDownload;
}

function loadYoyleCity(data, images) {
  if (yoyle) return;
  const group = new THREE.Group();
  group.name = 'Yoyle City Exterior';
  group.visible = false;
  yoyle = createYoyleCity(group, data, images);
  yoyle.sparks = createShortCircuit(group);
  worldGroups.yoyle = group;
  worldGroups.city.parent.add(group);
  const { museum, tower, hotel } = yoyle;
  const hotelId = 'yoyle-evil-here-hotel';
  const lobby = createHotelLobby(hotel.signMap);
  hotel.lobbyId = hotelId;
  hotel.update = lobby.update;
  for (const [id, room] of [[museumId, museum], [hotelId, lobby]]) {
    interiorRooms.set(id, room.interior);
    worldGroups.interiors.add(room.interior);
    if (id === museumId) continue; // The two floors and stairwell share a movement solver.
    worldColliders.push({ mode: 'inside', houseId: id, ...room.bounds });
    for (const obstacle of room.interiorColliders) {
      worldColliders.push({ mode: 'inside', houseId: id, type: 'exhibit', ...obstacle });
    }
  }
  doorZones.push(
    { mode: 'outside', placeId: 'yoyle', action: 'enter', houseId: hotelId,
      ...hotel.entry, radius: 2.65, target: lobby.exit, enterLabel: 'Enter Evil Here Hotel' },
    { mode: 'inside', houseId: hotelId, action: 'exit', ...lobby.exit,
      radius: 2.3, target: hotel.entry, yaw: Math.PI / 2, exitLabel: 'Leave Evil Here Hotel' },
    { mode: 'outside', placeId: 'yoyle', action: 'enter', houseId: museumId,
      ...museum.entry, radius: 2.65, target: museum.exit, enterLabel: 'Enter Science Museum' },
    { mode: 'inside', houseId: museumId, action: 'exit', ...museum.exit,
      radius: 3.2, target: museum.entry,
      get exitLabel() { return museum.door.opened ? 'Leave Science Museum' : 'Open Museum Door'; } },
    { mode: 'outside', placeId: 'yoyle', action: 'lift', ...tower.entry, radius: 2.8,
      exitLabel: 'Ride up Yoyle Needy' },
    { mode: 'outside', placeId: 'yoyle', action: 'lift', ...tower.balcony, radius: 2.8,
      exitLabel: 'Return to the plaza' },
  );
  yoyle.guide = createYoyleGuide(yoyle.plan, yoyle.fleet, teleportToDestination);
  yoyle.guide.setVisible(false);
  debugState.yoyleBuildings = yoyle.buildingCount;
  debugState.worldObjects = countRenderableWorldObjects(group.parent);
}

function teleportToDestination(target, toVan) {
  if (activePlaceId !== 'yoyle' || world.insideHouseId || inLift()) return 'Open the map outside.';
  const van = cityVehicle;
  if (van.push) return 'Finish pushing the van first.';
  if (van.occupied && (van.sinking || van.rollover)) return 'Get out of the van first.';
  if (toVan && (!van.loaded || van.sinking || van.occupied)) return 'The van is unavailable.';

  // Load the other end of the trip before testing for buildings or parked
  // vehicles. Leave the current ride and player pose intact if no spot fits.
  yoyle.updateDistrict(target, van.paint);
  const point = toVan ? getCityVehicleExitPosition(scratch.vehicleExit) ?? target : target;
  const spot = teleportLanding(point, yoyle.plan, yoyle.nearby,
    van.loaded ? parkedVehicleBox() : null, player.characterId === 'liy');
  if (!spot) {
    yoyle.updateDistrict(player.root.position, van.paint);
    return 'No room here. Try a nearby pin.';
  }

  releaseGameplayInput();
  standUp(player);
  finishSwimming();
  if (van.occupied) {
    // Release the shared driver's seat at the old position. Passengers and
    // the van stay together, even when the new destination is underwater.
    exitCityVehicle({ placeBesideVan: false });
    playWorldMusic(false);
  }
  player.root.position.set(spot.x, 0, spot.z);
  player.velocity.set(0, 0, 0);
  player.groundedY = player.jumpY = player.verticalVelocity = player.walkBlend = 0;
  player.grounded = true;
  yoyle.updateDistrict(player.root.position, van.paint);
  resolvePlayerCollisions();
  const pool = inFountain(yoyle.plan.fountain, player.root.position) ? yoyle.plan.fountain : waterAt(player.root.position);
  if (pool) beginSwimming(pool);
  world.cameraSnap = true;
  updateCameraMode();
  updateDoorPrompt();
  sendMultiplayerState();
}

function inBakery() {
  if (activePlaceId !== 'yoyle' || world.insideHouseId || cityVehicle.occupied) return false;
  const b = yoyle.plan.bakery;
  const dx = player.root.position.x - b.x, dz = player.root.position.z - b.z;
  return (Math.abs(dx) < b.w / 2 && Math.abs(dz) < b.d / 2) ||
    (Math.abs(dz + 7) < 1.7 && Math.abs(dx + b.w / 2) < 1.7);
}

function inLift() {
  return yoyle?.tower.lift.active;
}

function onObservationDeck() {
  return activePlaceId === 'yoyle' && !world.insideHouseId && player.groundedY > 0;
}

function hasVan() {
  return activePlaceId === 'city' || activePlaceId === 'yoyle';
}

function moveVanToPlace(placeId) {
  const oldParking = parkedVans[activePlaceId];
  if (oldParking) {
    oldParking.position.copy(cityVehicle.root.position);
    oldParking.heading = cityVehicle.heading;
    oldParking.pink = cityVehicle.pink;
    oldParking.floating = cityVehicle.floating;
    oldParking.rollover = cityVehicle.rollover;
    oldParking.tilt = cityVehicle.root.rotation.clone();
    oldParking.cabinIndex = cityVehicle.cabinIndex;
  }
  const parking = parkedVans[placeId];
  cityVehicle.rollover = parking?.rollover ?? null;
  if (!parking) return;
  worldGroups[placeId].add(cityVehicle.root);
  cityVehicle.root.position.copy(parking.position);
  cityVehicle.cabinIndex = parking.cabinIndex ?? 0;
  cityVehicle.pink = !!parking.pink;
  cityVehicle.floating = parking.floating ?? null;
  cityVehicle.root.rotation.set(0, parking.heading, 0);
  cityVehicle.paint?.setPink(cityVehicle.pink);
  cityVehicle.heading = cityVehicle.root.rotation.y = parking.heading;
  cityVehicle.root.userData.edge = null;
  if (cityVehicle.rollover) {
    cityVehicle.root.rotation.copy(parking.tilt);
  } else if (placeId === 'yoyle' && !cityVehicle.floating) {
    supportVanAtEdge(cityVehicle.root, parking.heading, cityVehicle.pink, waterAt);
  }
  resetCityVehicleVisualState();
}

function rememberReturnPoint() {
  standUp(player, true);
  const cabin = vanInteriors?.active;
  let { x, z } = player.root.position;
  let y = player.groundedY;
  let heading = player.root.rotation.y;
  let room = world.insideHouseId;
  let { yaw, pitch } = world;
  // A moving cabin has its own coordinate system. Resume outside the van
  // at the last stop, with no seat claim or driving input carried over.
  if (cabin) {
    const van = vanPose(cabin.van);
    const exit = cabin.pink ? cabin.hatch.target :
      passengerExit(cabin.hatch, cabin.van, isClearCityVehicleExit) ?? van;
    ({ x, z } = exit);
    heading = van.heading;
    yaw = Math.atan2(x - van.x, z - van.z);
    pitch = .28;
    room = null;
    y = 0;
  } else if (cityVehicle.occupied) {
    if (cityVehicle.rollover && !cityVehicle.rollover.settled) rightVan();
    const exit = getCityVehicleExitPosition(scratch.vehicleExit);
    ({ x, z } = exit ?? cityVehicle.root.position);
    heading = cityVehicle.heading;
    y = 0;
  } else if (inLift()) {
    // A stopped lift cannot resume partway up the shaft.
    const { entry, balcony } = yoyle.tower.lift;
    ({ x, y, z } = y > balcony.y / 2 ? balcony : entry);
  }
  returnPoints.set(activePlaceId, { x, y, z, room, yaw, pitch, heading });
}

function setActivePlace(placeId = 'neighborhood') {
  cancelPush();
  releaseRemoteDriver();
  vanInteriors?.leave();
  yoyle?.tower.lift.reset();
  standUp(player);
  finishSwimming();
  recoverSunkenVan();
  if (cityVehicle.occupied) {
    exitCityVehicle({ placeBesideVan: false });
  }

  const place = places[placeId] || places.neighborhood;

  const point = returnPoints.get(place.id);
  moveVanToPlace(place.id);
  player.groundedY = point?.y ?? 0;
  activePlaceId = place.id;
  debugState.activePlaceId = place.id;
  debugState.activePlaceName = place.name;
  world.insideHouseId = point?.room ?? null;
  world.activeDoor = null;
  world.activeShop = null;
  world.activeRemoteId = null;
  world.activeVehicle = null;
  world.yaw = point?.yaw ?? place.yaw;
  world.pitch = point?.pitch ?? place.pitch;
  world.cameraSnap = true;
  player.root.position.copy(point ?? place.spawn);
  player.root.rotation.set(0, point?.heading ?? place.yaw, 0);
  player.velocity.set(0, 0, 0);
  player.jumpQueued = false;
  player.jumpY = 0;
  player.verticalVelocity = 0;
  player.grounded = true;
  if (point && !world.insideHouseId) {
    if (place.id === 'yoyle') yoyle.updateDistrict(player.root.position, cityVehicle.paint);
    // A parked van may have moved or the new avatar may be wider.
    // The next movement tick starts swimming if this point is in water.
    resolvePlayerCollisions();
  }
  debugState.position = player.root.position.toArray();
  hideBlueberrySpeech();
  updateInteriorVisibility();
  updateCameraMode();
  updateDoorPrompt();
  updateCityVehicleDebug();
  playWorldMusic(false);
}

function getActivePlace() {
  return places[activePlaceId] || places.neighborhood;
}

function enterGame(placeId = 'neighborhood') {
  effects.unlock();
  setActivePlace(placeId);
  document.body.classList.remove('home-active');
  document.body.classList.add('game-active');
  debugState.homeActive = false;
  keys.clear();
  setGameMenuOpen(false);
  setPersonalMenuOpen(false);
  setCityShopMenuOpen(false);
  stopPageMusic();
  stopCommentJingle(true);
  playWorldMusic();
  connectMultiplayer();
  resize();
}

function returnHome() {
  cancelPush();
  turboView.reset();
  rememberReturnPoint();
  yoyle?.tower.lift.reset();
  effects.stop();
  finishSwimming();
  recoverSunkenVan();
  if (cityVehicle.occupied) {
    exitCityVehicle({ placeBesideVan: false });
  }

  document.body.classList.add('home-active');
  document.body.classList.remove('game-active');
  debugState.homeActive = true;
  world.activeVehicle = null;
  yoyle?.guide.setVisible(false);
  debugState.activeVehicle = null;
  keys.clear();
  stopPlayerMotion();
  stopWorldMusic();
  disconnectMultiplayer();
  refreshPlayerCounts();
  setGameMenuOpen(false);
  setPersonalMenuOpen(false);
  setCityShopMenuOpen(false);
  chatInput.blur();
  hideBlueberrySpeech();
  updateCityVehicleDebug();
  playPageMusic();
  resize();
}

function setGameMenuOpen(open) {
  if (open) {
    setPersonalMenuOpen(false);
  }

  menuState.open = open;
  debugState.menuOpen = open;
  keys.clear();

  if (gameMenu) {
    gameMenu.hidden = !open;
  }

  if (menuButton) {
    menuButton.setAttribute('aria-expanded', String(open));
  }

  if (open) {
    selectMenuItem(Math.min(menuState.selectedIndex, menuItems.length - 1));
  }
}

function handleMenuKeyboard(event) {
  if (event.code === 'Escape') {
    setGameMenuOpen(false);
    event.preventDefault();
    return;
  }

  if (event.code === 'ArrowDown' || event.code === 'Tab') {
    selectMenuItem(menuState.selectedIndex + (event.shiftKey ? -1 : 1));
    event.preventDefault();
    return;
  }

  if (event.code === 'ArrowUp') {
    selectMenuItem(menuState.selectedIndex - 1);
    event.preventDefault();
    return;
  }

  if (event.code === 'ArrowLeft') {
    setControlMode('pc');
    event.preventDefault();
    return;
  }

  if (event.code === 'ArrowRight') {
    setControlMode('controller');
    event.preventDefault();
    return;
  }

  if (event.code === 'Enter' || event.code === 'Space') {
    activateMenuItem(menuItems[menuState.selectedIndex]);
    event.preventDefault();
  }
}

function selectMenuItem(index) {
  if (!menuItems.length) return;

  menuState.selectedIndex = (index + menuItems.length) % menuItems.length;

  for (const [itemIndex, item] of menuItems.entries()) {
    item.classList.toggle('selected', itemIndex === menuState.selectedIndex);
  }

  menuItems[menuState.selectedIndex]?.focus({ preventScroll: true });
}

function activateMenuItem(item) {
  if (!item) return;

  const controlMode = item.dataset.controlMode;
  if (controlMode) {
    setControlMode(controlMode);
    return;
  }

  if (item === effectsToggle) return effects.switchEffects();
  if (item === gameMusicToggleButton || item.dataset.musicToggle !== undefined) {
    toggleMusicEnabled();
    return;
  }

  switch (item.dataset.menuAction) {
    case 'resume':
      setGameMenuOpen(false);
      break;
    case 'home':
      returnHome();
      break;
    default:
      setGameMenuOpen(false);
      break;
  }
}

function setControlMode(mode, options = {}) {
  if (options.manual !== false) {
    settings.autoControlMode = false;
  }

  settings.controlMode = mode === 'controller' ? 'controller' : 'pc';
  debugState.controlMode = settings.controlMode;
  updateControlModeUi();
}

function updateControlModeUi() {
  for (const button of controlModeButtons) {
    button.classList.toggle('active', button.dataset.controlMode === settings.controlMode);
  }

  controlHints.replaceChildren();

  const activeHintSets = cityVehicle.occupied ? vehicleControlHintSets : player.swim ? swimControlHintSets : controlHintSets;
  const hints = [...activeHintSets[settings.controlMode]];
  if (cityVehicle.occupied && !cityVehicle.pink) {
    hints.splice(1, 0, ['Turbo boost', settings.controlMode === 'controller' ? 'Hold RT + RB' : 'Hold W + Shift']);
  }
  for (const [action, input] of hints) {
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = action;
    detail.textContent = input;
    controlHints.append(term, detail);
  }
}

function updateControllerStatus(gamepad = getActiveGamepad()) {
  gamepadState.connected = Boolean(gamepad);
  gamepadState.id = gamepad?.id ?? '';
  debugState.gamepadConnected = gamepadState.connected;
  debugState.gamepadId = gamepadState.id;

  if (!controllerStatus) return;

  controllerStatus.classList.toggle('connected', gamepadState.connected);
  controllerStatus.textContent = gamepadState.connected
    ? `Controller: ${gamepadState.id || 'Connected'}`
    : 'Controller: Not detected';
}

function connectMultiplayer() {
  if (multiplayer.socket && multiplayer.socket.readyState <= 1) return;

  clearTimeout(multiplayer.reconnectTimer);
  multiplayer.reconnectTimer = null;
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(`${protocol}//${window.location.host}/objexx-multiplayer`);
  multiplayer.socket = socket;

  socket.addEventListener('open', () => {
    if (multiplayer.socket !== socket) return;
    multiplayer.connected = true;
    debugState.multiplayerConnected = true;
    sendMultiplayerState(true);
  });

  socket.addEventListener('message', (event) => {
    if (multiplayer.socket !== socket) return;
    try {
      handleMultiplayerMessage(JSON.parse(event.data));
    } catch (error) {
      console.warn('Objexx multiplayer message failed.', error);
    }
  });

  socket.addEventListener('close', () => {
    if (multiplayer.socket !== socket) return;
    const wasConnected = multiplayer.connected;
    multiplayer.connected = false;
    multiplayer.socket = null;
    multiplayer.id = '';
    debugState.multiplayerConnected = false;
    debugState.multiplayerId = '';
    // The relay parks a disconnected driver's van. Don't drive past that
    // point offline and reclaim it automatically under a new socket ID.
    if (wasConnected && !cityVehicle.pink && (cityVehicle.occupied || cityVehicle.sinking)) {
      if (cityVehicle.occupied) exitCityVehicle({ lostClaim: true });
      recoverSunkenVan();
      releaseGameplayInput();
      addChatMessage('System', 'Connection lost. The Supervan is parked. Use the driver’s door to continue.');
    }
    clearRemotePlayers();

    if (!document.body.classList.contains('home-active')) {
      if (privatePreview) {
        multiplayer.reconnectTimer = setTimeout(checkPrivatePreviewSession, 1500);
      } else {
        multiplayer.reconnectTimer = setTimeout(connectMultiplayer, 1500);
      }
    }
  });

  socket.addEventListener('error', () => {
    socket.close();
  });
}

async function checkPrivatePreviewSession() {
  // Going home or starting a new game cancels even an in-flight check.
  const retry = multiplayer.reconnectTimer;
  try {
    const response = await fetch('/_objexx/session', {
      headers: { Accept: 'application/json' },
    });
    if (multiplayer.reconnectTimer !== retry) return;
    if (response.ok && (response.headers.get('content-type') || '').includes('application/json')) {
      connectMultiplayer();
      return;
    }
  } catch {
    if (multiplayer.reconnectTimer !== retry) return;
    multiplayer.reconnectTimer = setTimeout(checkPrivatePreviewSession, 5000);
    return;
  }

  window.location.assign('/_objexx/login');
}

function disconnectMultiplayer() {
  clearTimeout(multiplayer.reconnectTimer);
  multiplayer.reconnectTimer = null;

  if (multiplayer.socket) {
    multiplayer.socket.close();
    multiplayer.socket = null;
  }

  multiplayer.connected = false;
  multiplayer.id = '';
  debugState.multiplayerConnected = false;
  debugState.multiplayerId = '';
  clearRemotePlayers();
}

function handleMultiplayerMessage(message) {
  switch (message?.type) {
    case 'hello':
      multiplayer.id = String(message.id || '');
      debugState.multiplayerId = multiplayer.id;
      // An empty server starts a fresh game. A returning tab must see
      // the same initial parking places as a friend opening a new tab.
      for (const initial of initialVans) {
        const van = message.supervans?.find(v => v.placeId === initial.placeId);
        rides.receive(van ?? { ...initial, driverId: null, speed: 0, sinking: false }, multiplayer.id);
      }
      for (const remoteState of message.players || []) {
        upsertRemotePlayer(remoteState);
      }
      break;
    case 'supervan':
      if (message.expired && message.van.placeId === activePlaceId && !cityVehicle.pink) {
        cityVehicle.sinking = null;
        if (cityVehicle.occupied) exitCityVehicle({ lostClaim: true });
        releaseGameplayInput();
        sendMultiplayerState();
        addChatMessage('System', 'The Supervan parked while you were away. Use the driver’s door to continue.');
      }
      rides.receive(message.van, multiplayer.id);
      // Consume ejection immediately. A disconnect can deliver a parking
      // update for the same van before the next animation frame.
      if (message.van?.sinking && message.van.placeId === activePlaceId && riding()) followSupervan();
      break;
    case 'player-joined':
    case 'player-state':
      upsertRemotePlayer(message.player);
      break;
    case 'player-left':
      removeRemotePlayer(message.id);
      break;
    case 'chat':
      handleMultiplayerChat(message);
      break;
    case 'interaction':
      handleMultiplayerInteraction(message);
      break;
    default:
      break;
  }
}

function handleMultiplayerChat(message) {
  if (message.id === multiplayer.id) return;

  const author = sanitizeUsername(message.name) || 'Guest';
  const text = String(message.text || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!text) return;

  addChatMessage(author, text);
}

function handleMultiplayerInteraction(message) {
  if (message.fromId === multiplayer.id) return;

  startWaveForRemote(message.fromId);
  const fromName = sanitizeUsername(message.fromName) || 'Guest';
  const target = message.targetId === multiplayer.id
    ? localPlayerName
    : remotePlayers.get(message.targetId)?.name || 'someone';
  addChatMessage('System', `${fromName} waved at ${target}.`);
}

function sendMultiplayerMessage(message) {
  if (!multiplayer.socket || multiplayer.socket.readyState !== WebSocket.OPEN) return;
  multiplayer.socket.send(JSON.stringify(message));
}

function sendMultiplayerState(force = false, parked = false, upright = false) {
  if (!force && !multiplayer.connected) return;

  sendMultiplayerMessage({
    type: 'state',
    player: getLocalMultiplayerState(),
    supervan: drivingState(cityVehicle, parked, upright),
  });
}

function getLocalMultiplayerState() {
  return {
    name: localPlayerName || 'Guest',
    characterId: player.characterId,
    x: player.root.position.x,
    y: player.root.position.y,
    z: player.root.position.z,
    rotationY: player.root.rotation.y,
    speed: player.velocity.length(),
    placeId: activePlaceId,
    insideHouseId: world.insideHouseId,
  };
}

function updateMultiplayer(dt) {
  multiplayer.sendAccumulator += dt;

  if (multiplayer.sendAccumulator < 0.1) return;

  multiplayer.sendAccumulator = 0;
  sendMultiplayerState();
}

function upsertRemotePlayer(state) {
  const id = String(state?.id || '');
  if (!id || id === multiplayer.id) return;

  let remote = remotePlayers.get(id);

  if (!remote) {
    remote = createRemotePlayer(id);
    remotePlayers.set(id, remote);
  }

  const characterId = characters[state.characterId] ? state.characterId : 'pen';
  const name = sanitizeUsername(state.name) || 'Guest';
  const nameChanged = remote.name !== name;
  const profileChanged = !remote.lastSeen || nameChanged || remote.characterId !== characterId;
  const previousPlace = remote.placeId;
  remote.placeId = places[state.placeId] ? state.placeId : 'neighborhood';
  remote.name = name;
  remote.targetPosition.set(
    Number(state.x) || 0,
    Number(state.y) || 0,
    Number(state.z) || 0,
  );
  remote.targetRotationY = Number(state.rotationY) || 0;
  remote.speed = Number(state.speed) || 0;
  const nextRoom = state.insideHouseId || null;
  // Skip smoothing between rooms and on large stationary jumps so a
  // teleport doesn't send a friend sliding through the intervening blocks.
  const jumped = remote.placeId === 'yoyle' && !remote.speed &&
    remote.root.position.distanceToSquared(remote.targetPosition) > 30 ** 2;
  if (jumped || previousPlace !== remote.placeId || remote.insideHouseId !== nextRoom || !remote.lastSeen) {
    remote.root.position.copy(remote.targetPosition);
    remote.root.rotation.y = remote.targetRotationY;
  }
  remote.insideHouseId = nextRoom;
  remote.lastSeen = performance.now();
  if (remote.placeId === activePlaceId && nextRoom === world.insideHouseId &&
      yieldContestedSeat(player, multiplayer.id, remote)) {
    world.cameraSnap = true;
    sendMultiplayerState();
    addChatMessage('System', 'Someone sat there at the same time. Try the next seat.');
  }

  if (remote.characterId !== characterId) {
    remote.characterId = characterId;
    loadRemoteModel(remote).catch((error) => {
      console.warn(`Could not load remote ${characterId}:`, error);
    });
  }

  // A moving player sends the same name and avatar several times a second.
  // Keep existing DOM rows and the uploaded name texture for position updates.
  if (nameChanged) drawNameLabel(remote.labelContext, remote.labelTexture, name);
  if (profileChanged) renderOnlineList();
  debugState.remotePlayersCount = remotePlayers.size;
}

function createRemotePlayer(id) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  const label = createNameLabel('Guest');

  root.name = `Remote Player ${id}`;
  root.add(pivot, label);
  label.position.set(0, 3.95, 0);
  scene.add(root);

  return {
    id,
    name: 'Guest',
    characterId: '',
    root,
    pivot,
    label,
    labelCanvas: label.userData.canvas,
    labelContext: label.userData.context,
    labelTexture: label.userData.texture,
    model: null,
    parts: null,
    loaded: false,
    loadToken: 0,
    targetPosition: new THREE.Vector3(),
    targetRotationY: 0,
    speed: 0,
    walkBlend: 0,
    walkTime: 0,
    waveTime: 0,
    grounded: true,
    verticalVelocity: 0,
    placeId: 'neighborhood',
    insideHouseId: null,
    lastSeen: 0,
  };
}

async function loadRemoteModel(remote) {
  const character = characters[remote.characterId] || characters.pen;
  const loadToken = ++remote.loadToken;
  const model = character.type === 'dae' ? await loadColladaCharacter(character) : await loadObjCharacter(character);

  if (loadToken !== remote.loadToken || !remotePlayers.has(remote.id)) {
    disposeObject(model);
    return;
  }

  normalizeModel(model, character);
  prepareCharacterMaterials(model);
  const rig = buildAnimatedRig(model, character);

  releaseRemoteDriver(remote);
  standUp(remote);
  resetSwimPose(remote);
  disposeObject(remote.pivot);
  remote.pivot.clear();
  remote.model = model;
  remote.parts = rig.userData.parts;
  remote.pivot.add(rig);
  remote.loaded = true;
}

function createNameLabel(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(3.2, 0.8, 1);
  sprite.userData.canvas = canvas;
  sprite.userData.context = context;
  sprite.userData.texture = texture;
  drawNameLabel(context, texture, name);
  return sprite;
}

function drawNameLabel(context, texture, name) {
  context.clearRect(0, 0, 256, 64);
  context.fillStyle = '#fffec8';
  context.strokeStyle = '#111111';
  context.lineWidth = 4;
  context.fillRect(8, 10, 240, 40);
  context.strokeRect(8, 10, 240, 40);
  context.fillStyle = '#003da5';
  context.font = 'bold 22px Tahoma, Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(name || 'Guest').slice(0, 16), 128, 31, 220);
  texture.needsUpdate = true;
}

function releaseRemoteDriver(actor) {
  if (!seatedDriver || (actor && seatedDriver.actor !== actor)) return;
  const { rig, actor: driver } = seatedDriver;
  rig.leave();
  rig.steer(0);
  driver.pivot.position.set(0, 0, 0);
  driver.pivot.rotation.set(0, 0, 0);
  driver.pivot.scale.setScalar(1);
  driver.root.position.copy(driver.targetPosition);
  driver.root.rotation.set(0, driver.targetRotationY, 0);
  seatedDriver = null;
}

function showRemoteDriver(actor, rig, seat) {
  if (!seatedDriver) {
    standUp(actor);
    resetSwimPose(actor);
    rig.seat(actor);
    seatedDriver = { actor, rig };
  }
  seat.getWorldPosition(actor.root.position);
  seat.getWorldQuaternion(actor.root.quaternion);
  rig.steer(remoteSteering);
  actor.root.visible = true;
  actor.label.visible = !riding();
}

function updateRemotePlayers(dt) {
  let remoteWaveHelpersVisible = 0;
  const drive = rides.latest(activePlaceId);
  const driver = drive && !drive.sinking && remotePlayers.get(drive.driverId);
  const controls = riding() ? vanInteriors.active : !world.insideHouseId && !cityVehicle.pink ? cityVehicle : null;
  if (seatedDriver && (driver !== seatedDriver.actor || seatedDriver.rig !== controls?.driverRig)) {
    releaseRemoteDriver();
  }

  for (const remote of remotePlayers.values()) {
    if (remote === driver) {
      if (controls?.driverRig && remote.loaded) {
        showRemoteDriver(remote, controls.driverRig, controls.driverSeat);
      } else {
        // Simplified parked meshes have opaque glass and no driver rig.
        remote.root.visible = remote.label.visible = false;
      }
      continue;
    }
    remote.root.position.lerp(remote.targetPosition, 1 - Math.exp(-10 * dt));
    remote.root.rotation.y = dampAngle(remote.root.rotation.y, remote.targetRotationY, 14, dt);
    remote.root.visible = remote.placeId === activePlaceId && remote.insideHouseId === world.insideHouseId;
    remote.label.visible = remote.root.visible;
    const width = riding() ? 1.75 : 3.2;
    remote.label.scale.set(width, width/4, 1);
    const speedRatio = THREE.MathUtils.clamp(remote.speed / 7.2, 0, 1);
    const moving = remote.speed > 0.08;
    remote.walkBlend = dampValue(remote.walkBlend, moving ? 1 : 0, 10, dt);
    remote.walkTime += dt * THREE.MathUtils.lerp(5.2, 8.8, speedRatio) * remote.walkBlend;
    const rows = riding() && remote.root.visible ? vanInteriors.active.passengerRows : null;
    const plazas = remote.placeId === 'city' ? cityProps.plazas : yoyle?.plan.plazas;
    if (seatedPeer(remote, plazas, rows)) continue;
    const swimming = remote.placeId === 'yoyle' && !remote.insideHouseId &&
      animateRemoteSwimmer(remote, dt, clock.elapsedTime, yoyle?.plan);
    if (!swimming) {
      resetSwimPose(remote);
      animateRig(remote.walkTime, remote.walkBlend, speedRatio, clock.elapsedTime, dt, remote);
    }
    if (remote.parts?.waveHelper?.visible) {
      remoteWaveHelpersVisible += 1;
    }
  }

  updateActiveRemote();
  debugState.remotePlayersCount = remotePlayers.size;
  debugState.remoteWaveHelpersVisible = remoteWaveHelpersVisible;
}

function updateBlueberryNpc() {
  const visible = world.insideHouseId === blueberryNpc.houseId;
  blueberryNpc.root.visible = visible;
  debugState.blueberryVisible = visible && blueberryNpc.loaded;

  if (!visible) {
    hideBlueberrySpeech();
  }
}

function triggerBlueberrySpeech() {
  blueberryNpc.speechUntil = performance.now() + blueberryNpc.speechLifetime;
  renderBlueberrySpeechContent();
  debugState.blueberrySpeechVisible = true;
}

function renderBlueberrySpeechContent() {
  if (!npcSpeechStack) return;

  const bubble = document.createElement('div');
  const message = document.createElement('span');

  bubble.className = 'speech-bubble npc-speech-bubble';
  message.textContent = blueberryNpc.line;
  bubble.append(message);
  npcSpeechStack.replaceChildren(bubble);
}

function hideBlueberrySpeech() {
  blueberryNpc.speechUntil = 0;
  npcSpeechStack?.classList.remove('visible');
  debugState.blueberrySpeechVisible = false;
}

function updateBlueberrySpeechBubble() {
  if (!npcSpeechStack) return;

  const active =
    world.insideHouseId === blueberryNpc.houseId &&
    blueberryNpc.speechUntil > performance.now();

  if (!active) {
    npcSpeechStack.classList.remove('visible');
    debugState.blueberrySpeechVisible = false;
    return;
  }

  if (!npcSpeechStack.firstElementChild) {
    renderBlueberrySpeechContent();
  }

  camera.updateMatrixWorld();
  blueberryNpc.root.getWorldPosition(scratch.npcSpeechAnchor);
  scratch.npcSpeechAnchor.y += blueberryNpc.anchorHeight;
  scratch.npcSpeechAnchor.project(camera);

  if (scratch.npcSpeechAnchor.z < -1 || scratch.npcSpeechAnchor.z > 1) {
    npcSpeechStack.style.opacity = '0';
    return;
  }

  const x = (scratch.npcSpeechAnchor.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-scratch.npcSpeechAnchor.y * 0.5 + 0.5) * window.innerHeight;
  const clampedX = THREE.MathUtils.clamp(x, 18, window.innerWidth - 18);
  const clampedY = THREE.MathUtils.clamp(y, 18, window.innerHeight - 78);

  npcSpeechStack.style.left = `${clampedX}px`;
  npcSpeechStack.style.top = `${clampedY}px`;
  npcSpeechStack.style.opacity = '';
  npcSpeechStack.classList.add('visible');
  debugState.blueberrySpeechVisible = true;
}

function clearRemotePlayers() {
  rides.clear();
  for (const id of remotePlayers.keys()) {
    removeRemotePlayer(id);
  }
  world.activeRemoteId = null;
  debugState.activeRemote = null;
  debugState.remotePlayersCount = 0;
  renderOnlineList();
}

function removeRemotePlayer(id) {
  const remote = remotePlayers.get(id);
  if (!remote) return;

  releaseRemoteDriver(remote);
  standUp(remote);
  remote.labelTexture?.dispose();
  remote.label.material?.dispose();
  scene.remove(remote.root);
  disposeObject(remote.root);
  remotePlayers.delete(id);
  debugState.remotePlayersCount = remotePlayers.size;
  renderOnlineList();
}

function updateActiveRemote() {
  let closestRemote = null;
  let closestDistance = Infinity;

  for (const remote of remotePlayers.values()) {
    if (!remote.root.visible) continue;

    const distance = player.root.position.distanceTo(remote.root.position);
    if (distance < 2.5 && distance < closestDistance) {
      closestRemote = remote;
      closestDistance = distance;
    }
  }

  world.activeRemoteId = closestRemote?.id || null;
  debugState.activeRemote = closestRemote?.name || null;
}

function startWaveForPlayer(rigPlayer) {
  if (!rigPlayer) return;
  rigPlayer.waveTime = waveDuration;
}

function startWaveForRemote(id) {
  const remote = remotePlayers.get(String(id || ''));

  if (!remote) return;

  startWaveForPlayer(remote);
}

function animate() {
  // The van substeps its movement, so slow frames can still cover real time.
  const dt = Math.min(clock.getDelta(), cityVehicle.occupied || inLift() || rail.active ? .1 : 1 / 30);
  if (!debugState.homeActive && hasVan()) followSupervan();
  updateGamepad(dt);

  if (debugState.homeActive) {
    renderShopPreview(dt);
    requestAnimationFrame(animate);
    return;
  }

  if (memory.playing) {
    requestAnimationFrame(animate);
    return;
  }
  // Menus take the controls, while the city and the player's momentum continue.
  const controlsActive = !uiHasInput();
  if (!controlsActive) releaseGameplayInput();
  else if (!inLift()) updateCameraControls(dt);
  updatePlayer(dt, controlsActive);
  if (rail.active && rail.update(dt, camera)) {
    rail.reset();
    player.root.visible = true;
    document.body.classList.remove('on-train');
    setActivePlace(trainDestination);
    trainDestination = null;
    sendMultiplayerState();
  }
  vanInteriors?.active?.updateLights?.(clock.elapsedTime);
  memory.update(dt, world.insideHouseId === museumId ? yoyle.plan.museum : null, player, effects.enabled);
  updateMultiplayer(dt);

  vehicleRadio.update(cityVehicle.occupied && !cityVehicle.sinking && controlsActive,
    settings.musicEnabled, settings.controlMode === 'controller', cityVehicle.pink ? null : cityVehicle.turbo);
  effects.update(cityVehicle, player, riding() ? rides.latest(activePlaceId) : null);
  if (activePlaceId === 'yoyle') {
    const outdoors = !world.insideHouseId;
    yoyle.waterline.update(cityVehicle, rides.latest(activePlaceId)?.sinking);
    yoyle.guide.setVisible(outdoors && !inLift() && !menuState.open && !personalMenuState.open, gamepadState.connected);
    if (world.insideHouseId === yoyle.hotel.lobbyId) {
      yoyle.hotel.update(dt, player.root.position);
    }
    if (riding()) {
      yoyle.updateDistrict(vanPose(vanInteriors.active.van), cityVehicle.paint);
      yoyle.updateShadows(null, cityVehicle);
      yoyle.water.update(dt);
      yoyle.fountain.update(dt, vanPose(vanInteriors.active.van));
      yoyle.river?.update(dt);
    }
    if (outdoors) {
      yoyle.fountain.update(dt, player.root.position);
      const facing = cityVehicle.occupied ? cityVehicle.heading - Math.PI : world.yaw;
      yoyle.guide.update(player.root.position, facing, cityVehicle.occupied, cityVehicle.root.position, world.yaw, cityVehicle.pink);
      yoyle.updateDistrict(player.root.position, cityVehicle.paint);
      yoyle.updateShadows(player, cityVehicle);
      yoyle.water.update(dt);
      yoyle.river?.update(dt);
      yoyle.stadium.update(dt, player.root.position);
    }
  }
  updateRemotePlayers(dt);
  updateBlueberryNpc(dt);
  turboView.update(cityVehicle, dt, controlsActive && !world.insideHouseId);
  if (!rail.active) updateCamera(dt);
  if (hasVan() && !world.insideHouseId) {
    cityVehicle.paint?.updateDetail(camera.position.distanceTo(cityVehicle.root.position));
  }
  // Two people can walk through one another or board on the same frame.
  // Keep seat occupancy and interaction intact while the lens is inside a rig.
  for (const peer of remotePlayers.values()) {
    const p = peer.root.position;
    const overlap = debugState.cameraMode === 'first-person' && peer.root.visible &&
      Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 1.05 &&
      camera.position.y >= p.y && camera.position.y < p.y + 4.7;
    peer.pivot.visible = !overlap;
    if (overlap) peer.label.visible = false;
  }
  updateEquippedGearVisibility();
  updateEquippedGearAnimation(dt);
  updateDoorPrompt();
  updateCityVehicleDebug();
  updateSpeechBubbles();
  updateBlueberrySpeechBubble();
  if (riding()) renderRideWindows();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function stopPlayerMotion() {
  player.velocity.set(0, 0, 0);
  if (cityVehicle.occupied) {
    cityVehicle.speed = 0;
    resetHandbrake();
    cityVehicle.acceleration = 0;
    cityVehicle.turnRate = 0;
    cityVehicle.lateralAcceleration = 0;
  }
  debugState.velocity = player.velocity.toArray();
}

function updateGamepad(dt) {
  const gamepad = getActiveGamepad();

  if (!gamepad) {
    if (gamepadState.connected) {
      gamepadState.connected = false;
      gamepadState.id = '';
      gamepadState.moveX = 0;
      gamepadState.moveZ = 0;
      gamepadState.lookX = 0;
      gamepadState.lookY = 0;
      gamepadState.accelerate = 0;
      gamepadState.brake = 0;
      gamepadState.sprint = false;
      gamepadState.heldA = false;
      gamepadState.heldRB = false;
      gamepadState.suppressed.clear();
      debugState.controllerAccelerate = 0;
      debugState.controllerBrake = 0;
      debugState.controllerSteer = 0;
      gamepadState.previousButtons.clear();
      gamepadState.pressedButtons.clear();
      gamepadState.justPressedButtons.clear();
      updateControllerStatus();
    }
    return;
  }

  const wasConnected = gamepadState.connected;
  const previousButtons = gamepadState.pressedButtons;
  const pressedButtons = new Set();
  const justPressedButtons = new Set();

  for (let index = 0; index < gamepad.buttons.length; index += 1) {
    if (!isGamepadButtonDown(gamepad.buttons[index])) continue;
    pressedButtons.add(index);

    if (!previousButtons.has(index)) {
      justPressedButtons.add(index);
    }
  }

  gamepadState.previousButtons = previousButtons;
  gamepadState.pressedButtons = pressedButtons;
  gamepadState.justPressedButtons = justPressedButtons;
  gamepadState.moveX = applyStickDeadzone(gamepad.axes[0] ?? 0);
  gamepadState.moveZ = -applyStickDeadzone(gamepad.axes[1] ?? 0);
  gamepadState.lookX = applyStickDeadzone(gamepad.axes[2] ?? 0, 0.16);
  gamepadState.lookY = applyStickDeadzone(gamepad.axes[3] ?? 0, 0.16);
  gamepadState.accelerate = getGamepadButtonValue(gamepad.buttons[gamepadButtons.rightTrigger]);
  gamepadState.brake = getGamepadButtonValue(gamepad.buttons[gamepadButtons.leftTrigger]);
  gamepadState.sprint =
    pressedButtons.has(gamepadButtons.rightTrigger) || pressedButtons.has(gamepadButtons.leftBumper);
  gamepadState.heldA = pressedButtons.has(gamepadButtons.a);
  gamepadState.heldRB = pressedButtons.has(gamepadButtons.rightBumper);

  if (!wasConnected) {
    if (settings.autoControlMode) {
      setControlMode('controller', { manual: false });
    }
  }

  updateControllerStatus(gamepad);
  const wasInUi = uiHasInput();
  handleGamepadButtons(dt);

  // Read raw sticks and buttons for menu navigation first. Each held input
  // must return to neutral before it can affect the game after closing.
  const blocked = wasInUi || uiHasInput();
  const { suppressed } = gamepadState;
  for (const key of ['moveX', 'moveZ', 'lookX', 'lookY', 'accelerate', 'brake', 'sprint', 'heldA', 'heldRB']) {
    if (!gamepadState[key]) suppressed.delete(key);
    else if (blocked) suppressed.add(key);
    if (suppressed.has(key)) gamepadState[key] = typeof gamepadState[key] === 'boolean' ? false : 0;
  }
  debugState.controllerAccelerate = gamepadState.accelerate;
  debugState.controllerBrake = gamepadState.brake;
  debugState.controllerSteer = gamepadState.moveX;
}

function getActiveGamepad() {
  if (!navigator.getGamepads) return null;

  const gamepads = navigator.getGamepads();

  if (gamepadState.index !== null && gamepads[gamepadState.index]) {
    return gamepads[gamepadState.index];
  }

  for (const gamepad of gamepads) {
    if (!gamepad) continue;
    gamepadState.index = gamepad.index;
    return gamepad;
  }

  return null;
}

function isGamepadButtonDown(button) {
  return Boolean(button?.pressed || button?.value > 0.5);
}

function getGamepadButtonValue(button) {
  const value = THREE.MathUtils.clamp(Number(button?.value) || (button?.pressed ? 1 : 0), 0, 1);
  const deadzone = 0.06;
  if (value <= deadzone) return 0;
  return (value - deadzone) / (1 - deadzone);
}

function applyStickDeadzone(value, deadzone = 0.18) {
  const absolute = Math.abs(value);

  if (absolute < deadzone) {
    return 0;
  }

  return Math.sign(value) * ((absolute - deadzone) / (1 - deadzone));
}

function handleGamepadButtons(dt) {
  if (memory.playing) {
    if (wasGamepadButtonPressed(gamepadButtons.b)) memory.finish();
    return;
  }
  if (document.body.classList.contains('home-active')) {
    return;
  }

  if (trainMenu.active) return trainMenu.controller(name => wasGamepadButtonPressed(gamepadButtons[name]));
  if (rail.active) return;
  if (document.activeElement === chatInput) {
    if (wasGamepadButtonPressed(gamepadButtons.b) || wasGamepadButtonPressed(gamepadButtons.y)) chatInput.blur();
    return;
  }

  if (inLift() && !menuState.open) {
    if (wasGamepadButtonPressed(gamepadButtons.menu)) setGameMenuOpen(true);
    return;
  }

  if (yoyle?.guide.isOpen()) {
    const pressed = name => wasGamepadButtonPressed(gamepadButtons[name]);
    yoyle.guide.handleController(pressed, gamepadState.moveX, -gamepadState.moveZ, dt);
    return;
  }

  if (personalMenuState.open) {
    if (
      wasGamepadButtonPressed(gamepadButtons.b) ||
      wasGamepadButtonPressed(gamepadButtons.menu) ||
      wasGamepadButtonPressed(gamepadButtons.view)
    ) {
      setPersonalMenuOpen(false);
    }
    return;
  }

  if (cityShopMenuState.open) {
    if (
      wasGamepadButtonPressed(gamepadButtons.b) ||
      wasGamepadButtonPressed(gamepadButtons.menu) ||
      wasGamepadButtonPressed(gamepadButtons.view)
    ) {
      setCityShopMenuOpen(false);
    }
    return;
  }

  if (!menuState.open && activePlaceId === 'yoyle' && !world.insideHouseId &&
      wasGamepadButtonPressed(gamepadButtons.view)) {
    yoyle.guide.toggle();
    return;
  }

  if (wasGamepadButtonPressed(gamepadButtons.menu) || wasGamepadButtonPressed(gamepadButtons.view)) {
    setGameMenuOpen(!menuState.open);
    return;
  }

  if (menuState.open) {
    if (wasGamepadButtonPressed(gamepadButtons.b)) {
      setGameMenuOpen(false);
      return;
    }

    if (wasGamepadButtonPressed(gamepadButtons.dpadDown)) {
      selectMenuItem(menuState.selectedIndex + 1);
    }

    if (wasGamepadButtonPressed(gamepadButtons.dpadUp)) {
      selectMenuItem(menuState.selectedIndex - 1);
    }

    if (wasGamepadButtonPressed(gamepadButtons.dpadLeft)) {
      setControlMode('pc');
    }

    if (wasGamepadButtonPressed(gamepadButtons.dpadRight)) {
      setControlMode('controller');
    }

    if (wasGamepadButtonPressed(gamepadButtons.a)) {
      activateMenuItem(menuItems[menuState.selectedIndex]);
    }

    return;
  }

  if (settings.controlMode !== 'controller') {
    return;
  }

  if (!cityVehicle.occupied && wasGamepadButtonPressed(gamepadButtons.a)) {
    player.jumpQueued = true;
  }

  if (cityVehicle.occupied && !cityVehicle.sinking) {
    if (wasGamepadButtonPressed(gamepadButtons.leftStick)) effects.horn();
    if (wasGamepadButtonPressed(gamepadButtons.dpadLeft)) vehicleRadio.tune(-1);
    if (wasGamepadButtonPressed(gamepadButtons.dpadRight)) vehicleRadio.tune(1);
  }
  if (wasGamepadButtonPressed(gamepadButtons.x)) {
    useActiveDoorOrRemote();
  }

  if (wasGamepadButtonPressed(gamepadButtons.y)) {
    chatInput.focus();
  }
}

function wasGamepadButtonPressed(buttonIndex) {
  return gamepadState.justPressedButtons.has(buttonIndex);
}

function say(message) {
  const cleanMessage = message.trim().replace(/\s+/g, ' ').slice(0, 80);

  if (!cleanMessage) {
    return;
  }

  addChatMessage(localPlayerName, cleanMessage);
  addSpeechMessage(localPlayerName, cleanMessage);
  sendMultiplayerMessage({ type: 'chat', text: cleanMessage });
  debugState.speech = cleanMessage;
  updateSpeechBubbles();
}

function addChatMessage(author, text) {
  const item = document.createElement('li');
  const name = document.createElement('strong');
  const message = document.createElement('span');

  name.textContent = `${author}: `;
  message.textContent = text;
  item.append(name, message);
  chatLog.append(item);

  chatMessages.push({ author, text });

  while (chatMessages.length > chatHistoryLimit) {
    chatMessages.shift();
    chatLog.firstElementChild?.remove();
  }

  chatLog.scrollTop = chatLog.scrollHeight;
  debugState.chatCount = chatMessages.length;
}

function addSpeechMessage(author, text) {
  const now = performance.now();
  const bubble = document.createElement('div');
  const name = document.createElement('strong');
  const message = document.createElement('span');

  bubble.className = 'speech-bubble';
  name.textContent = `${author}: `;
  message.textContent = text;
  bubble.append(name, message);
  speechStack.append(bubble);

  speechMessages.push({
    element: bubble,
    expiresAt: now + speechLifetime,
    removing: false,
  });

  speechStack.classList.add('visible');
  debugState.speechCount = speechMessages.length;
}

function updateSpeechBubbles() {
  if (!speechMessages.length) {
    speechStack.classList.remove('visible');
    return;
  }

  const now = performance.now();

  for (const speech of speechMessages) {
    if (speech.removing || speech.expiresAt > now) continue;

    speech.removing = true;
    speech.element.classList.add('expiring');
    setTimeout(() => {
      speech.element.remove();
    }, 160);
  }

  for (let i = speechMessages.length - 1; i >= 0; i -= 1) {
    if (!speechMessages[i].removing) continue;
    speechMessages.splice(i, 1);
  }

  debugState.speechCount = speechMessages.length;

  if (!speechMessages.length) {
    speechStack.classList.remove('visible');
    return;
  }

  camera.updateMatrixWorld();
  scratch.speechAnchor.set(player.root.position.x, player.root.position.y + 3.55, player.root.position.z);
  scratch.speechAnchor.project(camera);

  if (scratch.speechAnchor.z < -1 || scratch.speechAnchor.z > 1) {
    speechStack.style.opacity = '0';
    return;
  }

  const x = (scratch.speechAnchor.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-scratch.speechAnchor.y * 0.5 + 0.5) * window.innerHeight;
  const clampedX = THREE.MathUtils.clamp(x, 18, window.innerWidth - 18);
  const clampedY = THREE.MathUtils.clamp(y, 18, window.innerHeight - 78);

  speechStack.style.left = `${clampedX}px`;
  speechStack.style.top = `${clampedY}px`;
  speechStack.style.opacity = '';
}

function isChatTarget(target) {
  return target === chatInput;
}

function updateInteriorVisibility() {
  let visibleInteriorRooms = vanInteriors?.active ? 1 : 0;

  for (const [houseId, room] of interiorRooms) {
    room.visible = houseId === world.insideHouseId;

    if (room.visible) {
      visibleInteriorRooms += 1;
    }
  }

  debugState.visibleInteriorRooms = visibleInteriorRooms;
  updateWorldVisibility();
}

function updateWorldVisibility() {
  const inside = Boolean(world.insideHouseId);
  const valley = activePlaceId === 'yoyle' && (!inside || world.insideHouseId === museumId);
  scene.background = valley ? goldenSky : originalSky;
  const downtown = activePlaceId === 'city' && !inside;
  scene.fog = valley ? goldenFog : downtown ? cityFog : originalFog;
  camera.far = valley ? 1700 : downtown ? 240 : 120;
  camera.near = valley && !inside ? 0.25 : 0.1;
  turboView.reset(vanInteriors?.active ? 76 : valley && !inside ? 68 : 58);
  camera.updateProjectionMatrix();
  const visiblePlaceGroups = [];

  for (const [placeId, group] of Object.entries(worldGroups)) {
    if (!group || placeId === 'interiors') continue;

    group.visible = (!inside || valley) && placeId === activePlaceId;
    if (group.visible) {
      visiblePlaceGroups.push(placeId);
    }
  }

  if (worldGroups.interiors) {
    worldGroups.interiors.visible = inside;
    if (inside) {
      visiblePlaceGroups.push('interiors');
    }
  }

  debugState.visiblePlaceGroups = visiblePlaceGroups;
}

function riding() {
  return world.insideHouseId === SHARED_CABIN && !!vanInteriors?.active;
}

function remoteDriver() {
  return rides.latest(activePlaceId)?.driverId;
}

function underway() {
  const sample = rides.latest(activePlaceId);
  if (!sample?.driverId) return false;
  const body = cityVehicle.pink ? yoyle.fleet.supervan : cityVehicle;
  const p = vanPose(body);
  return sample.sinking || Math.abs(sample.speed) > .35 || Math.hypot(sample.x - p.x, sample.z - p.z) > .2;
}

// The driving rig can be in use by a different, local pink van. Update
// whichever mesh represents the shared Supervan on this machine.
function followSupervan() {
  const sample = rides.step(activePlaceId);
  if (!sample) return;
  if (!cityVehicle.pink && cityVehicle.push) {
    if (sample.roll && !sample.driverId) return;
    cancelPush();
  }
  if (!cityVehicle.pink && (cityVehicle.occupied || cityVehicle.sinking)) {
    if (!sample.driverId) return;
    // Simultaneous grabs of the driver door are resolved by the relay.
    cityVehicle.sinking = null;
    if (cityVehicle.occupied) {
      exitCityVehicle({ lostClaim: true });
      addChatMessage('System', 'Someone else took the wheel. You can board at the back.');
    }
  }
  remoteSteering = sample.steering ?? 0;
  if (cityVehicle.pink) {
    yoyle.fleet.followSupervan(sample);
  } else {
    const { root } = cityVehicle;
    const travel = Math.hypot(root.position.x - sample.x, root.position.z - sample.z);
    cityVehicle.wheelSpin += Math.sign(sample.speed) * travel / .579;
    const pose = sharedRollPose(sample);
    cityVehicle.rollover = pose.rollover;
    root.position.set(sample.x, pose.height, sample.z);
    root.rotation.set(pose.pitch, sample.heading, pose.roll, 'YXZ');
    cityVehicle.heading = sample.heading;
    cityVehicle.remoteLean = sample.lean ?? 0;
    if (activePlaceId === 'yoyle' && !sample.sinking && !pose.rollover) {
      supportVanAtEdge(root, sample.heading, false, waterAt);
    } else {
      root.userData.edge = null;
    }
  }
  if (riding() && sample.sinking) {
    // A passenger in the back escapes on the opposite side of the driver.
    yoyle.updateDistrict(sample, cityVehicle.paint);
    standUp(player);
    vanInteriors.leave();
    world.insideHouseId = null;
    world.activeDoor = null;
    world.yaw = sample.heading;
    world.pitch = .18;
    world.cameraSnap = true;
    const exit = vanPassengerExit(waterAt(sample), sample);
    player.root.position.set(exit.x, 0, exit.z);
    player.groundedY = player.jumpY = player.verticalVelocity = 0;
    player.grounded = true;
    player.velocity.set(0, 0, 0);
    updateInteriorVisibility();
    updateCameraMode();
  }
}

// The player's walk coordinates stay in the cabin. Render the district at
// the van's real location first, then restore the cabin for the normal pass.
function renderRideWindows() {
  const group = worldGroups[activePlaceId];
  const van = vanInteriors.active.van;
  const exterior = van.root ?? yoyle.fleet.meshFor(van);
  const sky = scene.background, fog = scene.fog;
  const valley = activePlaceId === 'yoyle';
  scene.background = valley ? goldenSky : originalSky;
  scene.fog = valley ? goldenFog : cityFog;
  const hidden = [worldGroups.interiors, player.root, exterior].filter(object => object?.visible);
  for (const object of hidden) object.visible = false;
  group.visible = true;
  const changed = [];
  for (const remote of remotePlayers.values()) {
    const outside = remote.placeId === activePlaceId && !remote.insideHouseId && remote.id !== remoteDriver();
    if (remote.root.visible !== outside) {
      remote.root.visible = outside;
      changed.push(remote.root);
    }
  }
  try {
    vanInteriors.renderStreet(renderer, scene, camera, vanPose(van));
  } finally {
    group.visible = false;
    scene.background = sky;
    scene.fog = fog;
    for (const object of hidden) object.visible = true;
    for (const root of changed) root.visible = !root.visible;
  }
}

function updateActiveDoor() {
  const mode = world.insideHouseId ? 'inside' : 'outside';
  let closestDoor = null;
  let closestDistance = Infinity;

  for (const door of doorZones) {
    if (door.mode !== mode || (door.y ?? 0) !== player.groundedY) continue;
    if (mode === 'outside' && door.placeId && door.placeId !== activePlaceId) continue;
    if (mode === 'inside' && door.houseId !== world.insideHouseId) continue;

    const distance = Math.hypot(player.root.position.x - door.x, player.root.position.z - door.z);

    if (distance < door.radius && distance < closestDistance) {
      closestDoor = door;
      closestDistance = distance;
    }
  }

  const pos = player.root.position;
  const hatch = vanInteriors?.active?.hatch;
  if (hatch && Math.abs(pos.x) < 2 && hatch.z - pos.z < 2.1) {
    closestDoor = hatch;
  } else if (mode === 'outside' && hasVan() && !cityVehicle.occupied && cityVehicle.loaded &&
      !player.swim && !onObservationDeck() && player.grounded && !inLift()) {
    const van = !cityVehicle.rollover && !cityVehicle.sinking && !cityVehicle.floating && atRearHatch(pos, cityVehicle) ? cityVehicle :
      activePlaceId === 'yoyle' && yoyle.fleet.atRear(pos);
    if (van && (van.pink || !underway())) closestDoor = cabinEntrance(van, pos);
  }
  if (!closestDoor && mode === 'outside' && activePlaceId === 'city' && player.grounded &&
      !cityVehicle.occupied && !isSeated(player) && rail.canBoard(pos)) closestDoor = trainDoor;
  world.activeDoor = closestDoor;
  debugState.activeDoor = closestDoor ? getDoorPromptLabel(closestDoor) : null;
  debugState.insideHouseId = world.insideHouseId;
}

function updateActiveVehicle() {
  let activeVehicle = null;

  if (cityVehicle.occupied) {
    activeVehicle = cityVehicle;
  } else if (player.swim) {
    activeVehicle = floatingVanInReach();
  } else if (
    !document.body.classList.contains('home-active') &&
    hasVan() && !onObservationDeck() && !player.swim && !cityVehicle.sinking &&
    !world.insideHouseId &&
    cityVehicle.loaded
  ) {
    getCityVehicleDoorPosition(scratch.vehicleDoor);
    const distance = Math.hypot(
      player.root.position.x - scratch.vehicleDoor.x,
      player.root.position.z - scratch.vehicleDoor.z,
    );

    if (!cityVehicle.rollover && distance < cityVehicle.interactionRadius) {
      activeVehicle = cityVehicle;
    } else if (activePlaceId === 'yoyle') {
      activeVehicle = yoyle.fleet.atDoor(player.root.position, cityVehicle.interactionRadius) || null;
    }
  }

  if (activeVehicle && !activeVehicle.pink && remoteDriver()) activeVehicle = null;
  world.activeVehicle = activeVehicle;
  debugState.activeVehicle = activeVehicle?.id || null;
}

function updateActiveShop() {
  let closestShop = null;
  let closestDistance = Infinity;

  if (world.insideHouseId) {
    for (const shop of shopZones) {
      if (shop.mode !== 'inside' || shop.houseId !== world.insideHouseId) continue;

      const distance = Math.hypot(player.root.position.x - shop.x, player.root.position.z - shop.z);

      if (distance < shop.radius && distance < closestDistance) {
        closestShop = shop;
        closestDistance = distance;
      }
    }
  }

  world.activeShop = closestShop;
}

function cabinAction(use = false) {
  const cabin = vanInteriors?.active;
  if (!cabin || !player.grounded || isSeated(player)) return '';
  const key = settings.controlMode === 'controller' ? 'X' : 'F';
  if (cabin.recovery?.busy) {
    if (use) cabin.recovery.reset();
    return 'Press ' + key + ' to cancel recovery';
  }
  if (cabin.recovery && atRecoveryPanel(player.root.position) && player.loaded) {
    if (use) {
      cabin.recovery.start(player);
      world.yaw = -Math.PI/2;
      world.pitch = -.07;
    }
    return 'Press ' + key + ' to recover ' + characters[player.characterId].name;
  }
  if (!atWheel(player.root.position, cabin.driverSeat.position)) return '';
  if (!cabin.pink && remoteDriver()) return 'Driver’s seat occupied';
  if (cabin.van.rollover) return 'Step outside to push the Supervan upright';
  if (cityVehicle.sinking || !cityVehicle.loaded) return 'Van unavailable';
  if (use) {
    // Drive this exact parked van, even when another one currently owns
    // the detailed driving rig. Keep the exterior door's claim checks.
    if (!cabin.pink) followSupervan();
    if (cabin !== vanInteriors.active || cabin.van.rollover || (!cabin.pink && remoteDriver())) return 'Driver’s seat occupied';
    standUp(player);
    world.activeVehicle = cabin.van;
    vanInteriors.leave();
    world.insideHouseId = world.activeDoor = null;
    updateInteriorVisibility();
    updateCameraMode();
    enterCityVehicle();
  }
  return 'Press ' + key + ' to drive';
}

function seatAction(use = false) {
  const cabin = riding() && vanInteriors.active;
  if (!cabin && (!hasVan() || world.insideHouseId || cityVehicle.occupied)) return '';
  const seats = cabin ? cabin.passengerRows : activePlaceId === 'city' ? cityProps.plazas : yoyle.plan.plazas;
  const action = benchAction(player, seats, remotePlayers, use);
  if (use && action) sendMultiplayerState();
  if (use && cabin && action === 'sit down') {
    world.yaw = -Math.sign(player.root.position.x) * .92;
    world.pitch = .06;
    world.cameraSnap = true;
  }
  if (!action) return '';
  return 'Press ' + (settings.controlMode === 'controller' ? 'X' : 'F') + ' to ' + action;
}

function nearbyLadder() {
  if (activePlaceId !== 'yoyle' || player.swim || world.insideHouseId || onObservationDeck() ||
      !player.grounded || cityVehicle.occupied) return null;
  const { x, z } = player.root.position;
  for (const collider of yoyle.nearby) {
    if (!collider.pool) continue;
    const ladder = ladderPoint(collider.pool);
    if (Math.hypot(ladder.x - x, ladder.z - z) < 2.15) return ladder;
  }
  return null;
}

function floatingVanInReach() {
  if (activePlaceId !== 'yoyle' || !player.swim?.wet || player.swim.diving ||
      player.swim.climb || player.swim.y < -2.22) return null;
  const p = player.root.position;
  const close = van => {
    const q = van.root?.position ?? van;
    return van.floating && Math.hypot(p.x - q.x, p.z - q.z) < 4.85;
  };
  return close(cityVehicle) ? cityVehicle : yoyle.fleet.bays.find(close) ?? null;
}

function besideFountain() {
  return activePlaceId === 'yoyle' && !world.insideHouseId && !onObservationDeck() &&
    !cityVehicle.occupied && player.grounded && atRim(yoyle.plan.fountain, player.root.position);
}

function swimmingPrompt() {
  const pad = settings.controlMode === 'controller';
  const interact = pad ? 'X' : 'F';
  const swim = player.swim;
  if (besideFountain()) return 'Press ' + interact + ' to swim in Yoyle Oil';
  if (swim?.entry) return 'Entering Yoyle Fountain';
  if (!swim) return nearbyLadder() ? 'Press ' + interact + ' to enter pool' : '';
  if (world.activeVehicle?.floating) return 'Press ' + interact + ' to board the floating van';
  if (swim.climb) return swim.climb.ladder ? 'Climbing ladder' : 'Climbing out';
  if (withinLadderReach(swim, player.root.position)) return 'Press ' + interact + ' to climb ladder';
  if (swim.underBridge) return pad ? 'Hold A to swim clear of the bridge' : 'Hold Space to swim clear of the bridge';
  if (swim.diving) return pad ? 'Release LT to surface' : 'Release C to surface';
  if (swim.atRope) return pad ? 'Hold LT to swim under the rope' : 'Hold C to swim under the rope';
  if (swim.y < -2.1) return 'Surfacing';
  if (poolEdge(swim.pool, player.root.position).distance < 1.65) return 'Press ' + interact + ' to climb out';
  return pad ? 'Hold LT to dive  ·  RT to swim faster' : 'Hold C to dive  ·  Shift to swim faster';
}

function updateDoorPrompt() {
  if (trainMenu.active || rail.active || inLift() || cityVehicle.push) {
    doorPrompt.classList.remove('visible');
    return;
  }
  updateActiveDoor();
  updateActiveShop();
  updateActiveVehicle();
  updateActiveRemote();

  const activeRemote = remotePlayers.get(world.activeRemoteId);
  const promptLabel = cityVehicle.occupied
    ? getVehiclePromptLabel()
    : world.activeDoor
      ? getDoorPromptLabel(world.activeDoor)
      : cabinAction() || seatAction() || swimmingPrompt() || getVehiclePromptLabel() || getShopPromptLabel() || getGearPromptLabel() || getRemotePromptLabel(activeRemote);

  if (!promptLabel) {
    doorPrompt.classList.remove('visible');
    doorPrompt.replaceChildren();
    return;
  }

  const currentText = doorPrompt.firstElementChild?.textContent;

  if (currentText !== promptLabel) {
    const promptText = document.createElement('span');
    promptText.textContent = promptLabel;
    doorPrompt.replaceChildren(promptText);
  }

  doorPrompt.classList.add('visible');
}

function getVehiclePromptLabel() {
  const use = settings.controlMode === 'controller' ? 'X' : 'F';
  if (cityVehicle.occupied && cityVehicle.rollover) {
    return cityVehicle.rollover.settled ? 'Press ' + use + ' to get out of the van' : '';
  }
  const push = pushInReach();
  if (push?.ready) return 'Press ' + use + ' to push the van upright';
  if (push && !world.activeVehicle) return 'Walk up to the overturned van to push it upright';
  if (cityVehicle.floating && cityVehicle.occupied) {
    return 'Steer toward shore to drive out  ·  ' + (settings.controlMode === 'controller' ? 'X' : 'F') + ' to swim';
  }
  if (cityVehicle.sinking && cityVehicle.occupied) return cityVehicle.pink ? 'The van is sinking!' : 'The Supervan is sinking!';
  if (!world.activeVehicle) return '';

  const passengers = cityVehicle.occupied && !cityVehicle.pink
    ? [...remotePlayers.values()].filter(p => p.placeId === activePlaceId && p.insideHouseId === SHARED_CABIN).length : 0;
  const count = passengers ? ' · ' + passengers + (passengers === 1 ? ' passenger' : ' passengers') : '';
  const actionText = cityVehicle.occupied ? 'Exit Van' + count :
    world.activeVehicle.pink ? 'Drive FreeSmart Van' : 'Drive Supervan';
  if (settings.controlMode === 'controller') {
    return `Press X Button to ${actionText}`;
  }

  return `Press F to ${actionText}`;
}

function getDoorPromptLabel(door) {
  if (door === vanInteriors?.active?.hatch && riding() && underway()) return 'Wait for the Supervan to stop';
  const actionText = door.action === 'enter'
    ? door.enterLabel || 'Enter House'
    : door.exitLabel || 'Exit House';

  if (settings.controlMode === 'controller') {
    return `Press X Button to ${actionText}`;
  }

  return `Press F to ${actionText}`;
}

function getShopPromptLabel() {
  if (!world.activeShop) return '';

  if (settings.controlMode === 'controller') {
    return 'Press X Button to Open Shop';
  }

  return 'Press F to Open Shop';
}

function getRemotePromptLabel(remote) {
  if (!remote || !remote.root.visible) return '';

  const name = remote.name || 'Guest';

  if (settings.controlMode === 'controller') {
    return `Press X Button to Wave at ${name}`;
  }

  return `Press F to Wave at ${name}`;
}

function getGearPromptLabel() {
  if (!gearState.grip) return '';

  const item = shopItems[gearState.equippedItemId];
  const actionText = `Swing ${item?.name || 'Gear'}`;

  if (settings.controlMode === 'controller') {
    return `Press X Button to ${actionText}`;
  }

  return `Press F to ${actionText}`;
}

function useActiveDoorOrRemote() {
  if (cityVehicle.push || cabinAction(true) || seatAction(true)) return;
  if (cityVehicle.occupied && cityVehicle.rollover) {
    if (cityVehicle.rollover.settled) exitCityVehicle();
    return;
  }
  if (cityVehicle.occupied && cityVehicle.sinking) return;
  if (player.swim) {
    const van = floatingVanInReach();
    if (van) {
      finishSwimming();
      world.activeVehicle = van;
      enterCityVehicle();
      return;
    }
    if (withinLadderReach(player.swim, player.root.position) ||
        poolEdge(player.swim.pool, player.root.position).distance < 1.65) player.jumpQueued = true;
    return;
  }
  if (besideFountain()) {
    const oil = yoyle.plan.fountain;
    const p = player.root.position;
    beginSwimming(oil);
    stepOverRim(player.swim, p);
    player.root.rotation.y = Math.atan2(oil.x-p.x, oil.z-p.z);
    return;
  }
  const ladder = nearbyLadder();
  if (ladder) {
    player.velocity.set(0, 0, 0);
    player.root.position.set(ladder.x + ladder.inwardX, 0, ladder.z + ladder.inwardZ);
    player.root.rotation.y = Math.atan2(ladder.inwardX, ladder.inwardZ);
    return;
  }
  updateActiveVehicle();
  if (cityVehicle.occupied) {
    exitCityVehicle();
    return;
  }

  updateActiveDoor();

  if (world.activeDoor) {
    useActiveDoor();
    return;
  }

  const push = pushInReach();
  if (push?.ready) {
    startPush(push);
    return;
  }
  if (world.activeVehicle) {
    enterCityVehicle();
    return;
  }

  updateActiveShop();
  if (world.activeShop) {
    setCityShopMenuOpen(true);
    return;
  }

  if (useEquippedGear()) {
    return;
  }

  updateActiveRemote();
  useActiveRemote();
}

function enterCityVehicle() {
  if (cityVehicle.sinking || !cityVehicle.loaded || cityVehicle.occupied || !hasVan() || onObservationDeck() || world.insideHouseId || player.swim) return;

  if (!(world.activeVehicle ?? cityVehicle).pink && remoteDriver()) return;
  releaseRemoteDriver();
  if (activePlaceId === 'yoyle' && world.activeVehicle && world.activeVehicle !== cityVehicle) {
    yoyle.fleet.swap(world.activeVehicle, cityVehicle);
    yoyle.updateDistrict(cityVehicle.root.position, cityVehicle.paint);
    resetCityVehicleVisualState();
  }
  vehicleRadio.enter(getDesiredWorldMusicTrack());
  cityVehicle.occupied = true;
  if (worldMusicTrack !== vehicleRadio.track) playWorldMusic(false);
  cityVehicle.speed = 0;
  cityVehicle.acceleration = 0;
  cityVehicle.turnRate = 0;
  cityVehicle.lateralAcceleration = 0;
  cityVehicle.heading = cityVehicle.root.rotation.y;
  player.velocity.set(0, 0, 0);
  player.jumpQueued = false;
  player.jumpY = 0;
  player.verticalVelocity = 0;
  player.grounded = true;
  world.activeVehicle = cityVehicle;
  world.pitch = 0.12;
  world.yaw = cityVehicle.heading - Math.PI;
  world.cameraSnap = true;
  syncPlayerToCityVehicle();
  debugState.position = player.root.position.toArray();
  debugState.velocity = player.velocity.toArray();
  debugState.grounded = true;
  updateEquippedGearVisibility();
  updateControlModeUi();
  updateCityVehicleDebug();
  updateDoorPrompt();
  if (!cityVehicle.pink) sendMultiplayerState();
}

function exitCityVehicle(options = {}) {
  if (!cityVehicle.occupied) return;
  if (cityVehicle.rollover && !cityVehicle.rollover.settled) rightVan();

  // A rejected claim still has to release the controls, even when all
  // four exits are blocked. Prefer the same safe step as a normal exit.
  const placeBesideVan = options.placeBesideVan !== false && getCityVehicleExitPosition(scratch.vehicleExit);
  if (!placeBesideVan && options.placeBesideVan !== false && !options.lostClaim) {
    addChatMessage('System', 'There’s no room to get out here. Move the van and try again.');
    return;
  }
  cityVehicle.occupied = false;
  restTurbo(cityVehicle.turbo, 0);
  resetHandbrake();
  if ((placeBesideVan || cityVehicle.sinking || options.lostClaim) && worldMusicTrack !== getDesiredWorldMusicTrack()) playWorldMusic(false);
  cityVehicle.driverRig.leave();
  cityVehicle.speed = 0;
  cityVehicle.acceleration = 0;
  cityVehicle.turnRate = 0;
  cityVehicle.lateralAcceleration = 0;

  if (!placeBesideVan) {
    resetCityVehicleVisualState();
  }

  if (placeBesideVan) {
    player.root.position.set(placeBesideVan.x, player.groundedY, placeBesideVan.z);
    resolvePlayerCollisions();
  }

  const escaping = placeBesideVan && cityVehicle.rollover;
  const heading = escaping ? placeBesideVan.yaw : cityVehicle.heading;
  player.root.rotation.set(0, heading, 0);
  if (escaping) world.yaw = heading - Math.PI;
  player.velocity.set(0, 0, 0);
  player.jumpY = 0;
  player.verticalVelocity = 0;
  player.grounded = true;
  player.pivot.position.set(0, 0, 0);
  player.pivot.rotation.set(0, 0, 0);
  player.pivot.scale.setScalar(1);
  world.activeVehicle = null;
  world.cameraSnap = true;
  debugState.position = player.root.position.toArray();
  debugState.velocity = player.velocity.toArray();
  debugState.grounded = true;
  updateEquippedGearVisibility();
  updateControlModeUi();
  updateCityVehicleDebug();
  updateDoorPrompt();
  if (!cityVehicle.pink && !cityVehicle.sinking && !options.lostClaim) sendMultiplayerState(false, true);
}

function useActiveDoor() {
  updateActiveDoor();

  if (!world.activeDoor) return;

  const door = world.activeDoor;
  if (door.action === 'train') {
    releaseGameplayInput();
    stopPlayerMotion();
    trainMenu.open(settings.controlMode === 'controller');
    updateDoorPrompt();
    return;
  }
  if (door.action === 'lift') {
    keys.clear();
    pointer.active = false;
    world.activeDoor = debugState.activeDoor = null;
    yoyle.tower.lift.start(player);
    return;
  }
  const leavingCabin = door === vanInteriors?.active?.hatch;
  if (leavingCabin && riding()) {
    followSupervan();
    if (!riding() || underway()) return;
    const van = vanInteriors.active.van;
    const pose = vanPose(van);
    if (activePlaceId === 'yoyle') yoyle.updateDistrict(pose, cityVehicle.paint);
    const exit = passengerExit(door, van, isClearCityVehicleExit);
    if (!exit) {
      addChatMessage('System', 'The doors are blocked. Ask the driver to pull forward.');
      return;
    }
    door.target = exit;
    // Put the camera behind the passenger, facing the van. The opposite
    // orbit looked through the roof and completely hid short characters.
    door.yaw = Math.atan2(exit.x - pose.x, exit.z - pose.z);
    player.root.rotation.y = door.yaw + Math.PI;
  }
  if (door.van) {
    vanInteriors ??= createVanInteriors(worldGroups.interiors);
    const exterior = door.van.root ?? yoyle.fleet.board(door.van);
    vanInteriors.enter(door, renderer, scene, player.root, exterior);
    if (door.houseId === SHARED_CABIN) {
      door.target = boardingSpot(door.target, remotePlayers, activePlaceId);
    }
  } else if (leavingCabin) {
    vanInteriors.leave();
  }
  if (door.houseId === museumId) {
    if (door.action === 'enter') yoyle.museum.door.open(true);
    else if (!yoyle.museum.door.opened) {
      yoyle.museum.door.open();
      updateDoorPrompt();
      return;
    }
  }
  finishSwimming();
  setCityShopMenuOpen(false);
  player.groundedY = door.target.y ?? 0;
  player.root.position.set(door.target.x, player.groundedY, door.target.z);
  player.velocity.set(0, 0, 0);
  player.jumpY = 0;
  player.verticalVelocity = 0;
  player.grounded = true;
  world.insideHouseId = door.targetHouseId ?? (door.action === 'enter' ? door.houseId : null);
  world.activeDoor = null;
  world.cameraSnap = true;
  if (door.van || leavingCabin) {
    world.yaw = door.yaw;
    world.pitch = door.van ? 0 : .28;
  } else if (activePlaceId === 'yoyle') {
    world.yaw = door.yaw ?? (onObservationDeck() ? 0.58 : 0);
    world.pitch = onObservationDeck() ? -0.37 : 0;
  } else if (door.action === 'enter') {
    world.yaw = Math.PI;
    world.pitch = 0;
    if (door.houseId === blueberryNpc.houseId) {
      triggerBlueberrySpeech();
    } else {
      hideBlueberrySpeech();
    }
  } else {
    world.pitch = 0.28;
    hideBlueberrySpeech();
  }
  updateInteriorVisibility();
  updateCameraMode();
  updateDoorPrompt();
  playWorldMusic(false);
  if (door.houseId === SHARED_CABIN) sendMultiplayerState();
}

function useActiveRemote() {
  const remote = remotePlayers.get(world.activeRemoteId);

  if (!remote || !remote.root.visible) return;

  startWaveForPlayer(player);
  sendMultiplayerMessage({
    type: 'interaction',
    targetId: remote.id,
  });
  addChatMessage('System', `You waved at ${remote.name || 'Guest'}.`);
}

function exteriorColliders() {
  if (activePlaceId === 'yoyle') return yoyle.nearby;
  return worldColliders.filter(c => c.mode === 'outside' && c.placeId === activePlaceId);
}

function resolvePlayerCollisions() {
  const radius = 0.55;

  if (onObservationDeck()) {
    const { x, z } = player.root.position;
    const r = Math.hypot(x, z);
    const { deckInnerRadius, deckOuterRadius } = yoyle.tower;
    const edge = THREE.MathUtils.clamp(r, deckInnerRadius + 0.25, deckOuterRadius - 0.15);
    player.root.position.setX(x * edge / r).setZ(z * edge / r);
    return;
  }

  if (world.insideHouseId === museumId) {
    if (yoyle.museum.resolve(player, radius, resolveHouseCollider)) useActiveDoor();
    return;
  }

  if (vanInteriors?.active) {
    const { bounds, colliders } = vanInteriors.active;
    for (const collider of colliders) resolveHouseCollider(collider, radius);
    resolveBoundsCollider(bounds, radius);
    return;
  }

  if (world.insideHouseId) {
    for (const collider of worldColliders) {
      if (collider.mode !== 'inside' || collider.houseId !== world.insideHouseId) continue;
      if (collider.type === 'exhibit') resolveHouseCollider(collider, radius);
      else resolveBoundsCollider(collider, radius);
    }

    return;
  }

  // A van parked on a bridge or other street-level scenery cannot
  // block the channel below it. River banks are handled by stepSwimmer.
  const riverSwim = player.swim?.pool.river;
  if (riverSwim && player.swim.y < -2.96) {
    if (cityVehicle.sinking && Math.abs(cityVehicle.root.position.y - player.swim.y) < 3.7)
      resolveParkedVehicleCollision(radius);
    return;
  }
  if (activePlaceId === 'yoyle' && !player.swim) {
    blockRim(yoyle.plan.fountain, player.root.position, player.jumpY, radius);
  }
  for (const collider of exteriorColliders()) {
    if (collider.fountainWall) continue;
    // Swimmers handle the waterline, climbing and the bridge decks.
    if (!collider.pool && !collider.river && !collider.bush?.flat) resolveHouseCollider(collider, radius);
  }

  // A swimmer at the surface can pass above the roof once the van sinks.
  const clearAbove = riverSwim && player.swim.y > cityVehicle.root.position.y + 3.7;
  if (hasVan() && cityVehicle.loaded && !cityVehicle.occupied && !clearAbove) {
    resolveParkedVehicleCollision(radius);
  }
}

function parkedVehicleBox() {
  const van = cityVehicle;
  return van.rollover ? overturnedBox(van) : {
    x: van.root.position.x, z: van.root.position.z, rotation: van.heading,
    halfX: van.collisionHalfWidth, halfZ: van.collisionHalfLength,
  };
}

function resolveParkedVehicleCollision(radius) {
  resolveHouseCollider(parkedVehicleBox(), radius);
}

function resolveHouseCollider(collider, radius) {
  if (collider.tree) return resolveTreeWalker(collider, player, treeBonk);
  const dx = player.root.position.x - collider.x;
  const dz = player.root.position.z - collider.z;
  const cos = Math.cos(collider.rotation);
  const sin = Math.sin(collider.rotation);
  let localX = dx * cos - dz * sin;
  let localZ = dx * sin + dz * cos;
  const expandedX = collider.halfX + radius;
  const expandedZ = collider.halfZ + radius;

  if (Math.abs(localX) > expandedX || Math.abs(localZ) > expandedZ) {
    return;
  }

  const overlapX = expandedX - Math.abs(localX);
  const overlapZ = expandedZ - Math.abs(localZ);

  if (overlapX < overlapZ) {
    localX += Math.sign(localX || 1) * overlapX;
  } else {
    localZ += Math.sign(localZ || 1) * overlapZ;
  }

  player.root.position.x = collider.x + localX * cos + localZ * sin;
  player.root.position.z = collider.z - localX * sin + localZ * cos;
  player.velocity.multiplyScalar(0.2);
}

function resolveBoundsCollider(collider, radius) {
  const nextX = THREE.MathUtils.clamp(player.root.position.x, collider.minX + radius, collider.maxX - radius);
  const nextZ = THREE.MathUtils.clamp(player.root.position.z, collider.minZ + radius, collider.maxZ - radius);

  if (nextX !== player.root.position.x || nextZ !== player.root.position.z) {
    player.root.position.x = nextX;
    player.root.position.z = nextZ;
    player.velocity.multiplyScalar(0.2);
  }
}

function waterAt(position) {
  return poolAt(yoyle.plan, position) || riverAt(yoyle.plan, position);
}

function waterSurface(pool) {
  return pool.oil ? yoyle.fountain : pool.river ? yoyle.river : yoyle.water;
}

function finishSwimming() {
  if (!player.swim) return;
  resetSwimPose(player);
  player.swim = null;
  player.grounded = true;
  player.jumpQueued = false;
  player.verticalVelocity = 0;
  player.root.position.y = player.groundedY;
  player.walkBlend = 0;
  debugState.swimming = debugState.diving = false;
  updateControlModeUi();
}

function beginSwimming(pool) {
  player.swim = enterPool(pool, player.verticalVelocity);
  player.grounded = false;
  player.jumpY = 0;
  player.verticalVelocity = 0;
  debugState.swimming = true;
  updateControlModeUi();
}

function updateSwimming(dt, pc, controller) {
  const position = player.root.position;
  if (!player.swim) {
    if (activePlaceId !== 'yoyle' || world.insideHouseId || onObservationDeck() ||
        player.verticalVelocity > 0) return false;
    const oil = yoyle.plan.fountain;
    const pool = inFountain(oil, position) ? oil : waterAt(position);
    if (!pool || player.jumpY > (pool.oil ? oil.surface : 0)) return false;
    beginSwimming(pool);
  }

  const state = player.swim;
  const input = {
    dive: (pc && keys.has('KeyC')) || (controller && gamepadState.brake > .3),
    rise: player.jumpQueued || (pc && keys.has('Space')) || (controller && gamepadState.heldA),
    climb: player.jumpQueued,
  };
  player.jumpQueued = false;
  const wet = state.wet;
  const water = waterSurface(state.pool);
  const surface = water.heightAt(state.pool, position.x, position.z);
  const onDeck = stepSwimmer(state, position, player.velocity, input, surface, dt);
  if (onDeck) {
    finishSwimming();
    resolvePlayerCollisions();
    return false;
  }
  if (!wet && state.wet) effects.play('splash', .3, 1.08);
  if (state.wet && !state.climb) water.touch(state, position, player.velocity, !wet, dt);
  const speed = player.velocity.length();
  const ladder = state.climb?.ladder;
  if (ladder) {
    const yaw = Math.atan2(-ladder.inwardX, -ladder.inwardZ);
    player.root.rotation.y = state.climb.mount === 1 ? yaw : dampAngle(player.root.rotation.y, yaw, 21, dt);
  } else if (speed > .1) {
    const yaw = Math.atan2(player.velocity.x, player.velocity.z);
    player.root.rotation.y = dampAngle(player.root.rotation.y, yaw, 9, dt);
  }
  animateSwimmer(player, dt, clock.elapsedTime, speed, state.diving && state.y < -1.9);
  debugState.diving = state.diving;
  debugState.position = position.toArray();
  debugState.velocity = [player.velocity.x, state.vy, player.velocity.z];
  debugState.grounded = false;
  return true;
}

function updatePlayer(dt, controlsActive = !uiHasInput()) {
  const trees = activePlaceId === 'yoyle' ? yoyle.trees : activePlaceId === 'city' ? cityTrees : null;
  if (trees?.count && !world.insideHouseId && !onObservationDeck() && !inLift()) {
    trees.step(dt, cityVehicle, player, exteriorColliders(), getActivePlace().bounds, treeBonk);
  }
  if (!cityVehicle.occupied || cityVehicle.sinking || cityVehicle.pink) restTurbo(cityVehicle.turbo, dt);
  if (!cityVehicle.occupied || cityVehicle.sinking) updateTireMarks(dt, cityVehicle);
  if (activePlaceId === 'city') {
    const now = new Date();
    cityDistricts.update(now);
    rail.updateClock(now);
    cityProps.step(dt, getActivePlace().bounds);
    if (rail.active || trainMenu.active) return;
  }
  if (inLift()) {
    yoyle.tower.lift.update(dt, player, world);
    debugState.position = player.root.position.toArray();
    return;
  }
  if (activePlaceId === 'yoyle') {
    yoyle.signals.step(dt);
    yoyle.sparks.step(dt);
    if (!cityVehicle.occupied || cityVehicle.sinking) yoyle.fleet.step(dt, cityVehicle, yoyle);
    const { x, z } = yoyle.museum.exit;
    const position = player.root.position;
    yoyle.museum.door.update(dt, world.insideHouseId === museumId ? Math.hypot(position.x - x, position.z - z) : Infinity);
  }
  if (cityVehicle.floating && !cityVehicle.occupied && activePlaceId === 'yoyle') {
    updateFloatingVan(dt, 0, 0);
  }
  if (cityVehicle.sinking) {
    updateSinkingVan(dt);
    if (cityVehicle.occupied) return;
  }
  if (cityVehicle.occupied) {
    updateCityVehicle(dt, controlsActive);
    return;
  }

  if (cityVehicle.push) {
    advancePush(dt);
    return;
  }
  updateCityVehicleVisuals(dt);

  const recovery = vanInteriors?.active?.recovery;
  if (recovery?.busy) {
    recovery.update(dt);
    world.cameraSnap = true;
    return;
  }

  // At steep angles the orbit can lag behind a sprint by more than its
  // horizontal offset. Use yaw directly so strafing never reverses the view.
  if (world.insideHouseId || onObservationDeck() || player.swim || Math.abs(world.pitch) > 1.1) {
    getFirstPersonDirection(scratch.cameraFacing);
  } else {
    camera.getWorldDirection(scratch.cameraFacing);
  }

  scratch.forward.set(scratch.cameraFacing.x, 0, scratch.cameraFacing.z);

  if (scratch.forward.lengthSq() < 0.0001) {
    scratch.forward.set(-Math.sin(world.yaw), 0, -Math.cos(world.yaw));
  }

  scratch.forward.normalize();
  scratch.right.crossVectors(scratch.forward, camera.up).normalize();

  const pcControlsActive = controlsActive && settings.controlMode === 'pc';
  const controllerControlsActive = controlsActive && settings.controlMode === 'controller' && gamepadState.connected;
  const keyboardX = pcControlsActive
    ? (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
    : 0;
  const keyboardZ = pcControlsActive
    ? (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
    : 0;
  const x = keyboardX + (controllerControlsActive ? gamepadState.moveX : 0);
  const z = keyboardZ + (controllerControlsActive ? gamepadState.moveZ : 0);

  scratch.move.set(0, 0, 0);
  scratch.move.addScaledVector(scratch.right, x);
  scratch.move.addScaledVector(scratch.forward, z);

  const moving = scratch.move.lengthSq() > 0.0001;
  if (remainSeated(player, moving)) {
    debugState.position = player.root.position.toArray();
    return;
  }

  if (moving) {
    scratch.move.normalize();
    player.lastMove.copy(scratch.move);
  }

  const targetSpeed =
    (pcControlsActive && (keys.has('ShiftLeft') || keys.has('ShiftRight'))) ||
    (controllerControlsActive && gamepadState.sprint)
      ? 7.2
      : 4.8;
  const valley = activePlaceId === 'yoyle' && !world.insideHouseId && !onObservationDeck();
  const speedScale = player.swim?.pool.oil ? .68 : player.swim ? .91 : valley ? 1.5 : 1;
  const targetVelocity = scratch.move.multiplyScalar(moving ? targetSpeed * speedScale : 0);
  // Water resists acceleration and coasting, with more glide than on land.
  const response = player.swim ? (moving ? 5.3 : 3.6) : 16;
  player.velocity.lerp(targetVelocity, 1 - Math.exp(-response * dt));

  player.root.position.addScaledVector(player.velocity, dt);
  const bounds = getActivePlace().bounds;
  player.root.position.x = THREE.MathUtils.clamp(player.root.position.x, bounds.minX, bounds.maxX);
  player.root.position.z = THREE.MathUtils.clamp(player.root.position.z, bounds.minZ, bounds.maxZ);
  resolvePlayerCollisions();

  if (player.swim && updateSwimming(dt, pcControlsActive, controllerControlsActive)) return;

  if (player.jumpQueued && player.grounded) {
    player.verticalVelocity = 6.8;
    player.grounded = false;
  }
  player.jumpQueued = false;

  if (!player.grounded) {
    player.verticalVelocity -= 18.5 * dt;
    player.jumpY += player.verticalVelocity * dt;

    if (player.jumpY <= 0) {
      player.jumpY = 0;
      player.grounded = true;
    }
  }
  // Wait for the descending arc to meet the water. A jump over the corner
  // that lands on dry pavement should never start a swim or make a splash.
  if (valley && updateSwimming(dt, pcControlsActive, controllerControlsActive)) return;
  if (player.grounded) player.verticalVelocity = 0;

  const horizontalSpeed = player.velocity.length();
  const isWalking = horizontalSpeed > 0.06;
  const idleTime = clock.elapsedTime;
  const speedRatio = THREE.MathUtils.clamp(horizontalSpeed / targetSpeed, 0, 1);
  player.walkBlend = dampValue(player.walkBlend, isWalking ? 1 : 0, 10, dt);
  world.walkTime += dt * THREE.MathUtils.lerp(5.2, 8.8, speedRatio) * player.walkBlend;

  if (isWalking) {
    const targetYaw = Math.atan2(player.lastMove.x, player.lastMove.z);
    player.root.rotation.y = dampAngle(player.root.rotation.y, targetYaw, 14, dt);
  }

  const stride = Math.sin(world.walkTime);
  const stepLift = (1 - Math.cos(world.walkTime * 2)) * 0.5;
  const groundedBlend = player.grounded ? 1 : 0;
  const idleBob = Math.sin(idleTime * 1.5) * 0.014 * (1 - player.walkBlend) * groundedBlend;
  const walkBob = stepLift * 0.038 * player.walkBlend * groundedBlend;
  const targetY = player.groundedY + player.jumpY + idleBob + walkBob;
  player.root.position.y = player.grounded ? dampValue(player.root.position.y, targetY, 18, dt) : targetY;

  player.pivot.rotation.x = dampValue(
    player.pivot.rotation.x,
    -0.035 * speedRatio * player.walkBlend - (player.grounded ? 0 : 0.075),
    14,
    dt,
  );
  player.pivot.rotation.z = dampValue(
    player.pivot.rotation.z,
    stride * 0.022 * player.walkBlend + Math.sin(idleTime * 1.4) * 0.01 * (1 - player.walkBlend),
    14,
    dt,
  );
  player.pivot.position.y = dampValue(player.pivot.position.y, 0, 16, dt);
  animateRig(world.walkTime, player.walkBlend, speedRatio, idleTime, dt);

  debugState.position = player.root.position.toArray();
  debugState.velocity = player.velocity.toArray();
  debugState.grounded = player.grounded;
}

function updateCityVehicle(dt, controlsActive = !uiHasInput()) {
  const pcControlsActive = controlsActive && settings.controlMode === 'pc';
  const controllerControlsActive = controlsActive && settings.controlMode === 'controller' && gamepadState.connected;
  const keyboardSteering = pcControlsActive
    ? (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)
    : 0;
  const keyboardThrottle = pcControlsActive
    ? (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
    : 0;
  const steering = THREE.MathUtils.clamp(
    keyboardSteering + (controllerControlsActive ? gamepadState.moveX : 0),
    -1,
    1,
  );
  const throttle = THREE.MathUtils.clamp(
    keyboardThrottle +
      (controllerControlsActive ? gamepadState.accelerate - gamepadState.brake : 0),
    -1,
    1,
  );
  cityVehicle.handbrake = (pcControlsActive && keys.has('Space')) ||
    (controllerControlsActive && gamepadState.heldA);
  const boost = (pcControlsActive && (keys.has('ShiftLeft') || keys.has('ShiftRight'))) ||
    (controllerControlsActive && gamepadState.heldRB);
  // Limit travel per collision check, even on a slow frame.
  const steps = Math.max(1, Math.ceil(dt * 60));
  const previousSpeed = cityVehicle.speed;
  const previousHeading = cityVehicle.heading;
  for (let i = 0; i < steps; i++) {
    advanceCityVehicle(dt / steps, throttle, steering, boost);
    if (cityVehicle.sinking) break;
  }
  cityVehicle.acceleration = THREE.MathUtils.clamp(
    (cityVehicle.speed - previousSpeed) / Math.max(dt, .0001), -24, 24,
  );
  cityVehicle.turnRate = dt > 0 && cityVehicle.speed ? (cityVehicle.heading - previousHeading) / dt : 0;
  cityVehicle.lateralAcceleration = cityVehicle.speed * cityVehicle.turnRate;
  updateCityVehicleVisuals(dt, cityVehicle.acceleration, cityVehicle.lateralAcceleration);
  syncPlayerToCityVehicle();
  const travel = cityVehicle.heading - cityVehicle.slip;
  scratch.vehicleForward.set(Math.sin(travel), 0, Math.cos(travel));
  player.velocity.copy(scratch.vehicleForward).multiplyScalar(cityVehicle.speed);
  player.lastMove.copy(scratch.vehicleForward);
  player.walkBlend = 0;
  player.jumpQueued = false;
  player.jumpY = 0;
  player.verticalVelocity = 0;
  player.grounded = true;
  debugState.position = player.root.position.toArray();
  debugState.velocity = player.velocity.toArray();
  debugState.grounded = true;
  updateCityVehicleDebug();
}

// A stopped van stays where it fell until someone walks up to it.
// The normal use key only performs the action currently in reach.
function clearPushSpot(point, bay) {
  return (activePlaceId !== 'yoyle' || !waterAt(point)) && isClearCityVehicleExit(point, bay);
}

function pushInReach() {
  if (!hasVan() || cityVehicle.occupied || cityVehicle.push || cityVehicle.sinking ||
      !player.loaded || !player.grounded || player.swim || isSeated(player) ||
      world.insideHouseId || inLift() || onObservationDeck()) return null;
  return nearbyPush(player, cityVehicle, activePlaceId === 'yoyle' ? yoyle : null, clearPushSpot);
}

function startPush({ bay, spot }) {
  if (bay) {
    releaseRemoteDriver();
    yoyle.fleet.swap(bay, cityVehicle);
    yoyle.updateDistrict(player.root.position, cityVehicle.paint);
  }
  const van = cityVehicle;
  resetCityVehicleVisualState();
  van.push = {
    motion: beginVanPush(van, spot, exteriorColliders()), spot,
    start: player.root.position.clone(), yaw: player.root.rotation.y,
    position: van.root.position.clone(), rotation: van.root.rotation.clone(),
  };
  stopPlayerMotion();
  player.jumpQueued = false;
  player.walkBlend = player.waveTime = 0;
  updateEquippedGearVisibility();
  updateDoorPrompt();
}

function cancelPush() {
  const push = cityVehicle.push;
  if (!push) return;
  cityVehicle.root.position.copy(push.position);
  cityVehicle.root.rotation.copy(push.rotation);
  player.root.position.copy(push.start);
  player.root.rotation.y = push.yaw;
  cityVehicle.push = null;
  resetPushPose(player);
}

function advancePush(dt) {
  const van = cityVehicle;
  const { motion, start, yaw, spot } = van.push;
  const pose = stepVanPush(motion, dt);
  van.root.position.set(pose.x, pose.y, pose.z);
  van.root.rotation.set(pose.pitch, pose.heading, pose.roll, 'YXZ');
  // Once the player presses the button, plant the feet within arm's reach.
  const brace = THREE.MathUtils.smoothstep(pose.brace, 0, .85);
  player.root.position.set(THREE.MathUtils.lerp(start.x, spot.x, brace), 0,
    THREE.MathUtils.lerp(start.z, spot.z, brace));
  const turn = THREE.MathUtils.smoothstep(motion.time, 0, .18);
  player.root.rotation.y = yaw + Math.atan2(Math.sin(spot.yaw - yaw), Math.cos(spot.yaw - yaw)) * turn;
  player.jumpQueued = false;
  animatePushPose(player, pose, van.root);
  if (pose.done) {
    van.push = null;
    resetPushPose(player);
    van.heading = pose.heading;
    restoreVanAxles();
    resolveStreetContact(van.collisionHalfLength);
    checkVanPool(dt);
    stepLandingSprings(van.springs, pose, 0);
    // Play once at tire contact. A water landing already has a splash.
    if (!van.floating && !van.sinking) {
      const impact = Math.max(pose.frontImpact, pose.rearImpact);
      effects.play('landing', Math.min(.7, .43 + impact * .012), motion.side ? 1.04 : .96);
    }
    resolvePlayerCollisions();
    if (!van.pink) sendMultiplayerState(false, true, true);
  }
  debugState.position = player.root.position.toArray();
  updateCityVehicleVisuals(dt);
}

function restoreVanAxles() {
  cityVehicle.rollover = null;
  cityVehicle.root.rotation.set(0, cityVehicle.heading, 0, 'XYZ');
  cityVehicle.root.position.y = .08;
}

function rightVan() {
  // Keep the center of a sideways van over the same patch of street.
  if (cityVehicle.rollover?.side) shiftVanSideways(cityVehicle.rollover.sideCenter);
  restoreVanAxles();
  cityVehicle.speed = 0;
  resetCityVehicleVisualState();
}

// Pitch is measured about the center of mass. During a tumble use the
// projected front and rear of the body for street collisions, then move
// the mesh origin back under its axles. The driver's rig follows the root.
function advanceRollover(roll, dt, steering) {
  const van = cityVehicle;
  const { root, heading } = van;
  van.speed = roll.speed;
  van.slip = 0;
  updateCityVehicleSteering(dt, steering);
  yoyle.fleet.step(dt, van, yoyle);
  const offset = (roll.front + roll.rear) / 2;
  const forward = scratch.vehicleForward.set(Math.sin(heading), 0, Math.cos(heading));
  root.rotation.set(roll.angle, heading, 0, 'YXZ');
  root.position.addScaledVector(forward, roll.distance + offset);
  root.position.y = roll.height;
  resolveStreetContact((roll.front - roll.rear) / 2);
  root.position.addScaledVector(forward, -offset);
  // A natural touchdown keeps the driver's steering and the springs in motion.
  if (roll.settled && !roll.overturned) restoreVanAxles();
}

function updateFloatingVan(dt, throttle, steering) {
  const van = cityVehicle, f = van.floating, p = van.root.position;
  const water = waterSurface(f.pool);
  const height = water.heightAt(f.pool, p.x, p.z);
  const landed = stepFloat(f, p, throttle, steering, dt, height);
  van.speed = f.speed;
  van.heading = f.heading;
  van.root.rotation.set(f.pitch, f.heading, f.roll, 'YXZ');
  p.y = f.height;
  if (landed) {
    van.floating = null;
    van.root.rotation.set(0, van.heading, 0, 'XYZ');
    p.y = .08;
    resetCityVehicleVisualState();
    resolveCityVehicleCollisions();
    supportVanAtEdge(van.root, van.heading, true, waterAt);
  } else if (f.time >= f.wake) {
    f.wake = f.time + .18;
    water.vanSplash(f, p, false);
  }
}

function shiftVanSideways(distance) {
  const { root, heading } = cityVehicle;
  root.position.x += distance * Math.cos(heading);
  root.position.z -= distance * Math.sin(heading);
}

function advanceCityVehicle(dt, throttle, steering, boost) {
  if (cityVehicle.floating) {
    stepLandingSprings(cityVehicle.springs, null, dt);
    updateCityVehicleSteering(dt, steering);
    yoyle.fleet.step(dt, cityVehicle, yoyle);
    updateFloatingVan(dt, throttle, steering);
    updateTireMarks(dt, cityVehicle);
    return;
  }
  const corner = cityVehicle.rollover?.side ? cityVehicle.rollover : null;
  if (!corner) cityVehicle.rollover = stepVanRollover(cityVehicle.rollover, cityVehicle, throttle, steering, dt);
  if (!corner && cityVehicle.rollover) {
    stepLandingSprings(cityVehicle.springs, cityVehicle.rollover, dt);
    advanceRollover(cityVehicle.rollover, dt, steering);
    checkVanPool(dt);
    updateTireMarks(dt, cityVehicle);
    return;
  }
  // After the balance point the body slides to a stop. Turning the steering
  // wheel still moves the tires, but no longer steers the sliding chassis.
  const sliding = corner?.overturned;
  if (sliding) {
    cityVehicle.speed = Math.max(0, cityVehicle.speed - 14 * dt);
    // Friction bleeds off lateral momentum as the side panel takes the load.
    cityVehicle.slip *= Math.exp(-4 * dt);
    if (!cityVehicle.pink) restTurbo(cityVehicle.turbo, dt, boost);
  } else {
    cityVehicle.speed = cityVehicle.pink
      ? stepVanSpeed(cityVehicle.speed, throttle, steering, dt, cityVehicle.handbrake)
      : stepTurbo(cityVehicle.turbo, cityVehicle, throttle, steering, boost, dt);
  }
  updateCityVehicleSteering(dt, steering);
  const previousSlip = cityVehicle.slip;
  const recoil = activePlaceId === 'yoyle' ? yoyle.fleet.step(dt, cityVehicle, yoyle) : 0;
  const turnDelta = sliding ? 0 : stepVanTurn(cityVehicle, dt) + recoil;
  const movementHeading = cityVehicle.heading + (turnDelta - previousSlip - cityVehicle.slip) * .5;
  scratch.vehiclePreviousPosition.copy(cityVehicle.root.position);
  // Advance the original tire track, then pivot the mesh about its outer edge.
  if (corner) shiftVanSideways(-corner.offset);
  scratch.vehicleHeadingForward.set(Math.sin(cityVehicle.heading), 0, Math.cos(cityVehicle.heading));
  scratch.vehicleRearAxle
    .copy(cityVehicle.root.position)
    .addScaledVector(scratch.vehicleHeadingForward, cityVehicle.rearAxleOffset);
  scratch.vehicleForward.set(Math.sin(movementHeading), 0, Math.cos(movementHeading));
  scratch.vehicleRearAxle.addScaledVector(scratch.vehicleForward, cityVehicle.speed * dt);
  cityVehicle.heading += turnDelta;
  if (!pointer.active) world.yaw += turnDelta;
  scratch.vehicleHeadingForward.set(Math.sin(cityVehicle.heading), 0, Math.cos(cityVehicle.heading));
  cityVehicle.root.position
    .copy(scratch.vehicleRearAxle)
    .addScaledVector(scratch.vehicleHeadingForward, -cityVehicle.rearAxleOffset);

  const lean = stepCornerRoll(corner, cityVehicle, dt);
  stepLandingSprings(cityVehicle.springs, lean, dt);
  if (lean) {
    cityVehicle.rollover = lean;
    const outer = cityVehicle.wheelRigs.find(w => w.front && w.centerX * lean.side < 0);
    const pose = sideSupport(lean, getCityVehicleAckermannAngle(outer),
      cityVehicle.wheelBase, cityVehicle.rearAxleOffset);
    cityVehicle.root.rotation.set(pose.pitch, cityVehicle.heading, pose.angle, 'YXZ');
    cityVehicle.root.position.y = pose.height;
    shiftVanSideways(lean.offset + lean.sideCenter);
    resolveStreetContact(cityVehicle.collisionHalfLength);
    shiftVanSideways(-lean.sideCenter);
    if (lean.settled && !lean.overturned) restoreVanAxles();
  } else {
    cityVehicle.root.rotation.y = cityVehicle.heading;
    resolveStreetContact(cityVehicle.collisionHalfLength);
  }
  checkVanPool(dt);
  updateTireMarks(dt, cityVehicle);
  spinWheels(dt);
}

function resolveStreetContact(halfLength) {
  const bounds = getActivePlace().bounds;
  const headingCos = Math.abs(Math.cos(cityVehicle.heading));
  const headingSin = Math.abs(Math.sin(cityVehicle.heading));
  const marginX = headingCos * cityVehicle.collisionHalfWidth + headingSin * halfLength;
  const marginZ = headingSin * cityVehicle.collisionHalfWidth + headingCos * halfLength;
  const nextX = THREE.MathUtils.clamp(cityVehicle.root.position.x, bounds.minX + marginX, bounds.maxX - marginX);
  const nextZ = THREE.MathUtils.clamp(cityVehicle.root.position.z, bounds.minZ + marginZ, bounds.maxZ - marginZ);
  if (nextX !== cityVehicle.root.position.x || nextZ !== cityVehicle.root.position.z) {
    cityVehicle.root.position.x = nextX;
    cityVehicle.root.position.z = nextZ;
    cityVehicle.speed = Math.max(-REVERSE_LIMIT, -cityVehicle.speed * .12);
  }

  resolveCityVehicleCollisions(halfLength);
  if (cityVehicle.speed < 5) cityVehicle.slip = 0;
}

function checkVanPool(dt) {
  if (activePlaceId !== 'yoyle') return;
  // The tires lose support before the center crosses into the water.
  // Carry the last wheel-supported pose into the float or sink motion.
  const { root, heading, speed, pink } = cityVehicle;
  const pool = waterAt(root.position);
  if (cityVehicle.rollover) {
    if (!pool) return;
    rightVan();
  }
  const edge = supportVanAtEdge(root, heading, pink, waterAt);
  if (!pool) {
    // Drag only submerged tires. Reversing can still pull the van out.
    if (edge) cityVehicle.speed *= Math.exp(-edge.drag * dt);
    return;
  }

  root.userData.edge = null;
  if (pink) {
    cityVehicle.floating = floatVan(pool, heading, speed, edge);
  } else {
    cityVehicle.sinking = startVanSink(pool, root.position, heading, speed, false, edge);
    cityVehicle.speed = 0;
  }
  resetHandbrake();
  waterSurface(pool).vanSplash(cityVehicle.sinking || cityVehicle.floating, root.position, true);
  effects.play('splash', .72, .72);
}

function spinWheels(dt) {
  scratch.vehicleTravel.subVectors(cityVehicle.root.position, scratch.vehiclePreviousPosition);
  const signedTravel = THREE.MathUtils.clamp(
    scratch.vehicleTravel.dot(scratch.vehicleForward),
    -cityVehicle.maxReverseSpeed * dt * 1.5,
    cityVehicle.maxForwardSpeed * dt * 1.5,
  );
  cityVehicle.wheelSpin = THREE.MathUtils.euclideanModulo(
    cityVehicle.wheelSpin + signedTravel / 0.579 + Math.PI,
    Math.PI * 2,
  ) - Math.PI;
}

function recoverSunkenVan() {
  if (!cityVehicle.sinking) return;
  cityVehicle.sinking = null;
  const spot = nearbyParking(yoyle.plan, player.root.position, (p) =>
    !yoyle.nearby.some(box => !box.bush?.flat && vanContact(p, p.heading, box, 2.65, cityVehicle.collisionHalfLength + .4)));
  const { x, z, heading = 0 } = spot || PARKING;
  cityVehicle.root.position.set(x, .08, z);
  cityVehicle.root.rotation.set(0, heading, 0);
  cityVehicle.heading = heading;
  cityVehicle.speed = cityVehicle.wheelSpin = 0;
  resetCityVehicleVisualState();
  if (!cityVehicle.pink) sendMultiplayerState(false, true);
}

function updateSinkingVan(dt) {
  const { root, heading, sinking } = cityVehicle;
  sinking.time += dt;
  if (sinking.time >= 9) {
    recoverSunkenVan();
    return;
  }
  const pose = vanSinkPose(sinking, sinking.time);
  root.position.set(pose.x, pose.y, pose.z);
  root.rotation.set(pose.pitch, heading, pose.roll, 'YXZ');
  if (sinking.time >= sinking.nextBubble && sinking.time < 5.5) {
    waterSurface(sinking.pool).vanSplash(sinking, root.position, false);
    sinking.nextBubble += .19;
  }
  if (!cityVehicle.occupied) return;
  if (sinking.time < VAN_EXIT_TIME) {
    syncPlayerToCityVehicle();
    return;
  }

  // Pull the driver clear of the door and use the normal swim controls.
  exitCityVehicle({ placeBesideVan: false });
  const exit = vanDriverExit(sinking, pose);
  player.root.position.set(exit.x, 0, exit.z);
  player.verticalVelocity = -4;
  world.cameraSnap = false;
}

function updateCityVehicleSteering(dt, steering) {
  // The rack can turn freely while the front tires have no grip. Steering
  // changes the path again once the road model takes over.
  const unloaded = cityVehicle.rollover && !cityVehicle.rollover.frontGrounded;
  cityVehicle.steeringVisual = stepSteering(
    cityVehicle.steeringVisual, cityVehicle.occupied ? steering : 0,
    unloaded ? 0 : cityVehicle.speed, cityVehicle.wheelBase, dt,
  );
}

function getCityVehicleAckermannAngle(wheel) {
  if (!wheel.front || Math.abs(cityVehicle.steeringVisual) < 0.0001) return 0;

  const signedTurnRadius = cityVehicle.wheelBase / Math.tan(cityVehicle.steeringVisual);
  return Math.atan(cityVehicle.wheelBase / (signedTurnRadius - wheel.centerX));
}

function updateCityVehicleVisuals(dt, acceleration = 0, lateralAcceleration = 0) {
  if (!cityVehicle.occupied) {
    stepLandingSprings(cityVehicle.springs, null, dt);
    updateCityVehicleSteering(dt, 0);
    cityVehicle.turnRate = 0;
    cityVehicle.lateralAcceleration = 0;
  }

  const loaded = cityVehicle.occupied && !cityVehicle.rollover;
  const targetPitch = loaded
    ? THREE.MathUtils.clamp(-acceleration * 0.0018, -0.045, 0.055)
    : 0;
  const targetHeave = loaded
    ? THREE.MathUtils.clamp(acceleration * 0.0015, -0.035, 0.04)
    : 0;
  const rollLimit = cornerRollLimit(cityVehicle);
  const targetRoll = loaded || cityVehicle.rollover?.side
    ? THREE.MathUtils.clamp(lateralAcceleration * (cityVehicle.pink ? .0028 : .0055), -rollLimit, rollLimit)
    : 0;

  cityVehicle.bodyPitch = dampValue(cityVehicle.bodyPitch, targetPitch, targetPitch === 0 ? 6 : 9, dt);
  cityVehicle.bodyHeave = dampValue(cityVehicle.bodyHeave, targetHeave, targetHeave === 0 ? 6 : 8, dt);
  cityVehicle.bodyRoll = dampValue(cityVehicle.bodyRoll, targetRoll, targetRoll === 0 ? 5 : 7, dt);
  // Keep the sprung cabin separate from the rigid tire contact points.
  // Fade travel out as the bumpers take over supporting the van.
  const { visualRoot, springs, rollover } = cityVehicle;
  const weight = rollover ? THREE.MathUtils.smoothstep(Math.cos(rollover.angle), .98, .998) : 1;
  visualRoot.rotation.x = (cityVehicle.bodyPitch + springs.pitch) * weight;
  visualRoot.rotation.z = !cityVehicle.pink && !cityVehicle.occupied && remoteDriver()
    ? cityVehicle.remoteLean ?? 0 : cityVehicle.bodyRoll * weight;
  visualRoot.position.y = (cityVehicle.bodyHeave + springs.heave) * weight;
  cityVehicle.driverRig?.steer(cityVehicle.steeringVisual);

  fitEdgeSuspension(cityVehicle);
  for (const wheel of cityVehicle.wheelRigs) {
    wheel.steeringPivot.rotation.y = getCityVehicleAckermannAngle(wheel);
    wheel.rollPivot.rotation.x = cityVehicle.wheelSpin;
  }
}

function resetHandbrake() {
  cityVehicle.handbrake = false;
  cityVehicle.slip = 0;
}

function resetCityVehicleVisualState() {
  resetHandbrake();
  cityVehicle.steeringVisual = 0;
  cityVehicle.driverRig?.steer(0);
  cityVehicle.springs = createLandingSprings();
  cityVehicle.bodyPitch = 0;
  cityVehicle.bodyHeave = 0;
  cityVehicle.bodyRoll = 0;
  cityVehicle.visualRoot.position.y = 0;
  cityVehicle.visualRoot.rotation.x = 0;
  cityVehicle.visualRoot.rotation.z = 0;

  for (const wheel of cityVehicle.wheelRigs) {
    wheel.steeringPivot.rotation.y = 0;
  }
}

function resolveCityVehicleCollisions(collisionHalfLength = cityVehicle.collisionHalfLength) {
  const { root, heading, collisionHalfWidth } = cityVehicle;
  const obstacles = exteriorColliders();
  for (let i = 0; i < obstacles.length; i++) {
    const collider = obstacles[i];
    if (collider.pool || collider.river) continue;
    const hit = vanContact(root.position, heading, collider, collisionHalfWidth, collisionHalfLength);
    if (!hit) continue;
    if (activePlaceId === 'city' && cityProps.hit(collider, cityVehicle, hit)) continue;
    if (activePlaceId === 'yoyle' && yoyle.signals.hit(collider, cityVehicle, hit)) {
      yoyle.sparks.strike(collider);
      effects.play('zap', .82);
      i--; // The broken post was removed from the live collision list.
      continue;
    }
    if (collider.tree) treeBonk(collider, cityVehicle.speed);
    if (collider.tree?.(cityVehicle, hit)) {
      // Yoyle's live district list shrank. Object City uses a filtered copy.
      if (obstacles[i] !== collider) i--;
      continue;
    }
    if (collider.bush) {
      yoyle.flattenBush(collider.bush, root.position, heading, collisionHalfWidth, collisionHalfLength);
      continue;
    }
    root.position.x += hit.x * hit.depth;
    root.position.z += hit.z * hit.depth;
    if (activePlaceId === 'yoyle' && yoyle.fleet.impact(cityVehicle, collider, hit)) continue;
    // A brush along the side should slide. Only remove incoming speed.
    const travel = heading - cityVehicle.slip;
    const approach = -(hit.x * Math.sin(travel) + hit.z * Math.cos(travel)) * Math.sign(cityVehicle.speed);
    if (approach > 0.65) cityVehicle.speed = 0;
    else if (approach > 0) cityVehicle.speed *= 1 - Math.min(.12, hit.depth * approach);
  }
}

function syncPlayerToCityVehicle() {
  cityVehicle.driverSeat.getWorldPosition(scratch.driverSeat);
  cityVehicle.driverSeat.getWorldQuaternion(scratch.driverSeatQuaternion);
  player.root.position.copy(scratch.driverSeat);
  player.root.quaternion.copy(scratch.driverSeatQuaternion);
  cityVehicle.driverRig.seat(player);
  const [left, right] = cityVehicle.driverRig.sides;
  debugState.limbs = {
    leftArmX: left.arm.rotation.x,
    leftArmY: left.arm.rotation.y,
    leftArmZ: left.arm.rotation.z,
    rightArmX: right.arm.rotation.x,
    rightArmY: right.arm.rotation.y,
    rightArmZ: right.arm.rotation.z,
    leftLegX: left.thigh.rotation.x,
    rightLegX: right.thigh.rotation.x,
    waveTime: 0,
    waveHelperVisible: false,
    waveHelperZ: 0,
  };
}

function getCityVehicleDoorPosition(target) {
  cityVehicle.root.updateMatrixWorld(true);
  target.set(2.72, 0, vanDoorZ(cityVehicle.pink));
  return cityVehicle.root.localToWorld(target);
}

function getCityVehicleExitPosition(target) {
  if (cityVehicle.rollover?.settled) {
    return overturnedExit(cityVehicle, player.characterId, clearPushSpot);
  }
  cityVehicle.root.updateMatrixWorld(true);
  const beside = vanDoorZ(cityVehicle.pink) - .05;
  const beyond = cityVehicle.collisionHalfLength + 1.2;
  const candidates = [
    [3.45, 0, beside],
    [-3.45, 0, beside],
    [0, 0, beyond],
    [0, 0, -beyond],
  ];

  for (const candidate of candidates) {
    target.set(...candidate);
    cityVehicle.root.localToWorld(target);
    if (isClearCityVehicleExit(target)) return target;
  }

  return null;
}

function isClearCityVehicleExit(position, ignore = null) {
  const playerRadius = 0.55;
  const bounds = getActivePlace().bounds;
  if (
    position.x < bounds.minX + playerRadius ||
    position.x > bounds.maxX - playerRadius ||
    position.z < bounds.minZ + playerRadius ||
    position.z > bounds.maxZ - playerRadius
  ) {
    return false;
  }

  for (const collider of exteriorColliders()) {
    if (collider === ignore || collider.bush?.flat || ((cityVehicle.floating || cityVehicle.rollover) && (collider.pool || collider.river))) continue;
    const dx = position.x - collider.x;
    const dz = position.z - collider.z;
    const cos = Math.cos(collider.rotation);
    const sin = Math.sin(collider.rotation);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;
    if (
      Math.abs(localX) <= collider.halfX + playerRadius &&
      Math.abs(localZ) <= collider.halfZ + playerRadius
    ) {
      return false;
    }
  }

  return true;
}

function updateCityVehicleDebug() {
  cityVehicle.root.updateMatrixWorld(true);
  cityVehicle.driverSeat.getWorldPosition(scratch.driverSeat);
  debugState.passenger = riding();
  debugState.rideDriver = remoteDriver() || null;
  debugState.ridePosition = riding() ? vanPose(vanInteriors.active.van) : null;
  debugState.vanLoaded = cityVehicle.loaded;
  debugState.vanLoadError = cityVehicle.loadError;
  debugState.vanVisible = Boolean(
    cityVehicle.loaded &&
      !document.body.classList.contains('home-active') &&
      hasVan() && !onObservationDeck() &&
      !world.insideHouseId,
  );
  debugState.vanPosition = cityVehicle.root.position.toArray();
  debugState.vanYaw = cityVehicle.root.rotation.y;
  debugState.driving = cityVehicle.occupied;
  debugState.vanSinking = Boolean(cityVehicle.sinking);
  debugState.vanFloating = Boolean(cityVehicle.floating);
  debugState.pushingVan = !!cityVehicle.push;
  debugState.vanOverturned = !!cityVehicle.rollover?.overturned;
  debugState.vehicleSpeed = cityVehicle.speed;
  debugState.turboActive = cityVehicle.turbo.active;
  debugState.turboCharge = cityVehicle.turbo.charge;
  debugState.vehicleAcceleration = cityVehicle.acceleration;
  debugState.vehicleSteering = cityVehicle.steeringVisual;
  debugState.vehicleHandbrake = cityVehicle.handbrake;
  debugState.vehicleSlip = cityVehicle.slip;
  debugState.vehicleTurnRate = cityVehicle.turnRate;
  debugState.vehicleTurnRadius = Math.abs(cityVehicle.turnRate) > 0.0001
    ? Math.abs(cityVehicle.speed / cityVehicle.turnRate)
    : null;
  debugState.vehicleLateralAcceleration = cityVehicle.lateralAcceleration;
  debugState.frontWheelAngle = cityVehicle.steeringVisual;
  debugState.frontWheelLeftAngle = cityVehicle.wheelRigs.find(
    (wheel) => wheel.front && wheel.centerX > 0,
  )?.steeringPivot.rotation.y || 0;
  debugState.frontWheelRightAngle = cityVehicle.wheelRigs.find(
    (wheel) => wheel.front && wheel.centerX < 0,
  )?.steeringPivot.rotation.y || 0;
  debugState.wheelSpin = cityVehicle.wheelSpin;
  debugState.wheelRigCount = cityVehicle.wheelRigs.length;
  debugState.wheelMeshCount = cityVehicle.wheelRigs.reduce((count, wheel) => count + wheel.meshCount, 0);
  debugState.vanBodyPitch = cityVehicle.visualRoot.rotation.x;
  debugState.vanBodyHeave = cityVehicle.visualRoot.position.y;
  debugState.vanBodyRoll = cityVehicle.visualRoot.rotation.z;
  debugState.driverSeatPosition = scratch.driverSeat.toArray();
  debugState.driverSeatDistance = cityVehicle.occupied
    ? player.root.position.distanceTo(scratch.driverSeat)
    : null;
}

function animateRig(phase, blend, speedRatio, idleTime, dt, rigPlayer = player) {
  if (!rigPlayer.parts) return;

  const airborne = rigPlayer.grounded ? 0 : 1;
  const walkBlend = airborne ? blend * 0.25 : blend;
  const stride = Math.sin(phase);
  const counterStride = Math.sin(phase + Math.PI);
  // Pen's source arms point straight out along X. Fold them down at the
  // shoulders before swinging them forward and back, opposite each leg.
  const pen = rigPlayer.characterId === 'pen';
  const armsDown = pen || rigPlayer.characterId === 'liy';
  const spread = restArmSpread(rigPlayer.characterId);
  const armAmount = (pen ? .34 : armsDown ? .64 : .42) * walkBlend;
  const legAmount = 0.34 * walkBlend;
  const sideAmount = 0.08 * walkBlend;
  const idleSway = Math.sin(idleTime * 1.45) * 0.018 * (1 - blend);
  const walkLean = speedRatio * walkBlend;
  const airLift = airborne * 0.16;
  const airTuck = airborne * THREE.MathUtils.clamp(rigPlayer.verticalVelocity / 6.8, -0.35, 1);
  const waveTime = Math.max(rigPlayer.waveTime || 0, 0);
  const wave = getWaveMotion(rigPlayer, waveTime);
  rigPlayer.waveTime = Math.max(0, waveTime - dt);

  animateArm(
    rigPlayer.parts.leftArm,
    armsDown ? counterStride * armAmount : airborne * -0.08,
    armsDown ? 0 : stride * 0.16 * walkBlend,
    armsDown ? -spread - airLift + idleSway : counterStride * armAmount + idleSway + airLift,
    wave,
    'leftArm',
    dt,
  );
  animateArm(
    rigPlayer.parts.rightArm,
    armsDown ? stride * armAmount : airborne * -0.08,
    armsDown ? 0 : counterStride * 0.16 * walkBlend,
    armsDown ? spread + airLift - idleSway : stride * armAmount - idleSway - airLift,
    wave,
    'rightArm',
    dt,
  );
  dampRotation(
    rigPlayer.parts.leftLeg,
    stride * legAmount + airTuck * 0.16,
    0,
    stride * sideAmount + 0.025 * walkLean,
    16,
    dt,
  );
  dampRotation(
    rigPlayer.parts.rightLeg,
    counterStride * legAmount - airTuck * 0.16,
    0,
    counterStride * sideAmount - 0.025 * walkLean,
    16,
    dt,
  );
  updateWaveHelper(rigPlayer.parts.waveHelper, wave, dt);

  if (rigPlayer === player) {
    debugState.limbs = {
      leftArmX: player.parts.leftArm.rotation.x,
      leftArmY: player.parts.leftArm.rotation.y,
      leftArmZ: player.parts.leftArm.rotation.z,
      rightArmX: player.parts.rightArm.rotation.x,
      rightArmY: player.parts.rightArm.rotation.y,
      rightArmZ: player.parts.rightArm.rotation.z,
      leftLegX: player.parts.leftLeg.rotation.x,
      rightLegX: player.parts.rightLeg.rotation.x,
      waveTime: player.waveTime,
      waveHelperVisible: Boolean(player.parts.waveHelper?.visible),
      waveHelperZ: player.parts.waveHelper?.rotation.z || 0,
    };
  }
}

function getWaveMotion(rigPlayer, waveTime) {
  const character = characters[rigPlayer.characterId] || characters.pen;
  const profile = character.wave || characters.pen.wave;
  const waveElapsed = waveDuration - waveTime;
  const waveProgress = THREE.MathUtils.clamp(waveElapsed / waveDuration, 0, 1);
  const blend =
    THREE.MathUtils.smoothstep(waveProgress, 0, 0.1) *
    (1 - THREE.MathUtils.smoothstep(waveProgress, 0.74, 1));
  const beat = Math.sin(waveElapsed * 44);

  return { beat, blend, profile };
}

function animateArm(part, normalX, normalY, normalZ, wave, armName, dt) {
  if (!part) return;
  const waveAmount = getArmWaveAmount(wave.profile, armName);
  const waveBlend = wave.blend * waveAmount;
  const armSide = armName === 'leftArm' ? -1 : 1;
  const primarySide = wave.profile.arm === armName ? 1 : -1;
  const targetX = THREE.MathUtils.lerp(normalX, wave.profile.x, waveBlend);
  const targetY = THREE.MathUtils.lerp(
    normalY,
    wave.profile.y + wave.beat * wave.profile.wagY * primarySide,
    waveBlend,
  );
  const targetZ = THREE.MathUtils.lerp(
    normalZ,
    armSide * (wave.profile.z + wave.beat * wave.profile.wagZ * primarySide),
    waveBlend,
  );
  dampRotation(part, targetX, targetY, targetZ, waveBlend > 0.001 ? 38 : 16, dt);
  dampArmPosition(part, wave, armSide, waveAmount, dt);
}

function getArmWaveAmount(profile, armName) {
  if (profile.arm === armName) return 1;
  if (profile.secondaryArm === armName) return profile.secondaryAmount || 0.25;
  return 0;
}

function dampArmPosition(part, wave, armSide, waveAmount, dt) {
  const basePosition = part.userData.basePosition || part.position;
  const waveBlend = wave.blend * waveAmount;
  const sideOffset = (wave.profile.positionSide || 0) * armSide * waveBlend;
  const liftOffset = (wave.profile.positionLift || 0) * waveBlend;

  part.position.x = dampValue(part.position.x, basePosition.x + sideOffset, 30, dt);
  part.position.y = dampValue(part.position.y, basePosition.y + liftOffset, 30, dt);
  part.position.z = dampValue(part.position.z, basePosition.z, 30, dt);
}

function updateWaveHelper(helper, wave, dt) {
  if (!helper) return;

  const active = wave.profile.helper && wave.blend > 0.02;
  const side = helper.userData.side || -1;
  const basePosition = helper.userData.basePosition || helper.position;
  const targetZ = active ? side * 1.23 + wave.beat * 0.5 : 0;
  const targetX = active ? -0.28 * wave.blend : 0;
  const targetY = active ? wave.beat * 0.22 : 0;
  const sideOffset = active ? side * 0.05 * wave.blend : 0;
  const liftOffset = active ? 0.13 * wave.blend : 0;

  helper.visible = active;
  helper.rotation.x = dampValue(helper.rotation.x, targetX, 40, dt);
  helper.rotation.y = dampValue(helper.rotation.y, targetY, 40, dt);
  helper.rotation.z = dampAngle(helper.rotation.z, targetZ, 44, dt);
  helper.position.x = dampValue(helper.position.x, basePosition.x + sideOffset, 36, dt);
  helper.position.y = dampValue(helper.position.y, basePosition.y + liftOffset, 36, dt);
  helper.position.z = dampValue(helper.position.z, basePosition.z - 0.08 * wave.blend, 36, dt);
}

function updateCameraControls(dt) {
  if (settings.controlMode === 'pc') {
    const yawLeft = keys.has('KeyQ') ? 1 : 0;
    const yawRight = keys.has('KeyE') ? 1 : 0;
    world.yaw += (yawLeft - yawRight) * dt * 2.4;
  }

  if (settings.controlMode === 'controller' && gamepadState.connected) {
    const yawSpeed = world.insideHouseId ? 2.9 : 2.35;
    const pitchSpeed = world.insideHouseId ? 2.1 : 1.75;
    world.yaw -= gamepadState.lookX * dt * yawSpeed;
    adjustCameraPitch(gamepadState.lookY * dt * pitchSpeed);
  }
}

// City lots are axis-aligned. Stop just short of the first wall between the
// player and the orbit camera, even while turning or easing around a corner.
function shortenCameraPath(target, eye, obstacles) {
  const { cameraRay: ray, cameraHit: hit, cameraWall: wall } = scratch;
  ray.origin.copy(target);
  ray.direction.subVectors(eye, target).normalize();
  let distance = eye.distanceTo(target);
  for (const { x, z, halfX, halfZ, height = 17, minY } of obstacles) {
    if (height <= 4 || (halfX < 1 && minY === undefined)) continue;
    if (Math.abs(x-target.x) > halfX+distance+1 || Math.abs(z-target.z) > halfZ+distance+1) continue;
    wall.min.set(x - halfX - .28, minY === undefined ? 0 : minY - .28, z - halfZ - .28);
    wall.max.set(x + halfX + .28, height, z + halfZ + .28);
    if (ray.intersectBox(wall, hit)) distance = Math.min(distance, target.distanceTo(hit) - .15);
  }
  ray.at(Math.max(.17, distance), eye);
  return distance;
}

function updateCamera(dt) {
  updateCameraMode();

  if (world.insideHouseId || onObservationDeck() || inLift() || inBakery()) {
    const cabin = vanInteriors?.active;
    if (cabin?.recovery?.busy) {
      cabin.recovery.frame(camera);
      return;
    }
    const eyeHeight = !cabin ? 2.12 : cabin.pink ? 2.45 : isSeated(player) ? 2.43 : SUPERVAN_EYE_HEIGHT;
    scratch.cameraTarget.set(
      player.root.position.x,
      player.root.position.y + eyeHeight,
      player.root.position.z,
    );
    getFirstPersonDirection(scratch.viewDirection);

    if (world.cameraSnap) {
      camera.position.copy(scratch.cameraTarget);
    } else {
      camera.position.lerp(scratch.cameraTarget, 1 - Math.exp(-22 * dt));
    }

    scratch.cameraOffset.copy(camera.position).add(scratch.viewDirection);
    camera.lookAt(scratch.cameraOffset);
    world.cameraSnap = false;
    return;
  }

  const valley = activePlaceId === 'yoyle';
  const driving = cityVehicle.occupied;
  const swimming = Boolean(player.swim);
  const depth = swimming ? THREE.MathUtils.smoothstep(-player.root.position.y, 1.7, 3.7) : 0;
  // Look through the surface when diving. Keep the player's chosen orbit on exit.
  const pitch = swimming
    ? THREE.MathUtils.clamp(world.pitch + .38 + .37 * depth, -.22 + .55 * depth, 1.51)
    : world.pitch;
  const overhead = THREE.MathUtils.smoothstep(pitch, .6, 1.51);
  const lookingUp = THREE.MathUtils.smoothstep(-pitch, .32, 1.51);
  // Ease the lens under the station roof on approach. Preserve the
  // player's zoom setting and restore the full orbit when they walk away.
  const platform = activePlaceId === 'city' && !driving ? rail.platformView(player.root.position) : 0;
  const distance = (driving ? Math.max(world.cameraDistance, 15) : world.cameraDistance * (1 - .25 * platform)) + overhead * 7;
  const horizontalDistance = Math.max(driving ? 6 * lookingUp : 0, Math.cos(pitch) * distance);
  const normalAim = valley ? (driving ? 4.15 : 4.8) : (driving ? 1.85 : 1.55 + .55 * platform);
  // Keep the lens aimed at the diver even below the depth of a lane pool.
  const targetHeight = swimming ? Math.min(.24 - depth * 2.4, player.root.position.y + 1.6)
    : THREE.MathUtils.lerp(normalAim, driving ? 6 : 4.8, lookingUp);
  const cameraHeight = swimming ? 4.8 : valley ? (driving ? 5 : 1.15)
    : driving ? 5.2 : THREE.MathUtils.lerp(world.cameraHeight, .9, platform);
  scratch.cameraOffset.set(
    Math.sin(world.yaw) * horizontalDistance,
    cameraHeight + Math.sin(pitch) * distance,
    Math.cos(world.yaw) * horizontalDistance,
  );

  scratch.cameraTarget.set(
    player.root.position.x,
    player.groundedY + targetHeight,
    player.root.position.z,
  );

  if (driving && (cityVehicle.pink || cityVehicle.rollover?.side)) {
    // Track the center of mass. Ease the Supervan camera away from its
    // usual off-center driver target as the inside tires start to lift.
    const { heading, root, rollover } = cityVehicle;
    const offset = rollover?.centerOffset ?? 0;
    const side = rollover?.sideCenter ?? 0;
    const weight = cityVehicle.pink ? 1 : THREE.MathUtils.smoothstep(Math.abs(rollover.angle), 0, .65);
    const x = root.position.x + offset * Math.sin(heading) + side * Math.cos(heading);
    const z = root.position.z + offset * Math.cos(heading) - side * Math.sin(heading);
    scratch.cameraTarget.x = THREE.MathUtils.lerp(scratch.cameraTarget.x, x, weight);
    scratch.cameraTarget.z = THREE.MathUtils.lerp(scratch.cameraTarget.z, z, weight);
  }
  if (player.swim?.pool.oil) {
    // Look down into the well when diving near the rim, or when the
    // camera would pass through the column while circling the fountain.
    const b = player.swim.pool, p = player.root.position;
    const dx = p.x-b.x, dz = p.z-b.z;
    const facing = -(dx*Math.sin(world.yaw) + dz*Math.cos(world.yaw)) / Math.hypot(dx, dz);
    const above = Math.max(depth, THREE.MathUtils.smoothstep(facing, .37, .8));
    const reach = THREE.MathUtils.lerp(Math.min(horizontalDistance,8.7), .45, above);
    scratch.cameraOffset.set(Math.sin(world.yaw)*reach,
      THREE.MathUtils.lerp(5.7 + Math.sin(pitch)*7, 11, above), Math.cos(world.yaw)*reach);
    scratch.cameraTarget.y = 1.18 - depth*3.38;
  }
  const desiredCamera = scratch.desiredCamera.addVectors(scratch.cameraTarget, scratch.cameraOffset);
  let obstacles = hasVan() ? exteriorColliders() : null;
  if (activePlaceId === 'city') obstacles.push(...rail.cameraBounds);
  if (valley) {
    const b = yoyle.plan.bakery;
    if (Math.abs(player.root.position.x - b.x) < 52 && Math.abs(player.root.position.z - b.z) < 62) {
      // Keep the orbit outside the shop even when the ray threads the open door.
      obstacles = [...obstacles, yoyle.bakeryCameraBox];
    }
  }
  if (obstacles) {
    const clearance = shortenCameraPath(scratch.cameraTarget, desiredCamera, obstacles);
    // Aim at the character instead of the skyline when a wall forces a close-up.
    if (valley && !driving && !swimming) {
      const drop = (targetHeight - 1.75) * (1 - THREE.MathUtils.smoothstep(clearance, 3, 11));
      scratch.cameraTarget.y -= drop;
      desiredCamera.y -= drop;
    }
  }
  // Keep low angles above pavement, even in maps without city obstacles.
  desiredCamera.y = Math.max(.6, desiredCamera.y);
  if (world.cameraSnap) {
    camera.position.copy(desiredCamera);
  } else {
    const follow = 10 + 24 * Math.max(overhead, lookingUp);
    camera.position.lerp(desiredCamera, 1 - Math.exp(-follow * dt));
  }
  if (obstacles) {
    // Damping during a turn can still take the eye through a corner.
    const clearance = shortenCameraPath(scratch.cameraTarget, camera.position, obstacles);
    if (clearance < 1.1 && !cityVehicle.occupied) player.pivot.visible = false;
  }
  // At a steep upward angle the character would fill the lens from below.
  if (!driving && camera.position.y < player.root.position.y + 3.5 &&
      Math.hypot(camera.position.x - player.root.position.x, camera.position.z - player.root.position.z) < 2.5) {
    player.pivot.visible = false;
  }
  camera.lookAt(scratch.cameraTarget);
  world.cameraSnap = false;
}

function updateCameraMode() {
  const firstPerson = Boolean(world.insideHouseId) || onObservationDeck() || inLift() || inBakery();
  player.pivot.visible = !firstPerson;
  debugState.cameraMode = firstPerson ? 'first-person' : 'third-person';
}

function getFirstPersonDirection(target) {
  const horizontal = Math.cos(world.pitch);
  return target
    .set(
      -Math.sin(world.yaw) * horizontal,
      Math.sin(world.pitch),
      -Math.cos(world.yaw) * horizontal,
    )
    .normalize();
}

// Down raises an orbit camera, but tilts the view down in first person.
function adjustCameraPitch(delta) {
  const firstPerson = world.insideHouseId || onObservationDeck() || inLift() || inBakery();
  world.pitch = clampCameraPitch(world.pitch + (firstPerson ? -delta : delta));
}

function clampCameraPitch(value) {
  // Stay just shy of vertical to keep the horizontal movement direction stable.
  return THREE.MathUtils.clamp(value, -1.51, 1.51);
}

function dampAngle(current, target, lambda, dt) {
  let delta = target - current;

  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;

  return current + delta * (1 - Math.exp(-lambda * dt));
}

function dampRotation(target, x, y, z, lambda, dt) {
  target.rotation.x = dampValue(target.rotation.x, x, lambda, dt);
  target.rotation.y = dampValue(target.rotation.y, y, lambda, dt);
  target.rotation.z = dampValue(target.rotation.z, z, lambda, dt);
}

function dampValue(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  resizeShopPreview();
}
