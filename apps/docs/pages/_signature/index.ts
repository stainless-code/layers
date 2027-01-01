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
