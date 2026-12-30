import { siteYear } from './site-dates.js';

// Newest first. The front page shows the first four headlines.
export const newsPosts = [
  {
    id: 'video-comments',
    title: 'Comment on videos and rate them',
    date: 'Dec 30, 2026',
    build: 39,
    body: 'Open a recording in Videos to read the comments. Sign in to post, reply or delete your own comments. Choose Like or Dislike to rate the video. Click your choice again to undo it, or choose the other button to switch. The Videos page shows the totals for each recording.',
  },
  {
    id: 'map-teleport',
    title: 'Teleport from the Yoyle City map',
    date: 'Dec 30, 2026',
    build: 38,
    body: 'Open the map with V and choose a stop or drop a pin. Click Teleport or press T to go there on foot. On a controller, open the map with View, highlight a stop and press RT. You can also reopen a saved route and press RT. Any van you were driving stays behind. Close the map as usual to follow directions instead.',
  },
  {
    id: 'player-videos',
    title: 'Share your recordings in Videos',
    date: 'Dec 29, 2026',
    build: 37,
    body: 'Open Videos to watch player recordings or share your own on the local server. Choose a WebM or MP4 up to 100 MB, preview it and select Post Video. Filter by place or delete your own posts. Anyone can read Comments and Forum threads. Sign in to post or reply, and select an author to see their page. Posts now show the year.',
  },
  {
    id: 'river-bridges',
    title: 'Dive deeper in the Yoyle River',
    date: 'Dec 29, 2026',
    build: 36,
    body: 'You can swim deeper under all eight bridges. Release Dive to let the current carry you out, or hold Space or controller A to swim clear and surface. You can climb out along either bank again.',
  },
  {
    id: 'follow-replies',
    title: 'Follow a reply back to its post',
    date: 'Dec 29, 2026',
    build: 35,
    body: 'In the Forum or Comments, select “In reply to” to jump to the exact post someone answered. Choose Back to reply to return. You can follow several replies in a row and retrace them without losing your draft.',
  },
  {
    id: 'discussion-drafts',
    title: 'Keep your place in a discussion',
    date: 'Dec 29, 2026',
    build: 34,
    body: 'Refresh a discussion without leaving the page. Map comments now remember separate drafts for each reply until you reload or change accounts. Other guests appear as Guest. Opening a different page starts you at the top, and posting a comment takes you to it.',
  },
  {
    id: 'forum-replies',
    title: 'Join a Forum thread',
    date: 'Dec 29, 2026',
    build: 34,
    body: 'Open a thread by its title or reply count. Use Reply on the original post or on any response. You can cancel and come back to your draft while the page stays open. Choose Delete to remove your own reply without removing anyone else’s.',
  },
  {
    id: 'delete-comments',
    title: 'Delete your own comments',
    date: 'Dec 29, 2026',
    build: 33,
    body: 'In General or on any map, choose Delete next to your comment or reply and confirm. If someone replied, their message stays in the thread. Guests can remove new posts from the browser they used to write them.',
  },
  {
    id: 'central-station',
    title: 'Trains leave Central Station',
    date: 'Dec 29, 2026',
    build: 32,
    body: 'Follow the yellow Trains signs from the Gear Shop to the south edge of Objexx City. Walk up to any open door and press F or controller X. Pick Yoyle City or Objexx Test Place from the Games cards, then watch the train head into the tunnel. Come back through Games and you’ll be on the platform.',
  },
  {
    id: 'city-streets',
    title: 'A new look for Objexx City',
    date: 'Dec 29, 2026',
    build: 32,
    body: 'The clock tower and station clock now tell your local time. Look for new shopfronts, rooftops, trees and a turning Ferris wheel. Take a seat on a bench with F or X. The Supervan can send benches skidding and knock streetlights and traffic lights out with a shower of sparks. In both cities, a falling tree can bring down its neighbor. The biggest ones just sway.',
  },
  {
    id: 'yoyle-oil',
    title: 'Take a dip in Yoyle Oil',
    date: 'Dec 29, 2026',
    build: 32,
    body: 'Find Yoyle Fountain on the visitor map. Jump over the turquoise rim or press F or controller X to climb in. You float a little higher in the oil. Swim around the vine-covered pillar, watch the ripples and hold C or LT to dive. Use F or X at the edge to climb out.',
  },
  {
    id: 'place-comments',
    title: 'Map comments and live counts',
    date: 'Dec 29, 2026',
    build: 32,
    body: 'Check Playing Now on Home for the total or open Games for a count on each map. The Online list counts you too. Each map has a Comments button where you can start a conversation or reply to a post. Your old comments are in General. There’s a new Dev Note on Home.',
  },
  {
    id: 'news-builds',
    title: 'Build numbers in News',
    date: 'Dec 29, 2026',
    build: 31,
    body: 'Look beside the date to see which build introduced a feature. Yoyle City arrived in Build 17 and the pink FreeSmart Van followed in Build 22. You can check your current build beside the Objexx logo.',
  },
  {
    id: 'yoyle-city',
    title: 'Yoyle City added to Games',
    date: 'Dec 29, 2026',
    build: 17,
    body: 'Welcome to Yoyleland! Choose Yoyle City in Games to explore the purple hills, the river and its eight bridges. For a view of all 63,998 buildings, ride the glass elevator up Yoyle Needy. The city directory still lists every business as open.',
  },
  {
    id: 'freesmart-van',
    title: 'FreeSmart Van added',
    date: 'Dec 29, 2026',
    build: 22,
    body: 'Look for the short pink FreeSmart Van in every ring of Yoyle City. Open the map and pick the van button to find one nearby. Take it down to the river and try driving in. It floats. We checked the Supervan too. It sinks.',
  },
  {
    id: 'supervan-benches',
    title: 'Room for ten in the Supervan',
    date: 'Dec 29, 2026',
    build: 29,
    body: 'One driver, nine passengers. Board through the back doors while the Supervan is stopped. Press F or controller X beside a bench to slide in. The stars blink, the lights chase each other around the windows and you can watch the city go by. Look for the Leg-powered Recovery Center by the rear doors.',
  },
  {
    id: 'turbo',
    title: 'Turbo, drifts and rollovers',
    date: 'Dec 29, 2026',
    build: 26,
    body: 'Hold W and Shift or RT and RB on a straight road to boost the Supervan. Turn and hold Space or A to drift. A hard drift at top speed can tip it over. The pink van tips more easily. If you land upside down, press F or X to get out, walk up to the van and press again to push it upright. A shove at the side door rolls it away from you.',
  },
  {
    id: 'street-map',
    title: 'Pick your own stop in Yoyle City',
    date: 'Dec 29, 2026',
    build: 22,
    body: 'Open the street map with V or the View button. Click a spot or press the right stick to pin it. The little map follows your camera, shows the miles left and gives you a new route if you miss a turn. Drag it to any corner.',
  },
  {
    id: 'river',
    title: 'Swim in the river and 641 pools',
    date: 'Dec 29, 2026',
    build: 25,
    body: 'Dive under the lane ropes with C or LT and climb out at a ladder with F or X. Try swimming under the bridges in the Yoyle River. The current will carry you downstream. Watch the wheels if you park by the water.',
  },
  {
    id: 'museum',
    title: 'The Science Museum is open',
    date: 'Dec 29, 2026',
    build: 17,
    body: 'Take the stairs to the upstairs gallery and look out over Yoyle City. Please leave the two vases downstairs where they are. We moved them away from the wall yesterday. They were back against it this morning.',
  },
  {
    id: 'hotel',
    title: 'Four rooms at Evil Here Hotel',
    date: 'Dec 29, 2026',
    build: 20,
    body: 'Turn right at reception to find rooms 001 through 004. Room 001 has a second entrance through the wall. When you check out, follow the striped awning to the French Bakery.',
  },
  {
    id: 'plazas',
    title: 'Five new places to meet',
    date: 'Dec 29, 2026',
    build: 23,
    body: 'Meet at Berry Square downtown, Chime Plaza or Orbit Court on the middle ring, or Kite Plaza or Lantern Garden out on the edge of town. Every plaza has benches and parking. Please park clear of the Yoyleberry bushes. Tire tracks stay in the branches.',
  },
  {
    id: 'objexx-city',
    title: 'Objexx City grew to 36 blocks',
    date: 'Dec 29, 2026',
    build: 17,
    body: 'The original shops are still here, with more streets to drive around them. To switch characters, go Home, pick Pen, Marker or Liy and rejoin the same map. You’ll start where you left off while the game page stays open.',
  },
  {
    id: 'radio',
    title: 'Pick the next song',
    date: 'Dec 29, 2026',
    build: 23,
    body: 'Use the radio arrows, bracket keys or left and right on the D-pad to change songs. Get out and the city music picks up where it left off. Your radio remembers its place too.',
  },
  {
    id: 'street-lights',
    title: 'Please mind the streetlights',
    date: 'Dec 29, 2026',
    build: 26,
    body: 'Hit a traffic signal or a streetlight hard enough and it can fall over in a shower of sparks. Smaller trees can come loose, too. The big ones will stop you in your tracks.',
  },
  {
    id: 'city-supervan',
    title: 'Drive the FreeSmart Supervan',
    date: 'Aug 14, 2026',
    build: 2,
    body: 'Find the Supervan in Objexx City and use F or X at the driver’s door. Accelerate with W or RT and brake with S or LT. Keep holding the brake after you stop to reverse.',
  },
  {
    id: 'liy',
    title: 'Liy Enters The Test Place',
    date: 'Jun 10, 2026',
    build: null,
    body:
      'Liy is now playable in Objexx Test Place. The light switch character uses her original model with custom arm, leg, walking, and waving animation pivots.',
  },
  {
    id: 'controller',
    title: 'Xbox Controller Compatibility Added',
    date: 'Jun 10, 2026',
    build: null,
    body:
      'The beta place now understands Xbox-style controls. Move with the left stick, look with the right stick, jump with A, and use X at house doors.',
  },
  {
    id: 'marker',
    title: 'Marker Is Now A Playable Object',
    date: 'Jun 10, 2026',
    build: null,
    body:
      'Marker joined Pen in the character picker. The new object uses its own model, profile icon, favorite-object avatar, and walking animation settings.',
  },
  {
    id: 'chat',
    title: 'Classic Chat Bubbles Now Work',
    date: 'Jun 10, 2026',
    build: null,
    body:
      'In-world chat now appears in stacked speech bubbles over the player and in the online chat panel. Messages fade away after a few seconds.',
  },
];

// The June posts predate the first Git snapshot. Keep release numbers
// fixed so archived posts never inherit the current build from the header.
export function newsDateline({ date, build }) {
  const label = date.replace(/\d{4}$/, year => String(siteYear(Number(year))));
  return label + ' · ' + (build === null ? 'Before Build 1' : 'Build ' + build);
}
