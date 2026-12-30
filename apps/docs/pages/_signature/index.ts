/**
 * The only file of this folder that others may import. The object that stands for Layers
 * isn't chosen yet. When it is, only this folder changes.
 */
interface Picture {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/** The page that tells where the object comes from. No link and no address without one. */
export const story: null | { href: string; label: string } = null;

/** For shared links. */
export const share: { home: Picture } = {
  home: {
    src: "/home.png",
    alt: "A line of code waits for an answer. A dialog asks, and the answer goes back to that line.",
    width: 1200,
    height: 630,
  },
};
