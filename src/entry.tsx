import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Ride from "./ride/Ride";

createRoot(document.getElementById("root")!).render(<StrictMode><Ride /></StrictMode>);
