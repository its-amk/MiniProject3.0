/* Real photographs from Wikimedia Commons (freely licensed; each file page states
   its licence). Images are loaded straight from Commons, so the drawn SVG art is
   shown underneath as a fallback if a photo can't load (e.g. offline). */
const C = (file, by) => ({
  src: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=1280`,
  page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}`,
  by,
  file,
});

/* Keyed by destination or skill slug. */
export const PHOTOS = {
  "mysuru-palace": C("Mysore Palace Morning.jpg", "Muhammad Mahdi Karim"),
  "chamundi-hills": C("Chamundeshwari Temple.jpg", "Sanjay Acharya"),
  yercaud: C("Boat House at Yercaud Lake.jpg", "Mandayamr"),
  "sankagiri-fort": C("Sangagiri fort top view.jpg", "Commons contributor"),
  "maithon-dam": C("Maithon Dam 1.jpg", "Commons contributor"),
  "mysore-silk-weaving": C("Mysore Silk Saree.jpg", "Kiranravikumar"),
};

/* Cover photo for each of the three places. */
export const PLACE_PHOTO = { mysuru: "mysuru-palace", salem: "yercaud", dhanbad: "maithon-dam" };

export const photoFor = (slug) => PHOTOS[slug] || PHOTOS[PLACE_PHOTO[slug]] || null;
