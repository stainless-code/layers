import { defineComponents } from "blume";

import AskBeforeClosing from "../examples/ask-before-closing/react/App";
import ConfirmDialog from "../examples/confirm-dialog/react/App";
import Footer from "./components/blume/Footer.astro";
import Header from "./components/blume/Header.astro";
import MobileMenu from "./components/blume/MobileMenu.astro";
import Pagination from "./components/blume/Pagination.astro";
import Frameworks from "./components/docs/Frameworks.astro";
import Live from "./components/docs/Live.astro";
import ThemePicture from "./components/ThemePicture.astro";

export default defineComponents({
  layout: { Footer, Header, MobileNav: MobileMenu, Pagination },
  mdx: {
    AskBeforeClosing: { component: AskBeforeClosing, client: "visible" },
    ConfirmDialog: { component: ConfirmDialog, client: "visible" },
    Frameworks,
    Live,
    ThemePicture,
  },
});
