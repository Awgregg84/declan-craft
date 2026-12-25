/* ===== The recorded sentences of the storyteller. SPK.voices = { 'exact text': [file, start, length, [start of each word]] }; scene.js plays them, and whatever is not in here is read by the iPad's own voice.
   Made by script from the recordings (voices/t/build.py); the files lie beside the page in audio/. One row: text, start, words' starts in hundredths of a second, length ===== */
(function () {
  'use strict';
  const V = {}, put = (file, rows) => { for (const [text, from, secs, at, who] of rows) { const v = ['audio/' + file + '.mp3', from, secs, at.map(x => x / 100)]; V[text] = v; const bare = text.replace(/\.$/, ''); V[bare] = v; if (!/[.!?]$/.test(bare)) V[bare + '.'] = v;
    if (who) for (const t of [bare, text]) V[who + ': ' + t] = [v[0], from, secs, who.split(' ').map(() => 0).concat(v[3])]; } };
  put('voice-0', [
    ['Once upon a time, seven great lamps kept the dragon lands bright and warm.', 0.105, 5.19, [0, 34, 56, 70, 189, 228, 262, 331, 352, 356, 393, 428, 469, 484]],
    ['Nobody was ever cold, and nobody was ever cross.', 5.575, 3.37, [0, 31, 45, 68, 187, 205, 252, 273, 290]],
    ['One lamp shone deep in the sea. Five stood round the bay.', 9.225, 3.314, [0, 26, 59, 91, 107, 120, 131, 208, 242, 266, 291, 299]],
    ['And the seventh ... was a secret.', 12.819, 1.63, [0, 12, 21, 75, 98, 111, 118]],
    ['Then, in a single night, they all went out.', 14.729, 2.406, [0, 39, 44, 56, 96, 156, 168, 181, 206]],
    ['They shouted so loudly that nobody thought of lighting them again.', 17.415, 4.466, [0, 10, 53, 87, 148, 158, 199, 274, 295, 338, 370]],
    ['Until you came.', 22.161, 0.874, [0, 27, 45]],
    ['Tap the picture that glows.', 23.315, 1.278, [0, 24, 36, 67, 79]],
    ['Tap the golden wing, and off you fly.', 24.873, 2.954, [0, 25, 29, 78, 175, 196, 219, 242]],
    ['I will read to you.', 28.107, 0.942, [0, 17, 33, 62, 75]],
    ['All seven lamps are burning. Now fly, just for fun.', 29.329, 3.626, [0, 31, 74, 101, 112, 149, 172, 291, 317, 328]],
  ]);
  put('voice-1', [
    ['Oh no! The great lamps went out.', 0.105, 2.374, [0, 22, 128, 137, 163, 180, 208]],
    ['Follow the little lights to the first lamp', 2.759, 1.59, [0, 30, 36, 46, 85, 91, 95, 132]],
    ['You carry the flame. Follow the little lights', 4.629, 2.738, [0, 20, 50, 61, 161, 191, 206, 225]],
    ['Now! Hold the Fire button', 7.647, 2.474, [0, 122, 154, 165, 210]],
    ['The first one burns again!', 10.401, 1.342, [0, 7, 38, 65, 103]],
    ['Two! The haze is lifting.', 12.023, 1.894, [0, 1, 93, 124, 139]],
    ['Three! Look at them go.', 14.197, 1.742, [0, 93, 106, 122, 141]],
    ['Four! One more, high on the mountain.', 16.219, 2.598, [0, 95, 118, 147, 172, 189, 203]],
  ]);
  put('voice-2', [
    ['Crumb is stuck in a net! Follow the little lights', 0.105, 3.462, [0, 13, 29, 141, 154, 173, 216, 253, 264, 294]],
    ['You are the sneak. When a lantern comes near, hold Hide', 3.847, 4.798, [0, 26, 46, 51, 200, 216, 222, 265, 298, 397, 432]],
    ['Caught! Hold Hide before the light touches you', 8.925, 2.99, [0, 54, 81, 158, 190, 196, 224, 262]],
    ['Crumb is free!', 12.195, 1.45, [0, 50, 77]],
    ['Crumb is free! Come and fetch him', 13.925, 3.002, [0, 60, 88, 179, 201, 227, 252]],
    ['Hold tight, Crumb! Fly home', 17.207, 2.526, [0, 37, 89, 162, 206]],
    ['Crumb rides with your friend. Fly home!', 20.013, 2.646, [0, 44, 86, 104, 116, 171, 213]],
  ]);
  put('voice-3', [
    ['The sixth lamp sleeps on the sea floor.', 0.105, 1.926, [0, 12, 47, 71, 84, 95, 96, 126]],
    ['Whoosh! The sea pulls you in.', 2.311, 2.298, [0, 117, 123, 157, 180, 199]],
    ['The sea carries you along.', 4.889, 1.622, [0, 10, 51, 91, 117]],
    ['Look around! So many fish.', 6.791, 2.194, [0, 21, 93, 114, 140]],
  ]);
  put('voice-4', [
    ['That evening the sky was full of dragons.', 0.105, 2.378, [0, 10, 73, 79, 117, 132, 153, 170]],
    ['A mask hides a friend. Take them off!', 2.763, 2.062, [0, 11, 51, 83, 93, 139, 161, 177]],
    ['Catch the Red Captain!', 5.105, 1.242, [0, 27, 38, 70]],
    ['Catch the Blue Captain!', 6.627, 1.202, [0, 32, 41, 74]],
    ['Hold Flap to catch up!', 8.109, 1.266, [0, 34, 73, 86, 107]],
    ['Now! Hold Fire!', 9.655, 1.642, [0, 78, 110]],
    ['Now! Hold Venom!', 11.577, 1.19, [0, 33, 69]],
    ['Now! Hold Frost!', 13.047, 1.27, [0, 40, 67]],
    ['Now! Hold Flash!', 14.597, 1.474, [0, 46, 79]],
    ['Hold Fire close behind him!', 16.351, 1.678, [0, 32, 75, 112, 145]],
    ['Hold Venom close behind him!', 18.309, 1.358, [0, 22, 54, 87, 115]],
    ['Hold Frost close behind him!', 19.947, 1.634, [0, 23, 68, 110, 138]],
    ['Hold Flash close behind him!', 21.861, 2.09, [0, 32, 82, 121, 153]],
    ['There he is! Hold Fire!', 24.231, 1.806, [0, 23, 30, 99, 125]],
    ['There he is! Hold Venom!', 26.317, 2.21, [0, 22, 30, 102, 128]],
    ['There he is! Hold Frost!', 28.807, 2.374, [0, 24, 32, 112, 141]],
  ]);
  put('voice-book', [
    ['Five Cold Lamps.', 0.105, 1.25, [0, 47, 76]],
    ['Somebody has to light them again. Somebody with wings.', 1.635, 2.734, [0, 42, 60, 74, 101, 117, 151, 191, 214]],
    ['Breathe fire into all five.', 4.649, 1.95, [0, 48, 100, 121, 150]],
    ['Carry the flame to all five.', 6.879, 1.586, [0, 28, 36, 76, 98, 118]],
    ['Light all five together.', 8.745, 1.626, [0, 46, 66, 111]],
    ['The Show-off and the Sneak.', 10.651, 1.342, [0, 9, 64, 79, 86]],
    ['A very small dragon sits in a very big net.', 12.273, 2.662, [0, 19, 38, 75, 113, 142, 154, 171, 201, 223]],
    ['You are the show-off.', 15.215, 0.982, [0, 19, 28, 33]],
    ['You are the sneak.', 16.477, 0.818, [0, 16, 28, 36]],
    ['You both show off.', 17.575, 1.142, [0, 17, 41, 73]],
    ['You both sneak.', 18.997, 0.994, [0, 17, 46]],
    ['You sneak, your friend shows off.', 20.271, 2.438, [0, 17, 123, 134, 166, 203]],
    ['The Lamp Under the Sea.', 22.989, 1.366, [0, 4, 47, 73, 85]],
    ['Deep down, a lamp is sleeping. And somebody is sitting on it.', 24.635, 4.794, [0, 24, 131, 142, 171, 181, 338, 349, 387, 403, 432, 446]],
    ['You wake the jellies, Noodle shines.', 29.709, 2.354, [0, 12, 39, 51, 157, 188]],
    ['You shine and wake the jellies.', 32.343, 2.466, [0, 22, 138, 155, 185, 197]],
    ['You both wake the jellies.', 35.089, 1.366, [0, 17, 44, 68, 78]],
    ['The Two Captains.', 36.735, 1.198, [0, 13, 42]],
    ['Two captains, two masks, and one old secret.', 38.213, 3.254, [0, 21, 90, 121, 178, 233, 255, 271]],
    ['Catch the two captains.', 41.747, 1.246, [0, 27, 38, 59]],
    ['You each chase a captain.', 43.273, 1.29, [0, 19, 36, 60, 77]],
  ]);
  SPK.voices = V;
})();
