/**
 * What others need to know about the object that stands for the product. To change it, only
 * this folder changes: these facts, `Stage.astro` for the home page, `Still.astro` for a
 * picture of it, `Story.astro` for where it comes from and `RoadmapDrawing.astro` for the
 * roadmap. Nobody outside imports from a folder in here.
 */
interface Picture {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/** The page that tells where the object comes from. */
export const story = {
  href: "/story",
  label: "The story behind it",
  title: "The story behind the fly loft of Layers",
  description:
    "Why Layers stands in a fly loft: a fire in Vienna, an opera moved by water, and a London stage where one person could bring in a whole scene.",
};

/** What /changelog and /roadmap say about their drawings. */
export const changelog = {
  lead: "Every plate is a release.",
  /** Only where you can choose. */
  pick: "Pick the one you have, and each one after it comes down. That is what’s new for you. The number is the one of the core.",
};
export const roadmap = {
  lead: "What hangs low is in Layers today. Dashed plates are ideas, and you can say which one you need.",
  /** Only where that shows its text beside the drawing. */
  press: "Press one to read more.",
  /** Only while something is being made. */
  made: "The green one is being made right now.",
};

/** For shared links. */
export const share: { home: Picture; story: Picture } = {
  home: {
    src: "/home.png",
    alt: "A tall steel frame over a page. A green cloth says Saved, a plate asks Delete 3 files, a gauge shows 35 percent, and weights hang on the arms at both sides.",
    width: 1200,
    height: 630,
  },
  story: {
    src: "/story.png",
    alt: "A tall steel frame with wheels on top. A cloth, a plate, a gauge and a gate hang in it, and weights hang on its arms.",
    width: 1200,
    height: 630,
  },
};
