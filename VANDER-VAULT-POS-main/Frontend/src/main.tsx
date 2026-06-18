import { createRoot } from "react-dom/client";
import { RouterApp } from "./routes";
import "./assets/styles/index.css";

createRoot(document.getElementById("root")!).render(<RouterApp />);