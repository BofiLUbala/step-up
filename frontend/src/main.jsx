import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { FeedbackHost } from "./components/feedback.jsx";

window.SU.ready().then(() => {
  createRoot(document.getElementById("root")).render(<React.StrictMode><App /><FeedbackHost /></React.StrictMode>);
});
