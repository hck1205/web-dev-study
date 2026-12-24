import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import { App } from "./app-vite";

createRoot(document.getElementById("root")!).render(<BrowserRouter><App /></BrowserRouter>);
