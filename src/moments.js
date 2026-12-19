// add a moment: drop the photo into src/moments/
const entries = [
  { photo: "brandobear.jpg", caption: "me & brandobear 🧸",  tag: "friends" },
  { photo: "bowling.mp4", caption: "goat @ bowling", tag: "friends" },
  { photo: "korean_food.jpg", caption: "korean food OP", tag: "food" },
  { photo: "rabbit.mp4", caption: "head pats", tag: "friends" },
  { photo: "activate.jpg", caption: "activate", tag: "friends" },
  { photo: "fireworks.jpg", caption: "fireworks 🎆", tag: "places" },
  { photo: "squad.jpg", caption: "future starbucks workers", tag: "friends" },
  { photo: "camping.jpg", caption: "sunset @ algonquin", tag: "places" },
  { photo: "thai_food.jpg", caption: "thai food", tag: "food" },
  { photo: "arcade_master.jpg", caption: "arcade master", tag: "friends" },
  { photo: "skyline.mp4", caption: "toronto skyline", tag: "places" },
  { photo: "google.jpg", caption: "google", tag: "places" },
  { photo: "skyzone.mp4", caption: "skyzone", tag: "friends" },
  { photo: "concert.jpg", caption: "concerts concerts", tag: "places" },
  { photo: "sunview.jpg", caption: "sunset @ inverhuron", tag: "places" },
  { photo: "bowlin_friends.jpg", caption: ":3", tag: "friends" },
  { photo: "golf.mp4", caption: "driving range", tag: "friends" },
  { photo: "cafe.jpg", caption: "larp @ cafe", tag: "food" },
  { photo: "fish.jpg", caption: "fish", tag: "places" },
  { photo: "selfie.jpg", caption: "#selfie", tag: "friends" },
];

const files = import.meta.glob("./moments/*.{jpg,jpeg,png,webp,avif,gif,mp4,webm}", {
  query: "?url",
  import: "default",
  eager: true,
});

export const moments = entries
  .flatMap((m) => {
    const src = files[`./moments/${m.photo}`];
    if (!src) {
      if (import.meta.env.DEV) console.warn(`moments: src/moments/${m.photo} not found`);
      return [];
    }
    return [{ ...m, src, video: /\.(mp4|webm)$/i.test(m.photo) }];
  })
  .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
