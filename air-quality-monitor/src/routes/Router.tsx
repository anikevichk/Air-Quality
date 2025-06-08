// src/Router.tsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "../pages/Home";
import About from "../pages/About";
import AdminPage from "../pages/AdminPage";
import Statistics from "../pages/Statistics";

export default function AppRouter() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/home" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/statistics" element={<Statistics />} />
                <Route path="/admin" element={<AdminPage />} />
            </Routes>
        </Router>
    );
}
