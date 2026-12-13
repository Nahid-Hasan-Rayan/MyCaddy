SAMPLE COURSE PACK: BUKIT JALIL GOLF & COUNTRY RESORT
Reference data from the stakeholder, BSCT Technologies Sdn Bhd
For SCSE2123 Software Requirements Engineering, UTM
Released 8 December 2026

This is reference data from the stakeholder.
It does not change anything your lecturer has set.

Bukit_Jalil_Course_Pack.pdf explains the data.

FILES
  bukit_jalil_scorecard.csv   One row per hole: par, stroke index, length (m) for the blue, white
                              and red tees, whether water was seen
  bukit_jalil_positions.csv   One row per tee, fairway, green, bunker and water feature:
                              the hole it is assigned to, the centre of its shape, and its source
  bukit_jalil_layout.geojson  The shapes: centre lines, tees, fairways, greens, bunkers, water

  The course and slope ratings for each set of tees are in the PDF:
  Blue 72.1 / 133, White 69.3 / 127, Red 71.2 / 125.

UNITS
  Lengths in metres. Coordinates in latitude/longitude (WGS84).

WHAT HAS BEEN CHECKED
  - Par, stroke index, the lengths for all three sets of tees, and the course and slope ratings
    match the club's printed scorecard (checked 5 November 2026).
  - Water on holes 1, 2, 5, 6, 8, 9, 10, 11, 12, 13, 14, 16, 17 and 18, as shown on the club's
    printed scorecard and seen on satellite imagery. None seen on holes 3, 4, 7 and 15.

WHAT IS ASSUMED (not checked)
  - The map does not say which hole a tee, fairway, green or bunker belongs to.
    BSCT assigned each one to the nearest hole. Eight bunkers are close to two
    holes and are marked "check".

WATER
  OpenStreetMap has the main channel and pond only. BSCT traced three more ditches from
  satellite imagery (BSCT-W1, W2 and W3); the stakeholder, who plays the course, confirms
  they are water on the course. They are approximate centre lines from imagery of unknown date,
  with no width, and are not penalty-area boundaries. Water features are not linked to holes;
  the scorecard file marks each hole where water was seen.

WHAT THE DATA DOES NOT HAVE
  - Which set of tees each mapped tee belongs to.
  - No fairway is mapped for holes 8, 13 and 16 (all par 3).
  - No elevation, green slopes, out-of-bounds lines or penalty-area boundaries.

ACCURACY
  Positions may be some metres out, in places perhaps 10 m. Not certified for real play.
  A "centre" is the middle of a mapped shape or traced line, worked out by BSCT.

QUESTIONS
  Questions about the data reach us through your lecturer, as set out in Stakeholder Brief 2.

CREDITS
  Course layout (c) OpenStreetMap contributors, available under the
  Open Database Licence (ODbL) 1.0: https://www.openstreetmap.org/copyright
  Its terms, including credit and share-alike, apply to any reuse of the layout data.
  Three ditches traced by BSCT from Esri World Imagery
  (Esri, Vantor, Earthstar Geographics, and the GIS User Community).
  Not produced, endorsed or checked by Bukit Jalil Golf & Country Resort.

Prepared with the help of AI tools, as are all BSCT materials.
