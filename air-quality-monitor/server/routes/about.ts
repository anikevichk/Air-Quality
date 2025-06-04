import { Router } from "express";
const router = Router();

router.get("/", (req, res) => {
    res.json([
        { name: "Matvii", role: "hujesos" },
        { name: "Kacia", role: "Respectable developer" },
        { name: "Sonia", role: "Respectable developer" }
    ]);
});

export default router;
