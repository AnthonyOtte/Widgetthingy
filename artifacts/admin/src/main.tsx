import { createRoot } from "react-dom/client";
import { setWithCredentials } from "@workspace/api-client-react";
import App from "./App";
import "./index.css";
import "./styles/design.css";

// Send the admin session cookie with every API call (also works if the admin
// is ever served from a different origin than the API).
setWithCredentials(true);

createRoot(document.getElementById("root")!).render(<App />);
