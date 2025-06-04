import { Router } from "express";
const router = Router();

router.get("/", (req, res) => {
    res.json({
        aqi: 42,
        city: "Warsaw",
        description: "Dobra jakość",
    });
});

export default router;
