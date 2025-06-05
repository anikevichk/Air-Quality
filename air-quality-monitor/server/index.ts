import express from "express";
import cors from "cors";
import airRoutes from "./routes/air";
import teamRoutes from "./routes/about";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use("/air-quality", airRoutes);
app.use("/team", teamRoutes);

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
