/* Generated from the city render. Do not edit by hand.
   The desk's city (desk/city.js): the picture (alt: for a browser that cannot read AVIF), and each unit's window on it.
   quad: the window's four corners in the picture's pixels (top left, top right, bottom right, bottom left).
   cold, warm: that window's light on the sheet: [sheet x, sheet y, width, height, picture x, picture y]. */
export const CITY = {
  w: 1920, h: 1080,
  src: 'assets/city/city.avif',
  alt: 'assets/city/city.webp',
  lights: 'assets/city/lights.webp',
  units: [
    {"quad": [[1448.8, 751.2], [1490.7, 748.5], [1486.1, 765.2], [1444.6, 767.9]], "cold": [807, 772, 144, 133, 1393, 680], "warm": [397, 407, 183, 176, 1369, 659]},
    {"quad": [[1455.9, 722.8], [1498.4, 720.2], [1493.7, 737.3], [1451.6, 740.0]], "cold": [649, 772, 150, 143, 1396, 650], "warm": [588, 407, 182, 171, 1378, 633]},
    {"quad": [[1463.3, 693.6], [1506.3, 691.1], [1501.5, 708.7], [1458.8, 711.3]], "cold": [491, 772, 150, 148, 1404, 619], "warm": [202, 407, 187, 178, 1383, 605]},
    {"quad": [[1470.8, 663.5], [1514.5, 661.1], [1509.5, 679.2], [1466.2, 681.7]], "cold": [328, 772, 155, 149, 1409, 591], "warm": [0, 407, 194, 180, 1383, 573]},
    {"quad": [[1478.6, 632.5], [1522.9, 630.1], [1517.8, 648.9], [1473.9, 651.2]], "cold": [0, 772, 155, 156, 1417, 554], "warm": [632, 207, 191, 184, 1399, 541]},
    {"quad": [[1486.7, 600.5], [1531.6, 598.3], [1526.3, 617.6], [1481.8, 619.8]], "cold": [163, 772, 157, 156, 1424, 524], "warm": [424, 207, 200, 188, 1400, 508]},
    {"quad": [[1494.9, 567.5], [1540.6, 565.4], [1535.1, 585.3], [1489.9, 587.5]], "cold": [722, 595, 162, 162, 1431, 490], "warm": [217, 207, 199, 189, 1408, 475]},
    {"quad": [[1503.5, 533.4], [1549.8, 531.5], [1544.2, 552.0], [1498.3, 554.1]], "cold": [367, 595, 168, 166, 1438, 452], "warm": [0, 207, 209, 192, 1411, 440]},
    {"quad": [[1512.3, 498.3], [1559.3, 496.5], [1553.6, 517.7], [1507.0, 519.6]], "cold": [543, 595, 171, 164, 1444, 420], "warm": [647, 0, 209, 193, 1422, 406]},
    {"quad": [[1521.5, 462.0], [1569.2, 460.3], [1563.2, 482.2], [1515.9, 484.0]], "cold": [778, 407, 176, 169, 1453, 382], "warm": [215, 0, 210, 197, 1430, 367]},
    {"quad": [[1530.9, 424.4], [1579.4, 422.9], [1573.2, 445.6], [1525.2, 447.2]], "cold": [185, 595, 174, 168, 1461, 349], "warm": [433, 0, 206, 197, 1444, 333]},
    {"quad": [[1540.7, 385.6], [1589.9, 384.3], [1583.5, 407.7], [1534.7, 409.1]], "cold": [0, 595, 177, 169, 1469, 312], "warm": [0, 0, 207, 199, 1451, 294]},
  ],
  /* What moves: the traffic, and the sharks swimming round the city with their light on the roofs and streets. stage: the city without them.
     films: laid over the stage in this order, each a loop of its own length, `fps` frames a second (type: what the browser is asked before
     they are fetched). A frame is two pictures, one above the other: `dim` (what lies under it is multiplied by it) and, `gap` rows further
     down, `add` (laid over that as light, with the blend the film names: `lighter` adds it, `screen` adds less the brighter it is there
     already, which is what a shark's light does on the traffic). The first frame of both is the picture.
     quiet: a block of the picture no film ever touches, [x, y, width, height]: the tests hold it against the still. */
  motion: { stage: 'assets/city/stage.avif', films: [{ src: 'assets/city/traffic.mp4', add: 'lighter' }, { src: 'assets/city/sharks.mp4', add: 'screen' }], type: 'video/mp4; codecs="avc1.640032"', fps: 30, gap: 16, quiet: [1772, 12, 120, 120] },
};
