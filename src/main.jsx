import useAccount, { Account } from "./hooks/useAccount";
import Access from "./pages/Access";
import Archive from "./pages/Archive";
import "./archive.css";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  HashRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import Home from "./pages/Home";
import Destination from "./pages/Destination";
import Controls from "./components/Controls";
import useSettings, { Settings } from "./hooks/useSettings";
import { pages } from "./lib/map";
import "./style.css";
function guard(event) {
  if (!event.target.closest("input,textarea,[contenteditable=true]"))
    event.preventDefault();
}
function App() {
  const account = useAccount(),
    s = useSettings(),
    { pathname } = useLocation();
  return (
    <div
      className={"app " + (s.motion ? "motion" : "")}
      data-sky={s.sky}
      onCopy={guard}
      onDragStart={guard}
      onContextMenu={guard}
      onClick={(e) => {
        if (
          e.target.closest("a,button,summary") &&
          !e.target.closest('[aria-label="효과음"]')
        )
          s.play();
      }}
    >
      <Settings.Provider value={s}>
        <Account.Provider value={account}>
          <Controls />
          <Routes key={pathname}>
            <Route path="/" element={<Home motion={s.motion} />} />
            {Object.entries(pages).map(([path, name]) => (
              <Route
                key={path}
                path={path}
                element={
                  ["admin", "invite", "share"].includes(path.split("/")[1]) ||
                  path.includes(":username") ||
                  path === "/signup/:token" ? (
                    <Access />
                  ) : [
                      "reviews",
                      "projects",
                      "calendar",
                      "profile",
                      "login",
                      "signup",
                      "portfolio",
                    ].includes(path.split("/")[1]) ? (
                    <Archive />
                  ) : (
                    <Destination name={name} />
                  )
                }
              />
            ))}
            <Route path="*" element={<Destination />} />
          </Routes>
        </Account.Provider>
      </Settings.Provider>
    </div>
  );
}
const Router = import.meta.env.VITE_HASH ? HashRouter : BrowserRouter;
createRoot(document.getElementById("root")).render(
  <Router>
    <App />
  </Router>,
);
