import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LeInviteOpening } from "./components/le-invite-opening";
import "./style.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* theme: "light" | "dark" | "auto" (follows the OS) */}
    <LeInviteOpening theme="light" />
  </StrictMode>,
);
